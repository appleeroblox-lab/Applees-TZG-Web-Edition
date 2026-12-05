export function installDebugAnnouncements(menu) {
 const page = menu.root.querySelector('#debugDeveloperPage');
 const section = document.createElement('details');
 section.id = 'debugAnnouncementManagement';
 section.innerHTML = `<summary>Announcement Management</summary>
 <form>
  <label>Announcement<select name="announcement" aria-label="Announcement"></select></label>
  <div class="debugActions"><button type="button" data-previous>Previous page</button><button type="button" data-next>Next page</button><button type="button" data-refresh>Refresh</button></div>
  <p data-statistics></p>
  <label>Title<input name="title" maxlength="120" required></label>
  <label>Description<textarea name="description" maxlength="4000" rows="4" required></textarea></label>
  <label>FlightPoints (FP)<input name="fp" type="number" min="0" max="1000000000" step="1" required></label>
  <label>RocketCoins (RC)<input name="rc" type="number" min="0" max="1000000000" step="1" required></label>
  <label>Audience<select name="scope" aria-label="Audience"><option value="all">All accounts</option><option value="specific">Specific accounts</option></select></label>
  <label data-recipients>Account UUIDs, separated by commas or spaces<textarea name="audience" rows="2" maxlength="19000"></textarea></label>
  <label>Scheduled delivery (local time, blank to send now)<input name="send_at" type="datetime-local"></label>
  <p data-delivery></p>
  <div class="debugActions"><button type="submit">Save announcement</button><button type="button" data-remove>Remove announcement</button></div>
  <p role="status"></p>
 </form>`;
 page.append(section);
 const form = section.querySelector('form');
 const field = name => form.querySelector(`[name="${name}"]`);
 const picker = field('announcement');
 const status = section.querySelector('[role=status]');
 const previous = section.querySelector('[data-previous]');
 const next = section.querySelector('[data-next]');
 const remove = section.querySelector('[data-remove]');
 const submit = section.querySelector('[type=submit]');
 const schedule = field('send_at');
 const localDate = date => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
 let offset = 0;
 let records = [];
 let draftId = null;
 let busy = false;

 function populate() {
  const current = records.find(record => record.id === picker.value);
  const sent = current && new Date(current.send_at) <= new Date();
  draftId = null;
  field('title').value = current?.title ?? '';
  field('description').value = current?.description ?? '';
  field('fp').value = current?.fp ?? 0;
  field('rc').value = current?.rc ?? 0;
  field('scope').value = current?.audience ? 'specific' : 'all';
  field('audience').value = current?.audience?.join(', ') ?? '';
  schedule.value = current ? localDate(new Date(current.send_at)) : '';
  for (const name of ['fp', 'rc', 'scope', 'audience', 'send_at']) field(name).disabled = !!sent;
  for (const name of ['title', 'description']) field(name).disabled = !!current?.removed_at;
  submit.disabled = !!current?.removed_at;
  remove.disabled = !current || !!current.removed_at;
  section.querySelector('[data-statistics]').textContent = current
   ? `${current.reads} read · ${current.claims} claimed` : '';
  section.querySelector('[data-delivery]').textContent = current?.removed_at ? 'Removed.'
   : sent ? 'Delivered. You can edit the title or description.' : '';
  updateAudience();
 }

 function updateAudience() {
  const specific = field('scope').value === 'specific';
  section.querySelector('[data-recipients]').hidden = !specific;
  field('audience').required = specific;
 }

 async function load(selection = picker.value, pageOffset = offset) {
  const revision = menu.revision;
  const response = await menu.api('announcements', {action: 'list', data: {offset: pageOffset}});
  if (!menu.active || revision !== menu.revision || !response.length && pageOffset > 0) return;
  offset = pageOffset;
  records = response;
  picker.replaceChildren();
  for (const [id, label] of [['', 'Create announcement'], ...records.map(row =>
   [row.id, row.title + (row.removed_at ? ' (removed)' : '')])]) {
   const option = document.createElement('option');
   option.value = id;
   option.textContent = label;
   picker.append(option);
  }
  picker.value = records.some(row => row.id === selection) ? selection : '';
  previous.disabled = offset === 0;
  next.disabled = records.length < 25;
  populate();
 }

 async function run(action) {
  if (!menu.active || busy) return;
  busy = true;
  const revision = menu.revision;
  form.setAttribute('aria-busy', 'true');
  status.textContent = '';
  try { await action(); }
  catch (error) { if (revision === menu.revision) status.textContent = error.message; }
  finally {
   busy = false;
   form.removeAttribute('aria-busy');
  }
 }

 picker.onchange = populate;
 field('scope').onchange = updateAudience;
 section.ontoggle = () => { if (section.open) void run(() => load()); };
 section.querySelector('[data-refresh]').onclick = () => void run(() => load());
 previous.onclick = () => void run(() => load('', Math.max(0, offset - 25)));
 next.onclick = () => void run(() => load('', offset + 25));
 form.onsubmit = event => {
  event.preventDefault();
  void run(async () => {
   const revision = menu.revision;
   const id = picker.value || (draftId ??= crypto.randomUUID());
   await menu.api('announcements', {action: 'save', data: {
    id, title: field('title').value.trim(), description: field('description').value.trim(),
    fp: Number(field('fp').value), rc: Number(field('rc').value), scope: field('scope').value,
    audience: field('audience').value.split(/[\s,]+/).filter(Boolean),
    send_at: schedule.value ? new Date(schedule.value).toISOString() : null
   }});
   await load(id, picker.value ? offset : 0);
   if (revision === menu.revision) status.textContent = 'Announcement saved.';
  });
 };
 remove.onclick = () => {
  const id = picker.value;
  if (!id || !menu.active || busy || !confirm('Remove this announcement from all recipient inboxes?')) return;
  void run(async () => {
   const revision = menu.revision;
   await menu.api('announcements', {action: 'remove', data: {id}});
   await load(id);
   if (revision === menu.revision) status.textContent = 'Announcement removed.';
  });
 };
 return () => {
  section.open = false;
  records = [];
  offset = 0;
  picker.replaceChildren();
  draftId = null;
  form.reset?.();
  for (const item of section.querySelectorAll('[data-statistics],[data-delivery],[role=status]')) item.textContent = '';
 };
}
