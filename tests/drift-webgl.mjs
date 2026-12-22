import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import os from 'node:os'
const { chromium: playwright } = await import(process.env.TZG_PLAYWRIGHT_MODULE || 'playwright-core')
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
// Optional real WebGL verification. The HTTP fixture substitutes offline account/debug
// gateways only in its local response; it never edits production authentication or saves.
// Set TZG_PLAYWRIGHT_MODULE and TZG_CHROMIUM_PATH when tooling is installed outside this repo.
const output = process.env.TZG_WEBGL_OUTPUT || path.join(os.tmpdir(), 'tzg-drift-webgl')
fs.mkdirSync(output, { recursive: true })
const root = fileURLToPath(new URL('../public', import.meta.url))
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  if (url.pathname === '/__game.html') {
    let html = fs
      .readFileSync(root + '/index.html', 'utf8')
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    html = html.replace(
      '</body>',
      `<script>const nativeRAF=window.requestAnimationFrame;window.requestAnimationFrame=cb=>{if(cb.name==='render'){window.gameFrame=cb;return 1}return nativeRAF(cb)};document.getElementById('startupIntro')?.remove();</script><script type="module">import * as state from '/__game-module.js';window.game=state;state.clock.getDelta=()=>1/30;const actual=state.effects.render.bind(state.effects);state.effects.render=(...args)=>{window.lastScene=args;{state.renderer.info.reset();actual(...args)}};window.draw=()=>{state.renderer.info.reset();actual(...window.lastScene)};window.tick=(n=1)=>{for(let i=0;i<n;i++)window.gameFrame()};window.gameReady=true;</script></body>`,
    )
    res.setHeader('Content-Type', 'text/html')
    res.end(html)
    return
  }
  if (url.pathname === '/__game-module.js') {
    const source = fs
      .readFileSync(root + '/game.js', 'utf8')
      .replace("lifecycle.frameLoop('gameplay',render,resetFrameTiming).start();", 'window.gameFrame=render;')
      .replace('const cloudAccounts=!!globalThis.location?.hostname;', 'const cloudAccounts=false;')
    res.setHeader('Content-Type', 'text/javascript')
    res.end(
      source +
        '\nexport {flight,surface,surfaceView,crew,shipCameras,experimental,economy,debugMenu,renderer,effects,clock,enterSurface,camera,bodies,shipRig,capsuleCharacter,bodyTransition,building,surfaceStream,prospecting,homeExperiment,enterGameplayFromHome,syncTerrain,multiplayer};',
    )
    return
  }
  const file = path.join(root, decodeURIComponent(url.pathname))
  if (file !== root && !file.startsWith(root + path.sep)) {
    res.writeHead(403).end()
    return
  }
  try {
    const data = fs.readFileSync(file)
    res.setHeader(
      'Content-Type',
      file.endsWith('.js')
        ? 'text/javascript'
        : file.endsWith('.json')
          ? 'application/json'
          : file.endsWith('.png')
            ? 'image/png'
            : file.endsWith('.jpg')
              ? 'image/jpeg'
              : file.endsWith('.css')
                ? 'text/css'
                : file.endsWith('.svg')
                  ? 'image/svg+xml'
                  : file.endsWith('.ttf')
                    ? 'font/ttf'
                    : 'application/octet-stream',
    )
    res.end(data)
  } catch {
    res.writeHead(404).end('Missing ' + url.pathname)
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port
let browser
try {
  browser = await playwright.launch({
    executablePath: process.env.TZG_CHROMIUM_PATH || '/usr/bin/chromium',
    args: process.env.TZG_CHROMIUM_ARGS
      ? JSON.parse(process.env.TZG_CHROMIUM_ARGS)
      : [
          '--no-sandbox',
          '--disable-dev-shm-usage',
          '--use-gl=angle',
          '--use-angle=swiftshader',
          '--enable-unsafe-swiftshader',
        ],
    headless: true,
  })
  for (const mobile of [true]) {
    const label = mobile ? 'mobile' : 'desktop',
      page = await browser.newPage({
        viewport: mobile ? { width: 844, height: 390 } : { width: 1100, height: 700 },
        hasTouch: mobile,
        isMobile: mobile,
      })
    const errors = []
    page.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 250))
    })
    page.on('pageerror', (e) => console.error(e.stack) || errors.push(e.message))
    page.on('console', (m) => {
      if(m.text().startsWith('PROFILE'))console.log(m.text()); if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text())
    })
    await page.route('**/*', (r) =>
      r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 204 }),
    )
    await page.goto(base + '/__game.html')
    await page.waitForFunction(() => window.gameReady, null, { timeout: 25000 })
    await page.evaluate(async () => {
      document.body.classList.add('authReady')
      await document.getElementById('launchBtn').onclick()
    })

    console.log('Loaded')
    const info = await page.evaluate(async (profile) => {
      const { terrain } = await import('/drift/state.js')
      const {
        crew,
        surface,
        surfaceStream: stream,
        renderer,
        building,
        economy,
        bodyTransition,
        homeExperiment,
      } = game
      const toggle = document.getElementById('newTerrainsExperiment')
      if (homeExperiment?.active) homeExperiment.close()
      game.enterGameplayFromHome()
      bodyTransition.dispose()
      tick(2)
      const results = [],
        initial = [economy.fp, economy.rc, economy.inventory.size, game.flight.q.toArray(), surface.phase]
      const before = JSON.stringify(initial)
      const frame = () => new Promise((r) => requestAnimationFrame(r))
      for (const enable of [true, false, true, false, true]) {
        game.syncTerrain()
        if (toggle.disabled) throw Error('toggle disabled')
        toggle.checked = enable
        toggle.onchange()
        const caption = document.querySelector('#travelScreen .travelCaption')?.textContent
        if (caption !== (enable ? 'Loading New Terrain...' : 'Restoring Original Terrain...'))
          throw Error('incorrect caption')
        const start = performance.now()
        while (terrain.busy) {
          await frame()
          if (performance.now() - start > 35000) throw Error('stuck')
        }
        if (localStorage.getItem('tzg-new-terrains-v1') !== (enable ? 'on' : 'off')) throw Error('preference')
        if (!!stream.drift !== enable) throw Error('switch failed ' + enable)
        tick(2)
        results.push([
          caption,
          Math.round(performance.now() - start),
          renderer.info.memory.geometries,
          renderer.info.memory.textures,
          stream.drift?.progress,
          surface.collisions.stats.boxes,
        ])
      }
      if (
        JSON.stringify([
          economy.fp,
          economy.rc,
          economy.inventory.size,
          game.flight.q.toArray(),
          surface.phase,
        ]) !== before
      )
        throw Error('progress or ship state changed')
      if (!crew.leave()) throw Error('cannot exit ship')
      const spawn = crew.pos.toArray()
      // Replay a steady walk with short frames, stalls and recovery.
      const oldDelta = game.clock.getDelta, oldStep = crew.step
      const startYaw = crew.yaw
      crew.yaw = 0
      crew.pos.set(-14, 0, -29)
      crew.previousPos.copy(crew.pos)
      crew.step = dt => oldStep.call(crew, dt, {x: 1})
      let prior = -14, backwards = 0
      for (const delta of [1/32, .31, .008, .032, .05, .017, .012, .09, .03, .32, .012, .031]) {
        game.clock.getDelta = () => delta
        tick()
        const x = game.capsuleCharacter.group.position.x
        backwards = Math.max(backwards, prior - x)
        if (Math.abs(x - crew.pos.x) > .068) throw Error('avatar out of sync ' + [x,crew.pos.x])
        prior = x
      }
      if (backwards > .0001 || prior < -13) throw Error('walk rollback ' + [backwards,prior])
      crew.step = oldStep
      game.clock.getDelta = oldDelta
      crew.yaw = startYaw
      crew.pos.set(...spawn)
      crew.previousPos.copy(crew.pos)
      const { denyJoin, warning } = await import('/drift/state.js')
      const { MultiplayerNetwork } = await import('/multiplayer-network.js')
      for (const type of ['create', 'join', 'quick']) {
        if (MultiplayerNetwork.prototype.send.call({}, { type, id: 'invitation' }))
          throw Error('unprotected ' + type)
      }
      if (!denyJoin() || !document.getElementById('terrainJoinWarning').textContent.includes(warning))
        throw Error('missing multiplayer guard')
      document.getElementById('terrainJoinWarning').close()
      if (!surface.collisions.blockedCrew(-14, -40, 0)) throw Error('missing hangar collider')
      crew.pos.set(-23, 0, -38)
      if (!building.near()) throw Error('craft')
      crew.pos.set(0, 0, -39)
      if (!economy.canSell(surface, crew)) throw Error('trade')
      crew.pos.set(124, -3.25, -25)
      for (let i = 0; i < 70; i++) crew.step(1 / 60, { y: -1 })
      if (!crew.swimming || crew.pos.y >= -4) throw Error('dive ' + crew.pos.y)
      tick(1)
      for (let i = 0; i < 110; i++) crew.step(1 / 60, { y: 1 })
      const waterY = crew.pos.y
      if (waterY < -3.5) throw Error('surface swimming')
      crew.pos.set(...spawn)
      crew.previousPos.copy(crew.pos)
      tick(2)
      for (let k = 0; k < 10; k++) {
        await frame()
        tick()
      }
      if (profile) {
        const w = stream.drift
        const groups = {
          normal: [],
          land: [...w.chunks.values()].map(g=>g.children[0]),
          vegetationAndRocks: [...w.chunks.values()].flatMap(g=>g.children.slice(1)),
          water: [w.water],
          clouds: w.root.children.filter(m=>m.userData.clouds),
          base: [surface.baseModel],
          allDrift: [w.root],
          halfResolution: []
        }
        const ratio=renderer.getPixelRatio(), gl=renderer.getContext(), pixel=new Uint8Array(4)
        const flush=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        for(let round=0;round<2;round++) for(const label of Object.keys(groups).sort((a,b)=>round?b.localeCompare(a):a.localeCompare(b))){
          const list=groups[label], visible=list.map(m=>m.visible)
          list.forEach(m=>m.visible=false)
          if(label==='halfResolution')renderer.setPixelRatio(ratio*.5)
          tick(2);flush()
          const t=performance.now()
          for(let j=0;j<10;j++){tick();flush()}
          console.log('PROFILE',label,(performance.now()-t)/10,renderer.info.render.triangles,renderer.domElement.width)
          list.forEach((m,i)=>m.visible=visible[i])
          if(label==='halfResolution')renderer.setPixelRatio(ratio)
        }
      }
      const times = [],
        t0 = performance.now()
      let last = t0
      for (let i = 0; i < 40; i++) {
        await frame()
        tick()
        const now = performance.now()
        times.push(now - last)
        last = now
      }
      return {
        results,
        spawn,
        waterY,
        ms: Math.round(last - t0),
        fps: 40000 / (last - t0),
        max: Math.max(...times),
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        heap: performance.memory?.usedJSHeapSize,
      }
    }, process.env.DRIFT_PROFILE === "1")
    console.log(info, errors.slice(0, 3))
    for (const name of ['Earth', 'Moon', 'Islands']) {
      const data = await page.evaluate(async (name) => {
        const {
          surface,
          surfaceView: view,
          crew,
          surfaceStream: stream,
          renderer,
          shipRig,
          bodies,
          building,
          capsuleCharacter,
          prospecting,
        } = game
        const T = await import('/vendor/three.module.js')
        const { prepare } = await import('/drift/switch.js')
        const body = bodies.find((b) => b.name === (name === 'Islands' ? 'Earth' : name))
        surface.enter(body, true)
        view.build()
        building.sync()
        prospecting.sync()
        const slider = document.getElementById('terrainSize')
        for (const radius of [1,4]) {
          slider.value = radius
          slider.dispatchEvent(new Event('input', {bubbles:true}))
          stream.update(surface.pos, 'Low', {mobile:true,dt:0})
          if (stream.drift.wanted.size !== (2*radius+1)**2) throw Error('terrain slider ignored')
        }
        view.environment.hour = 0
        view.environment.restore({ weather: 'Clear', hour: 0 })
        view.update(0, shipRig, 0)
        await prepare(stream, surface.pos, 'High', { mobile: true, dt: 0 }, () => {})
        view.update(0, shipRig, 0)
        if (stream.drift.chunks.size !== 81) throw Error('missing chunks at max radius')
        if (name === 'Earth') {
          const cloud = stream.drift.root.children.find(o=>o.userData.clouds)
          if (cloud.material.color.r>.04 || view.scene.fog.color.r>.04) throw Error('bright midnight fog/cloud')
          view.environment.hour = 12
          view.update(0,shipRig,0)
          stream.update(surface.pos,'High',{mobile:true,dt:0})
          if (cloud.material.color.r<.3 || view.scene.fog.color.r<.2) throw Error('daylight failed')
          view.environment.hour = 0
          view.update(0,shipRig,0)
          stream.update(surface.pos,'High',{mobile:true,dt:0})
        }
        if (!surface.baseModel || prospecting.trader || building.hall?.children.length)
          throw Error('Overlapping centers')
        const cam = new T.PerspectiveCamera(50, 16 / 9, 0.08, 22000)
        if (name === 'Earth') {
          cam.position.set(-46, 34, 64)
          cam.lookAt(-15, 6, -22)
        } else {
          cam.position.set(-55, 19, 34)
          cam.lookAt(-15, 4, -10)
        }
        cam.updateMatrixWorld()
        view.celestial.update(cam)
        if (view.skyDome) view.skyDome.position.copy(cam.position)
        shipRig.ship.visible = capsuleCharacter.group.visible = prospecting.group.visible = false
        renderer.setPixelRatio(1)
        renderer.setSize(1280, 720, false)
        renderer.setRenderTarget(null)
        if (name === 'Earth') {
          const probe = cam.clone()
          probe.position.set(-81, 14, 0)
          probe.lookAt(-81, -2, -0.1)
          const gl = renderer.getContext(),
            px = new Uint8Array(4)
          renderer.render(view.scene, probe)
          gl.readPixels(640, 360, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
          if (px[2] <= px[0]) throw Error('Water did not cover river bed ' + px)
        }
        if (name === 'Islands') {
          const {basinX:x,basinZ:z} = stream.drift.P
          view.environment.hour=12
          view.update(0,shipRig,0)
          cam.position.set(x-78,76,z+102)
          cam.lookAt(x,1,z)
          await prepare(stream,cam.position,'High',{mobile:true,dt:0},()=>{})
          view.skyDome?.position.copy(cam.position)
          cam.updateMatrixWorld()
          view.celestial.update(cam)
        }
        renderer.render(view.scene, cam)
        return renderer.domElement.toDataURL()
      }, name)
      fs.writeFileSync(path.join(output, name + '.png'), Buffer.from(data.split(',')[1], 'base64'))
    }
    await page.evaluate(async () => {
      const {installLocalization,systemText,writeUI}=await import('/localization.js?v=187')
      const ui=installLocalization(document)
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const el=document.getElementById('exitShipBtn')
      const settings=document.getElementById('settingsDialog')
      const label=document.getElementById('newTerrainsExperiment').parentElement
      const preset=document.getElementById('graphicsPreset')
      const initial=preset.value
      const late=document.createElement('button')
      settings.append(late)
      writeUI(el,'Board ship · F')
      for(const lang of ['my','ja','fr','th','my','en']){
        ui.setLanguage(lang)
        const expected=systemText('Board ship · F',lang)
        if(el.textContent!==expected || label.textContent.trim()!==systemText('New Terrains',lang))
          throw Error('stale locale '+lang+' '+el.textContent+' '+label.textContent)
        if(preset.value!==initial||preset.nextElementSibling.textContent!==systemText(initial,lang))
          throw Error('stale select '+lang+' '+preset.nextElementSibling.textContent)
        const updates=[]
        const observer=new MutationObserver(changes=>updates.push(...changes))
        observer.observe(el,{subtree:true,childList:true,characterData:true})
        for(let i=0;i<5;i++){
          writeUI(el,'Board ship · F')
          late.textContent='Terrain Loading Animation'
          await frame()
          if(el.textContent!==expected||late.textContent!==systemText('Terrain Loading Animation',lang))
            throw Error('flicker '+lang)
        }
        observer.disconnect()
        if(updates.length)throw Error('unnecessary label updates '+updates.length)
      }
      late.remove()
    })
    console.log('PASS live language switching, late labels, stable HUD and select values')
    assert.equal(errors.length, 0)
  }
} finally {
  await browser?.close()
  server.close()
}
