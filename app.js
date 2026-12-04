const get = (id) => document.getElementById(id);
const root = document.documentElement;
const theme = get('theme');
const dark = matchMedia('(prefers-color-scheme: dark)');
function applyTheme(darkMode) {
  root.dataset.theme = darkMode ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(darkMode));
}
let preference;
try { preference = localStorage.getItem('ristretto-theme'); } catch {}
applyTheme(preference ? preference === 'dark' : dark.matches);
dark.addEventListener('change', () => { if (!preference) applyTheme(dark.matches); });
theme.addEventListener('click', () => {
  preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(preference === 'dark');
  try { localStorage.setItem('ristretto-theme', preference); } catch {}
});

const art = document.querySelector('.hero-art');
const photo = art.querySelector('.photo');
const spatial = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
art.addEventListener('pointermove', (event) => {
  if (!spatial.matches) return;
  const bounds = art.getBoundingClientRect();
  photo.style.setProperty('--rx', `${(0.5 - (event.clientY - bounds.top) / bounds.height) * 6}deg`);
  photo.style.setProperty('--ry', `${((event.clientX - bounds.left) / bounds.width - 0.5) * 8}deg`);
});
art.addEventListener('pointerleave', () => {
  photo.style.removeProperty('--rx');
  photo.style.removeProperty('--ry');
});

const venue = 'lucknow';
const planner = get('planner');
const form = get('meet-form');
const result = get('meet-result');
const summary = get('meet-summary');
const invite = get('invite');
const status = get('planner-status');
const name = get('meet-name');
const date = get('meet-date');
const time = get('meet-time');
const formatDate = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC'
});

function showForm() {
  form.hidden = false;
  result.hidden = true;
  status.textContent = '';
  get('planner-title').textContent = 'Plan a meetup';
  if (!planner.open) planner.showModal();
  name.focus();
}

function showPlan(title, day, hour) {
  if (!title || title.length > 80 || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !/^\d{2}:\d{2}$/.test(hour)) return false;
  const starts = new Date(`${day}T${hour}:00Z`);
  if (!Number.isFinite(starts.getTime()) || starts.toISOString().slice(0,16) !== `${day}T${hour}`) return false;

  const url = new URL(location.href);
  url.search = '';
  url.hash = new URLSearchParams({ meetup: title, venue, date: day, time: hour }).toString();
  invite.value = url.href;
  summary.textContent = `${title} · ${formatDate.format(starts)} (IST) · The Ristretto Coffee House, Meena Bakery Road, Lucknow`;
  form.hidden = true;
  result.hidden = false;
  get('planner-title').textContent = 'Meetup details';
  status.textContent = '';
  if (!planner.open) planner.showModal();
  summary.focus();
  return true;
}

get('open-planner').addEventListener('click', showForm);
get('close-planner').addEventListener('click', () => planner.close());
get('edit-meet').addEventListener('click', showForm);
name.addEventListener('input', () => name.setCustomValidity(''));
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = name.value.trim();
  if (!title) {
    name.setCustomValidity('Enter a name for the meetup.');
    name.reportValidity();
    return;
  }
  if (!showPlan(title, date.value, time.value)) status.textContent = 'Enter a valid date and time.';
});
get('copy-invite').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(invite.value);
    status.textContent = 'Meetup link copied.';
  } catch {
    invite.select();
    status.textContent = 'Copy the selected link to share your plan.';
  }
});

function readInvite() {
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has('meetup')) return;
  if (params.get('venue') !== venue) {
    showForm();
    status.textContent = 'This meetup link is outdated. Ask the host for a new link.';
    return;
  }
  const title = params.get('meetup').trim();
  const day = params.get('date') ?? '';
  const hour = params.get('time') ?? '';
  if (showPlan(title, day, hour)) {
    name.value = title;
    date.value = day;
    time.value = hour;
  } else {
    showForm();
    status.textContent = 'This meetup link is incomplete. Ask the host to send it again.';
  }
}
window.addEventListener('hashchange', readInvite);
readInvite();
