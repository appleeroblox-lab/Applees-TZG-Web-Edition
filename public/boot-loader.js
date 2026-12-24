import {installScanner,checkedGameVersion} from './singularity.js';
import {installGameEntryFade} from './game-entry-fade.js?v=154';
import {installStartupLandscape} from './startup-landscape.js?v=164';
import {playStartupIntro} from './startup-intro.js?v=153';
import {installGameUI} from './install-game.js?v=187';
import {authenticateFirst} from './auth-first.js?v=187';
import {preloadLoginResources} from './resource-preload.js?v=324';
const $=id=>document.getElementById(id);window.__loadingSources=true;installGameUI();installScanner();window.__tzgBootStarted=true;const startupLandscape=installStartupLandscape();window.__tzgLandscape=startupLandscape;const {lifecycle}=installGameEntryFade();
async function start(){try{
 await startupLandscape.ready;
 let preload;
 await playStartupIntro({landscape:startupLandscape,beforeReveal:()=>{preload=preloadLoginResources()}});
 const resources=await preload.ready;
 // Bind the login handlers before revealing the controls, without hiding the scene.
 const authentication=authenticateFirst();preload.finish();await authentication;
 $('boot').classList.remove('hidden');
 $('bootStatus').textContent=window.__tzgGuest?'Preparing guest flight…':'Preparing your flight…';$('sourcePercent').textContent='Preparing · 92%';$('sourceProgress').style.width='92%';
 const sourceVersion=checkedGameVersion(resources.manifest);
 const failed=resources.failed;
 const game=sourceVersion===undefined?import('./game.js'):import('./game.js?v='+sourceVersion);await(lifecycle?lifecycle.withActiveTimeout(game,30000,'Startup timed out. Please retry.'):game);window.__loadingSources=false;$('boot').classList.remove('hidden');$('boot').classList.add('ready');$('sourceProgress').style.width='97%';$('sourcePercent').textContent='Preparing · 97%';$('bootStatus').textContent='Loading Home Page…';$('sourceDetail').textContent=failed?'Ready · '+failed+' optional assets will load in game':'Ready. Other assets load as you explore.';$('launchBtn').disabled=false;$('launchBtn').textContent='PLAY';window.dispatchEvent(new Event('tzg-ready'));const autoEnter=()=>{if(document.body.classList.contains('authenticatedBoot'))$('launchBtn').click()};window.addEventListener('tzg-member-continue',autoEnter,{once:true});autoEnter()}catch(e){const gate=$('accountGate');if(gate)gate.hidden=true;window.__loadingSources=false;$('boot').classList.remove('hidden');$('boot').classList.add('ready');$('bootStatus').textContent='Could not start: '+e.message;$('sourceDetail').textContent='Reload to retry. Your saved progress is kept.';$('launchBtn').disabled=false;$('launchBtn').textContent='RETRY';$('launchBtn').dataset.retry='true';$('launchBtn').onclick=()=>location.reload()}}
start();



