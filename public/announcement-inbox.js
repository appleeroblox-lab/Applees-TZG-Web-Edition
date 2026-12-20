const dateFormat = new Intl.DateTimeFormat(undefined, {dateStyle: 'medium', timeZone: 'Asia/Yangon'});

export function installAnnouncementInbox({account, open, close, visible, home}) {
 const button = document.getElementById('announcementInboxBtn');
 const dialog = document.getElementById('announcementInboxDialog');
 const achievements = document.getElementById('achievementsBtn');
 if (achievements) achievements.after(button);
 const list = dialog.querySelector('.inboxList');
 const detail = dialog.querySelector('.inboxDetail');
 const status = dialog.querySelector('[role=status]');
 const controls = [button];
 const homeAccount = home?.root.querySelector('[data-home="accountBtn"]');
 if (home?.moreMenu || homeAccount) {
  const homeButton = button.cloneNode(true);
  homeButton.removeAttribute('id');
  homeButton.dataset.home = button.id;
  homeButton.append(document.createTextNode('Inbox'));
  homeButton.onclick = () => home.openMenu(button.id);
  if (home.moreMenu) {
   homeButton.dataset.homeMore = '';
   homeButton.classList.add('homeMoreInbox');
   const syncHomeMore = () => {
    if (home.active) {
     if (homeButton.parentElement !== home.moreMenu) home.moreMenu.append(homeButton);
    } else homeButton.remove();
   };
   syncHomeMore();
   // The shared More panel must never contain the home-only Inbox in gameplay.
   if (typeof MutationObserver === 'function') {
    new MutationObserver(syncHomeMore).observe(home.root, {attributes:true,attributeFilter:['hidden']});
   }
  } else homeAccount.after(homeButton);
  controls.push(homeButton);
 }
 let owner = null;
 let rows = [];
 let selected = null;
 let listRequest = 0;
 let claiming = false;
 let loaded = false;
 let refreshError = null;

 const member = () => {
  const player = account();
  return player?.ready && !player.guest && player.user?.id ? player : null;
 };

 function sync() {
  const player = member();
  const next = player?.user.id ?? null;
  if (next !== owner) {
   owner = next;
   ++listRequest;
   rows = [];
   loaded = false;
   refreshError = null;
   selected = null;
   status.textContent = '';
   if (dialog.open) close(dialog, true);
   render();
  }
  button.hidden = !owner;
  for (const control of controls.slice(1)) control.hidden = !owner;
  return owner ? player : null;
 }

 function render() {
  const unread = rows.filter(row => !row.read_at).length;
  for (const control of controls) {
   const badge = control.querySelector('.inboxBadge');
   badge.textContent = String(unread);
   badge.hidden = unread === 0;
   control.setAttribute('aria-label', `Announcement Inbox, ${unread} unread`);
  }
  if (!dialog.open) return;

  const listScroll = list.scrollTop;
  const detailScroll = detail.scrollTop;
  const focus = dialog.contains(document.activeElement) ? document.activeElement : null;
  const focusRow = focus?.dataset.announcement;
  const keepClaimFocus = focus?.classList.contains('inboxClaim');
  list.replaceChildren();
  detail.replaceChildren();
  for (const row of rows) {
   const entry = document.createElement('button');
   entry.type = 'button';
   entry.dataset.announcement = row.id;
   entry.setAttribute('aria-pressed', String(row.id === selected));
   entry.className = 'inboxEntry';
   const label = document.createElement('strong');
   label.textContent = row.title;
   entry.append(label);
   if (!row.read_at) {
    entry.classList.add('inboxUnread');
    entry.setAttribute('aria-label', row.title + ', unread');
   }
   entry.onclick = () => void select(row.id);
   list.append(entry);
   if (focusRow === row.id) entry.focus({preventScroll: true});
  }
  list.scrollTop = listScroll;
  const row = rows.find(item => item.id === selected);
  if (!row) {
   const prompt = document.createElement('p');
   prompt.textContent = rows.length ? 'Select an announcement.' : loaded ? 'Your inbox is empty!' : 'Loading announcements…';
   detail.append(prompt);
   return;
  }
  const heading = document.createElement('h3');
  heading.textContent = row.title;
  const received = document.createElement('time');
  received.dateTime = row.received_at;
  received.textContent = dateFormat.format(new Date(row.received_at));
  const description = document.createElement('p');
  description.className = 'inboxDescription';
  description.textContent = row.description;
  detail.append(heading, received, description);
  if (row.fp || row.rc) {
   const rewardTitle = document.createElement('h4');
   rewardTitle.textContent = 'Rewards';
   const rewards = document.createElement('div');
   rewards.className = 'inboxRewards';
   for (const [currency, amount] of [['FP', row.fp], ['RC', row.rc]]) {
    if (!amount) continue;
    const chip = document.createElement('span');
    const icon = document.createElement('img');
    icon.src = 'icons/currency/' + currency.toLowerCase() + '.png';
    icon.alt = '';
    chip.append(icon, document.createTextNode(amount.toLocaleString() + ' ' + currency));
    rewards.append(chip);
   }
   const claim = document.createElement('button');
   claim.type = 'button';
   claim.className = 'inboxClaim';
   claim.textContent = row.claimed_at ? 'Claimed' : 'Claim Rewards';
   claim.disabled = !!row.claimed_at || claiming;
   claim.onclick = () => void claimReward(row.id);
   detail.append(rewardTitle, rewards, claim);
   if (keepClaimFocus && !claim.disabled) claim.focus({preventScroll: true});
  }
  detail.scrollTop = detailScroll;
 }

 async function refresh() {
  const enabled = sync();
  const player = member();
  if (!player || document.hidden) return;
  const pending = player.cloud?.externalPending;
  if (pending?.name === 'tzg_inbox_claim' && !claiming) {
   await claimReward(pending.args.p_kind, false);
  }
  if (!enabled || player !== sync()) return;
  const id = ++listRequest;
  try {
   const messages = await player.rpc('tzg_inbox_list');
   if (id !== listRequest || sync() !== player) return;
   rows = messages;
   loaded = true;
   if (status.textContent === refreshError) status.textContent = '';
   refreshError = null;
   if (!rows.some(row => row.id === selected)) selected = null;
   render();
  } catch (error) {
   if (id === listRequest && owner === player.user?.id && !claiming) {
    refreshError = error.message;
    status.textContent = refreshError;
   }
  }
 }

 async function select(id) {
  const player = sync();
  if (!player) return;
  selected = id;
  detail.scrollTop = 0;
  status.textContent = '';
  render();
  if (rows.find(row => row.id === id)?.read_at) return;
  try {
   const readAt = await player.rpc('tzg_inbox_read', {p_id: id});
   if (sync() !== player) return;
   ++listRequest;
   const row = rows.find(item => item.id === id);
   if (row) row.read_at = readAt;
   render();
   void refresh();
  } catch (error) {
   if (sync() === player && selected === id) status.textContent = error.message;
  }
 }

 async function claimReward(id, reload = true) {
  const player = member();
  const cloud = player?.cloud;
  if (!cloud || claiming) return;
  claiming = true;
  status.textContent = 'Claiming rewards…';
  render();
  try {
   const result = await cloud.serverMutation('tzg_inbox_claim', {p_kind: id}, (state, before) => {
    player.applyReward(state.fp - before.fp, state.rc - before.rc);
   });
   if (member()?.cloud !== cloud) return;
   ++listRequest;
   const row = rows.find(item => item.id === id);
   if (row) {
    row.claimed_at = result.claimed_at;
    row.read_at ||= result.claimed_at;
   }
   player.renderProfile?.();
   status.textContent = 'Rewards added to your balance.';
  } catch (error) {
   if (member()?.cloud === cloud) status.textContent = error.message;
  } finally {
   claiming = false;
   render();
   if (reload) void refresh();
  }
 }

 button.onclick = () => {
  if (!sync()) return;
  if (visible(dialog)) {
   close(dialog);
   return;
  }
  open(dialog.id);
  for (const control of controls) control.setAttribute('aria-expanded', String(dialog.open));
  render();
  void refresh();
 };
 dialog.addEventListener('close', () => {
  for (const control of controls) control.setAttribute('aria-expanded', 'false');
 });
 dialog.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
   event.preventDefault();
   close(dialog);
   (home?.active && controls[1] || button).focus();
  }
  event.stopPropagation();
 });
 window.addEventListener('tzg-signed-in', refresh);
 window.addEventListener('tzg-signed-out', sync);
 window.addEventListener('focus', refresh);
 window.addEventListener('pageshow', refresh);
 window.addEventListener('tzg-landscape-dismissed', refresh);
 document.addEventListener('visibilitychange', refresh);
 window.setInterval(refresh, 20000);
 void refresh();
}
