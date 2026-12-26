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
        '\nexport {graphics,flight,surface,surfaceView,crew,shipCameras,experimental,economy,debugMenu,renderer,effects,clock,enterSurface,camera,bodies,shipRig,capsuleCharacter,bodyTransition,building,surfaceStream,prospecting,homeExperiment,enterGameplayFromHome,multiplayer};',
    )
    return
  }
  const file = path.join(root, decodeURIComponent(url.pathname))
  if (file !== root && !file.startsWith(root + path.sep)) {
    res.writeHead(403).end()
    return
  }
  try {
    const data = fs.readFileSync(process.env.BASE&&fs.existsSync("flightbase/"+path.basename(file))? "flightbase/"+path.basename(file):file)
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
    await page.waitForFunction(() => window.gameReady, null, { timeout: 90000 })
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
      if(toggle)throw Error('obsolete terrain toggle')
      const start=performance.now()
      while(!stream.drift || stream.drift.progress!==1){
        await new Promise(r=>requestAnimationFrame(r))
        tick()
        if(performance.now()-start>130000)throw Error('terrain not ready')
      }
      tick(2)
      game.surfaceView.environment.hour=12
      game.surfaceView.environment.weather='Clear'
      const tr=game.surfaceView.transition,transition=tr.update.bind(tr);tr.update=(rig,dt)=>transition(rig,1/30); renderer.setPixelRatio(.7);
      for(let k=0;k<18;k++){surface.pos.y=80; tr.update(game.shipRig,1/30)}; await new Promise(r=>setTimeout(r,400))
      surface.phase='flying';surface.vel.set(0,0,0);game.flight.gear=false
      game.flight.q.identity()
      const {camera}=game
      const old=game.effects.render
      game.effects.render=(...args)=>{
       camera.position.copy(surface.pos);camera.position.y+=13;camera.position.z+=26;
       camera.lookAt(surface.pos.x,surface.pos.y+2,surface.pos.z)
       camera.updateMatrixWorld()
       old(...args)
      }
      window.frame=h=>{
       surface.pos.set(0,h+2,0);surface.pos.y=h+surface.floor;surface.vel.set(0,0,0)
       game.flight.q.identity();game.surfaceView.environment.hour=12;
       tick()
      }
      return [renderer.getPixelRatio(),game.graphics,renderer.domElement.width,renderer.domElement.height]
    })
    console.log(info)
    for(const h of JSON.parse(process.env.HEIGHTS||'[500,1000,2000,3000]')){
     const report=await page.evaluate(async ([h,n])=>{
      const {renderer,surface,surfaceView}=game,gl=renderer.getContext(),pixel=new Uint8Array(4)
      const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      for(let i=0;i<3;i++){frame(h);await new Promise(r=>setTimeout(r,50))}
      for(let k=0;k<32;k++)surfaceView.transition.update(game.shipRig,1/30)
      if(surfaceView.transition.cover.phase!=='idle')for(let k=0;k<18;k++)frame(h)
      sync()
      const ms=[]
      for(let i=0;i<n;i++){const t=performance.now();frame(h);sync();ms.push(performance.now()-t)}
      const stats={w:gl.drawingBufferWidth,height:gl.drawingBufferHeight,h,alt:surface.altitude,ms,calls:renderer.info.render.calls,tri:renderer.info.render.triangles,mode:surfaceView.transition.cover.mode,day:surface.earthEnvironment?.day}
      if(n>0)renderer.setPixelRatio(1.5)
      frame(h)
      const url=renderer.domElement.toDataURL('image/png')
      if(n>0)renderer.setPixelRatio(.7)
      return {stats,url}
     },[h,Number(process.env.COUNT??6)])
     console.log(JSON.stringify(report.stats))
     fs.writeFileSync(output+'/'+h+'.png',Buffer.from(report.url.split(',')[1],'base64'))
    }
    console.log('errors',errors.slice(-3))
  }
}finally{await browser?.close();server.close()}
