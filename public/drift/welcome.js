// Acknowledgement is scoped to the signed-in player on this browser.
const shown = new Set()
export function showTerrainWelcome(account, home) {
  const id = account?.loadedId
  if (!id || account.guest || !account.ready || !home?.active || home.root.hidden) return
  const key = 'tzg-ui-release-326:' + id
  if (shown.has(key) || document.getElementById('terrainWelcome')) return
  try { if (localStorage.getItem(key) === '1') return } catch {}
  const panel = document.createElement('dialog')
  panel.id = 'terrainWelcome'
  panel.setAttribute('aria-labelledby', 'terrainWelcomeTitle')
  panel.setAttribute('aria-describedby', 'terrainWelcomeCopy')
  panel.innerHTML = `
    <style>
      #terrainWelcome{margin:auto;inset:0;width:min(440px,88vw);height:auto;max-height:88dvh;overflow:auto;padding:0 0 16px;border:3px solid white;border-radius:22px;background:#121b36;color:white;text-align:center;font:17px/1.4 'Fredoka One',sans-serif;box-shadow:0 5px 0 #070a18,0 12px 32px #00275155}
      #terrainWelcome::backdrop{background:transparent}
      #terrainWelcome svg{display:block;width:100%;height:clamp(60px,23dvh,122px)}
      #terrainWelcome h2{margin:10px 12px 4px;font-size:clamp(22px,5dvh,29px);color:white;text-shadow:0 3px #070a18}
      #terrainWelcome p{color:white;font-size:clamp(14px,3.6dvh,17px);margin:6px 22px 14px}
      #terrainWelcome button{min-height:42px;padding:6px 26px;border:2px solid white;border-radius:14px;font:inherit;background:#0b509d;color:white;box-shadow:0 3px #05396f;cursor:pointer}
    </style>
    <svg aria-hidden="true" viewBox="0 0 440 120" preserveAspectRatio="xMidYMid slice">
      <defs><radialGradient id="bhGlow"><stop stop-color="#ffdf83"/><stop offset=".37" stop-color="#f76e23"/><stop offset="1" stop-color="#080d20"/></radialGradient></defs>
      <rect width="440" height="120" fill="#080d20"/>
      <circle cx="220" cy="60" r="90" fill="url(#bhGlow)"/>
      <g transform="rotate(9 220 60)" stroke="#ff9d36" fill="none">
        <ellipse cx="220" cy="60" rx="170" ry="21" stroke-width="3"/>
        <ellipse cx="220" cy="60" rx="141" ry="15" stroke-width="8"/>
        <circle cx="220" cy="60" r="38" fill="#03050d" stroke="#fff6ae" stroke-width="4"/>
        <path d="M79 60a141 15 0 0 0 282 0" stroke-width="10"/>
        <path d="M62 60a158 13 0 0 0 316 0" stroke="#fff6ae" stroke-width="4"/>
      </g>
    </svg>
    <h2 id="terrainWelcomeTitle">Advanced Blackholes Beta</h2>
    <p id="terrainWelcomeCopy">Explore five black hole systems. Land on Hourglass and watch TON 618 swirl above the ocean. Keep your ship clear of the dark core!</p>
    <button type="button" autofocus>Got it</button>`
  panel.querySelector('button').onclick = () => panel.close()
  panel.addEventListener('close', () => panel.remove(), { once: true })
  document.body.append(panel)
  try { panel.showModal() } catch { panel.remove(); return }
  shown.add(key)
  try { localStorage.setItem(key, '1') } catch {}
}
