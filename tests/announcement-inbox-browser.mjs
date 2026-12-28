// Requires playwright-core and a local Chromium. Set TZG_CHROMIUM to override its path.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import {parseHTML} from 'linkedom';
import {chromium} from 'playwright-core';

const root = path.resolve('public');
const {document} = parseHTML(await fs.readFile(path.join(root, 'index.html'), 'utf8'));
const html = id => document.getElementById(id).outerHTML;
const links = [...document.querySelectorAll('link[rel=stylesheet]')].map(link => link.outerHTML).join('');
const fixture = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">${links}<link rel="stylesheet" href="/home-experiment.css"></head>
<body class="referenceHUD">
<button id="outside" style="position:fixed;bottom:3px;left:3px;z-index:1">Outside control</button>
${html('gameTop')}${html('settingsDialog')}<section id="friendsPanel" hidden></section>${html('announcementInboxDialog')}
<script type="module">
import {installAnnouncementInbox} from '/announcement-inbox.js';
import {installSettingsAppearance} from '/settings-appearance.js';
import {menuMotion, menuVisible, recoverMenuDialogs} from '/menu-motion.js';
import {CloudSave} from '/cloud-save.js';
import {installDebugAnnouncements} from '/debug-announcements.js';

const byId = id => document.getElementById(id);
const state = {fp: 100, rc: 20, inventory: []};
let revision = 0;
let user;
let calls = 0;
let claims = 0;
let outsideClicks = 0;
const announcements = [{id:'welcome',title:'Welcome to The Zero Gravity',description:'Welcome aboard!',
 received_at:'2026-12-06T00:00:00Z',read_at:null,claimed_at:null,fp:1000,rc:250}];
