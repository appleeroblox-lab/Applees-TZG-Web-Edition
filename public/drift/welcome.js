// Acknowledgement is scoped to the signed-in player on this browser.
const shown = new Set()
export function showTerrainWelcome(account, home) {
  const id = account?.loadedId
  if (!id || account.guest || !account.ready || !home?.active || home.root.hidden) return
  const key = 'tzg-terrain-release-324:' + id
  if (shown.has(key) || document.getElementById('terrainWelcome')) return
  try { if (localStorage.getItem(key) === '1') return } catch {}
  const panel = document.createElement('dialog')
  panel.id = 'terrainWelcome'
  panel.setAttribute('aria-labelledby', 'terrainWelcomeTitle')
  panel.setAttribute('aria-describedby', 'terrainWelcomeCopy')
  panel.innerHTML = `
    <style>
      #terrainWelcome{margin:auto;inset:0;width:min(440px,88vw);height:auto;max-height:88dvh;overflow:auto;padding:0 0 16px;border:3px solid white;border-radius:22px;background:#1172cc;color:white;text-align:center;font:17px/1.4 'Fredoka One',sans-serif;box-shadow:0 5px 0 #08478f,0 12px 32px #00275155}
      #terrainWelcome::backdrop{background:transparent}
      #terrainWelcome svg{display:block;width:100%;height:clamp(60px,23dvh,122px)}
      #terrainWelcome h2{margin:10px 12px 4px;font-size:clamp(22px,5dvh,29px);color:white;text-shadow:0 3px #08478f}
      #terrainWelcome p{color:white;font-size:clamp(14px,3.6dvh,17px);margin:6px 22px 14px}
      #terrainWelcome button{min-height:42px;padding:6px 26px;border:2px solid white;border-radius:14px;font:inherit;background:#0b509d;color:white;box-shadow:0 3px #05396f;cursor:pointer}
    </style>
    <svg aria-hidden="true" viewBox="0 0 440 120" preserveAspectRatio="xMidYMid slice">
      <path fill="#64cafa" d="M0 0h440v120H0z"/>
      <circle fill="#ffea93" cx="322" cy="37" r="23"/>
      <path fill="#6096ad" d="M0 95 122 9l80 65 44-38 88 58 106-72v98H0"/>
      <path fill="white" d="m79 39 43-30 40 33-30-9-13 9-11-13z"/>
      <path fill="#76c54a" d="M0 48Q134 63 205 92Q345 37 440 53V120H0"/>
      <path fill="#ffdc87" d="M125 120 257 91 191 81 248 72 217 81 300 92 240 120"/>
      <path fill="#1eb6eb" d="M140 120 271 91 200 81 248 72 213 81 288 92 220 120"/>
      <path fill="#136b51" d="M30 91 52 35 74 91ZM80 104 94 65 109 104ZM340 91 355 48 370 91ZM366 105 389 34 412 105Z"/>
    </svg>
    <h2 id="terrainWelcomeTitle">New Terrains</h2>
    <p id="terrainWelcomeCopy">Explore new bases, islands and caves in every mode. Swim on Earth or dive into Titan’s golden methane lakes.</p>
    <button type="button" autofocus>Got it</button>`
  panel.querySelector('button').onclick = () => panel.close()
  panel.addEventListener('close', () => panel.remove(), { once: true })
  document.body.append(panel)
  try { panel.showModal() } catch { panel.remove(); return }
  shown.add(key)
  try { localStorage.setItem(key, '1') } catch {}
}