const errors = [];
window.addEventListener('error', event => errors.push(event.message));
const rpc = async (name, args) => {
 calls++;
 if (name === 'tzg_inbox_list') return structuredClone(announcements);
 if (name === 'tzg_inbox_read') return announcements[0].read_at ??= new Date().toISOString();
 if (name === 'tzg_inbox_claim') {
  claims++;
  announcements[0].claimed_at = new Date().toISOString();
  return {revision:++revision,claimed_at:announcements[0].claimed_at,state:{...state,fp:1100,rc:270}};
 }
 throw Error(name);
};
const player = {ready:true,guest:false,user:{id:'member'},rpc,applyReward(fp,rc){state.fp+=fp;state.rc+=rc;}};
player.cloud = new CloudSave({rpc,userId:'member',snapshot:()=>({...state})});
player.cloud.hydrate({revision});
const show = id => {
 const node = byId(id);
 if (!node.open) node.show();
 menuMotion(node,true);
};
const close = (node, immediate) => {
 if (immediate) node.close();
 else menuMotion(node,false,()=>node.close());
};
for (const button of document.querySelectorAll('dialog [data-close]')) {
 button.onclick = () => close(button.closest('dialog'));
}
byId('outside').onclick = () => outsideClicks++;
installSettingsAppearance(document);
const home = {root:document.createElement('div'), active:false, openMenu:id=>byId(id).click()};
home.root.hidden = true;
home.root.innerHTML = '<nav><button data-home="accountBtn">Account</button></nav><div class="testMoreMenu"></div>';
home.moreMenu = home.root.querySelector('.testMoreMenu');
home.root.style.cssText = 'position:fixed;top:70px;right:10px;z-index:90';
document.body.append(home.root);
const achievement=document.createElement("button");achievement.id="achievementsBtn";byId("accountBtn").after(achievement);
installAnnouncementInbox({account:()=>user,open:show,close,visible:menuVisible,home});
window.addEventListener('pageshow',()=>recoverMenuDialogs(document));
const debugRoot = document.createElement('section');
debugRoot.innerHTML = '<section id="debugDeveloperPage"></section>';
debugRoot.id='testDebug';
debugRoot.hidden=true;
debugRoot.style.cssText='position:fixed;inset:45px 12px 15px auto;width:330px;overflow:auto;z-index:400;background:#144e77;padding:8px';
document.body.append(debugRoot);
const managed = [];
installDebugAnnouncements({root:debugRoot,active:true,revision:1,api:async (route, request)=>{
 if(route!=='announcements') throw Error(route);
 const {action,data}=request;
 if(action==='list') return managed;
 if(action==='save') managed.push({...data,send_at:data.send_at??new Date().toISOString(),reads:3,claims:2});
 if(action==='remove') managed.find(row=>row.id===data.id).removed_at=new Date().toISOString();
 return {id:data.id};
}});
window.fixture = {
 show, home:value=>{home.active=value;home.root.hidden=!value;document.body.classList.toggle("homeExperimentOpen",value);}, outside:()=>outsideClicks, calls:()=>calls, claims:()=>claims, errors,
 state:()=>({...state}), unread:()=>{announcements.unshift({id:'new',title:'New announcement',description:'New message',
 received_at:new Date().toISOString(),read_at:null,claimed_at:null,fp:0,rc:0});},
 guest:()=>{user={ready:true,guest:true};window.dispatchEvent(new Event('tzg-signed-out'));},
 member:()=>{user=player;window.dispatchEvent(new Event('tzg-signed-in'));}
};
</script></body></html>`;

const media = {'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};
const server = http.createServer(async (request, response) => {
 const url = new URL(request.url, 'http://localhost');
 try {
  if (url.pathname === '/') {
   response.writeHead(200, {'Content-Type':'text/html'}).end(fixture);
   return;
  }
  const file = path.join(root, url.pathname);
  if (!file.startsWith(root + path.sep)) throw Error('outside root');
  const bytes = await fs.readFile(file);
  response.writeHead(200, {'Content-Type':media[path.extname(file)] ?? 'application/octet-stream'}).end(bytes);
 } catch { response.writeHead(404).end(); }
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
 browser = await chromium.launch({executablePath:process.env.TZG_CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 const page = await browser.newPage({viewport:{width:1280,height:800}});
 page.setDefaultTimeout(10000);
 await page.goto('http://127.0.0.1:' + server.address().port, {waitUntil:'domcontentloaded'});
 await page.waitForFunction(() => !!window.fixture);
 const hud = page.locator('.testMoreMenu [data-home="announcementInboxBtn"]');
 const dialog = page.locator('#announcementInboxDialog');
 const toggle = page.locator('#announcementInboxExperiment');
 const experiments = page.getByRole('tab', {name:'Experiments'});
 const clickOutside = async () => {
  const before = await page.evaluate(() => fixture.outside());
  await page.locator('#outside').click();
  assert.equal(await page.evaluate(() => fixture.outside()), before + 1);
 };
 const waitBadge = value => page.waitForFunction(value => {
  const badge = document.querySelector('#announcementInboxBtn .inboxBadge');
  return badge.textContent === value && badge.hidden === (value === '0');
 }, value);

 await page.evaluate(() => {fixture.guest();fixture.show('settingsDialog');});
 assert.equal(await experiments.count(),0);
 assert.equal(await toggle.count(),0);
 assert.ok(!(await hud.isVisible()));
 assert.ok(!(await hud.isVisible()));
 assert.equal(await page.evaluate(() => fixture.calls()), 0);
 await page.evaluate(() => document.querySelector('#settingsDialog').close());
 await page.evaluate(() => {fixture.member();fixture.home(true);});
 await waitBadge('1');
 assert.ok(!(await page.locator('#announcementInboxBtn').isVisible()));
 await hud.click();
 assert.equal(await dialog.evaluate(node => node.matches(':modal')), false);
 assert.equal(await dialog.evaluate(node => node.getAnimations().length), 1);
 await dialog.getByRole('button', {name:/Welcome.*unread/}).click();
 await waitBadge('0');
 await dialog.getByRole('button', {name:'Claim Rewards'}).click();
 await dialog.getByRole('button', {name:'Claimed'}).waitFor();
 assert.ok(await dialog.getByRole('button', {name:'Claimed'}).isDisabled());
 assert.deepEqual(await page.evaluate(() => fixture.state()), {fp:1100,rc:270,inventory:[]});
 assert.equal(await page.evaluate(() => fixture.claims()), 1);
 await clickOutside();

 assert.equal(await dialog.locator('.inboxEntry time').count(), 0);
 assert.equal(await dialog.locator('.inboxDetail time').count(), 1);

 for (const [width, height, scale] of [
  [1280,800,.95], [1024,768,1.2], [900,525,1.2], [740,390,.95], [390,740,.65]
 ]) {
  await page.setViewportSize({width, height});
  await page.evaluate(scale => {
   document.body.style.setProperty('--party-menu-scale',scale);
   document.querySelector('#friendsPanel').hidden = false;
  }, scale);
  const dimensions = await dialog.evaluate(node => {
   const friends = document.querySelector('#friendsPanel');
   const box = node.getBoundingClientRect();
   return {friends:[friends.offsetWidth,friends.offsetHeight], inbox:[node.offsetWidth,node.offsetHeight],
    center:[box.x + box.width / 2, box.y + box.height / 2]};
  });
  assert.deepEqual(dimensions.inbox, dimensions.friends);
  assert.deepEqual(dimensions.center, [width / 2,height / 2]);
  await page.evaluate(() => document.querySelector('#friendsPanel').hidden = true);
 }

 await dialog.getByRole('button', {name:'Close announcement inbox'}).click();
 assert.equal(await dialog.evaluate(node => node.getAnimations().length), 1);
 await page.evaluate(() => {
  Object.defineProperty(document,'hidden',{value:true,configurable:true});
  document.dispatchEvent(new Event('visibilitychange'));
  window.dispatchEvent(new Event('pagehide'));
 });
 await page.setViewportSize({width:740,height:390});
 await page.evaluate(() => {
  fixture.unread();
  Object.defineProperty(document,'hidden',{value:false,configurable:true});
  window.dispatchEvent(new Event('pageshow'));
  document.dispatchEvent(new Event('visibilitychange'));
 });
 await dialog.waitFor({state:'hidden'});
 await waitBadge('1');
 await clickOutside();
 await hud.click();
 await dialog.waitFor();
 await hud.click();
 await dialog.waitFor({state:'hidden'});
 await hud.click();
 await page.evaluate(() => fixture.guest());
 await dialog.waitFor({state:'hidden'});
 assert.ok(!(await hud.isVisible()));
 await clickOutside();
 await page.evaluate(() => fixture.member());
 await waitBadge('1');
 await hud.click();
 await dialog.getByText('Welcome to The Zero Gravity', {exact:true}).click();
 assert.ok(await dialog.getByRole('button', {name:'Claimed'}).isDisabled());

 await hud.click();
 await dialog.waitFor({state:'hidden'});
 await page.setViewportSize({width:1280,height:800});
 await page.evaluate(() => fixture.home(true));
 const homeInbox = page.locator('.testMoreMenu [data-home="announcementInboxBtn"]');
 assert.equal(await page.locator('nav [data-home="announcementInboxBtn"]').count(),0);
 assert.equal(await homeInbox.locator('.inboxBadge').textContent(), '1');
 await homeInbox.click();
 await dialog.waitFor();
 await homeInbox.click();
 await dialog.waitFor({state:'hidden'});
 await page.evaluate(() => fixture.home(false));
 const gameInbox = page.locator('#announcementInboxBtn');
 assert.equal(await homeInbox.count(),1,'home Inbox stays in its separate menu');
 assert.ok(!(await homeInbox.isVisible()),'home Inbox is hidden during gameplay');
 assert.equal(await page.locator('#utilityMenu [data-home=announcementInboxBtn],#utilityMenu #announcementInboxBtn').count(),0);
 assert.ok(await gameInbox.isVisible());
 assert.equal(await gameInbox.evaluate(n=>n.previousElementSibling.id),'achievementsBtn');
 await gameInbox.click();
 await dialog.waitFor();
 await gameInbox.click();
 await dialog.waitFor({state:'hidden'});

 await page.evaluate(() => fixture.guest());
 assert.ok(!(await gameInbox.isVisible()));
 await dialog.waitFor({state:'hidden'});
 assert.ok(!(await hud.isVisible()));
 await clickOutside();

 await page.evaluate(() => document.querySelector('#testDebug').hidden = false);
 const management = page.locator('#debugAnnouncementManagement');
 await management.locator('summary').click();
 await management.locator('[name=announcement] option').waitFor({state:'attached'});
 await management.getByLabel('Title', {exact:true}).fill('Scheduled pilot message');
 await management.getByLabel('Description', {exact:true}).fill('Your next destination awaits.');
 await management.getByLabel('FlightPoints (FP)', {exact:true}).fill('100');
 await management.locator('[name=scope]').selectOption('specific');
 await management.getByLabel('Account UUIDs, separated by commas or spaces').fill('1a420dc6-eb3c-4be2-888f-ca6f962f1b7d');
 await management.getByLabel('Scheduled delivery (local time, blank to send now)').fill('2099-12-06T09:00');
 await management.getByRole('button', {name:'Save announcement'}).click();
 await management.getByText('3 read · 2 claimed').waitFor();
 page.once('dialog', dialog => dialog.accept());
 await management.getByRole('button', {name:'Remove announcement'}).click();
 await management.getByText('Announcement removed.').waitFor();
 assert.deepEqual(await page.evaluate(() => fixture.errors), []);

 const touch = await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 touch.setDefaultTimeout(10000);
 await touch.goto('http://127.0.0.1:' + server.address().port, {waitUntil:'domcontentloaded'});
 await touch.waitForFunction(() => !!window.fixture);
 await touch.evaluate(() => {fixture.member();fixture.home(true);});
 const touchInbox = touch.locator('#announcementInboxDialog');
 await touch.locator('.testMoreMenu [data-home="announcementInboxBtn"]').tap();
 await touchInbox.getByRole('button', {name:/Welcome.*unread/}).tap();
 await touchInbox.getByRole('button', {name:'Claim Rewards'}).tap();
 await touchInbox.getByRole('button', {name:'Claimed'}).waitFor();
 await touchInbox.getByRole('button', {name:'Close announcement inbox'}).tap();
 await touchInbox.waitFor({state:'hidden'});
 await touch.locator('#outside').tap();
 assert.equal(await touch.evaluate(() => fixture.outside()), 1);
 assert.deepEqual(await touch.evaluate(() => fixture.errors), []);
 console.log('PASS Chromium Inbox sizing, home and gameplay access, badge, claim UI, animations, background controls, lifecycle recovery and management');
} finally {
 await browser?.close();
 await new Promise(resolve => server.close(resolve));
}
