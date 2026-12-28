'use strict';
/* Staff-U-Lator — local-first workforce management.
   All data lives in localStorage on this device. Export backups from Settings. */

/* ===================== helpers ===================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const todayISO = () => iso(new Date());
const nowHHMM = () => pad(new Date().getHours()) + ':' + pad(new Date().getMinutes());
const parseISO = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
const fmtDate = s => s ? parseISO(s).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : '—';
const fmtLong = s => s ? parseISO(s).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : '—';
const dow = s => parseISO(s).getDay();
const startOfWeek = (s, ws) => { const d = parseISO(s); d.setDate(d.getDate() - ((d.getDay() - (ws || 0) + 7) % 7)); return iso(d); };
const toMin = t => { const [a, b] = String(t || '0:0').split(':').map(Number); return (a || 0) * 60 + (b || 0); };
const spanMin = (a, b) => { let m = toMin(b) - toMin(a); if (m < 0) m += 1440; return m; };
const hrsOf = (a, b) => spanMin(a, b) / 60;
const money = n => '$' + (Number(n) || 0).toFixed(2);
const num = n => (Number(n) || 0).toFixed(2);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const initials = u => (((u && u.firstName) || '?')[0] + ((u && u.lastName) || '')[0]).toUpperCase();
const fullName = u => u ? (((u.firstName || '') + ' ' + (u.lastName || '')).trim() || u.email) : 'Unknown';
const timeAgo = ts => {
  const s = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  if (s < 604800) return Math.floor(s / 86400) + 'd ago';
  return new Date(ts).toLocaleDateString();
};

/* ===================== store ===================== */
const DB_KEY = 'staffulator_db_v3';
const OLD_KEY = 'staffulator_db_v1';
const SES_KEY = 'staffulator_session_v3';
const THEME_KEY = 'staffulator_theme';
const SESSION_HOURS = 72;
const LIMITS = { audit: 800, notifications: 400, messages: 1200 };
let DB = null;
let SESSION = null;

function blankDB() {
  return { v: 3, businesses: [], users: [], shifts: [], timeEntries: [], timeOff: [], swaps: [],
    announcements: [], messages: [], notifications: [], audit: [], templates: [] };
}
function blankSettings() {
  return { weekStart: 1, otWarn: 38, otDaily: 8, dtAfter: 12, currency: 'USD', theme: 'system' };
}
function loadDB() {
  let raw = null;
  try { raw = localStorage.getItem(DB_KEY); } catch (e) {}
  if (!raw) { try { raw = localStorage.getItem(OLD_KEY); } catch (e) {} }
  try { DB = raw ? JSON.parse(raw) : blankDB(); } catch (e) { DB = blankDB(); }
  if (!DB || !Array.isArray(DB.users)) DB = blankDB();
  DB.v = 3;
  ['businesses', 'users', 'shifts', 'timeEntries', 'timeOff', 'swaps', 'announcements',
    'messages', 'notifications', 'audit', 'templates'].forEach(k => { if (!Array.isArray(DB[k])) DB[k] = []; });
  DB.businesses.forEach(b => { b.settings = Object.assign(blankSettings(), b.settings || {}); });
  SESSION = readSession();
}
function save() {
  trim();
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(DB));
  } catch (e) {
    toast('Storage full. Export a backup from Settings, then delete old records.', 'bad');
  }
}
function trim() {
  if (DB.audit.length > LIMITS.audit) DB.audit = DB.audit.slice(-LIMITS.audit);
  if (DB.notifications.length > LIMITS.notifications) DB.notifications = DB.notifications.slice(-LIMITS.notifications);
  if (DB.messages.length > LIMITS.messages) DB.messages = DB.messages.slice(-LIMITS.messages);
}
function readSession() {
  try {
    const s = JSON.parse(localStorage.getItem(SES_KEY) || 'null');
    if (!s || !s.uid || !s.exp || s.exp < Date.now()) return null;
    return s.uid;
  } catch (e) { return null; }
}
function writeSession(userId) {
  SESSION = userId;
  try {
    localStorage.setItem(SES_KEY, JSON.stringify({ uid: userId, exp: Date.now() + SESSION_HOURS * 3600e3 }));
  } catch (e) {}
}

const me = () => DB.users.find(u => u.id === SESSION) || null;
const myBiz = () => { const u = me(); return u ? (DB.businesses.find(b => b.id === u.businessId) || null) : null; };
const userById = id => DB.users.find(u => u.id === id) || null;
const bizUsers = (active = null) => {
  const b = myBiz();
  if (!b) return [];
  return DB.users.filter(u => u.businessId === b.id && (active === null || !!u.active === active));
};
const deptName = id => { const b = myBiz(); const d = b && b.departments.find(x => x.id === id); return d ? d.name : '—'; };
const posName = id => { const b = myBiz(); const p = b && b.positions.find(x => x.id === id); return p ? p.name : '—'; };
const locName = id => { const b = myBiz(); const l = b && b.locations.find(x => x.id === id); return l ? l.name : '—'; };
const settings = () => (myBiz() && myBiz().settings) || blankSettings();

const ALL_PERMS = ['manageEmployees', 'editSchedule', 'approveTimeOff', 'approveTimesheets',
  'viewPayroll', 'manageSettings', 'sendAnnouncements'];
const PERM_LABEL = {
  manageEmployees: 'Add / edit employees', editSchedule: 'Create & edit schedules',
  approveTimeOff: 'Approve time-off', approveTimesheets: 'Approve timesheets',
  viewPayroll: 'View pay rates & payroll', manageSettings: 'Change business settings',
  sendAnnouncements: 'Send announcements'
};
function can(key) {
  const u = me();
  if (!u) return false;
  if (u.role === 'owner') return true;
  if (u.role === 'employee') return false;
  return !!(u.perms && u.perms[key]);
}
const isManager = () => { const u = me(); return !!u && (u.role === 'owner' || u.role === 'manager'); };

/* ===================== crypto ===================== */
const enc = new TextEncoder();
async function hashPw(pw, salt) {
  if (window.crypto && crypto.subtle && crypto.subtle.importKey) {
    try {
      const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256);
      return 'p$' + [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {}
  }
  const text = salt + '::' + pw;
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return 'f$' + h.toString(16);
}
const newSalt = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const newRecovery = () => {
  const chunk = () => Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X');
  return chunk() + '-' + chunk() + '-' + chunk();
};

/* ===================== ui primitives ===================== */
function toast(msg, type = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + (type === 'ok' ? '' : type);
  t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => t.remove(), 4200);
}
let modalEl = null;
function openModal(title, html, opts = {}) {
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = '<div class="modal ' + (opts.wide ? 'wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
    '<div class="modal-head"><h3>' + esc(title) + '</h3>' +
    '<button class="icon-btn" data-act="close-modal" aria-label="Close">✕</button></div>' +
    '<div class="modal-body">' + html + '</div></div>';
  $('#modal-root').append(wrap);
  modalEl = wrap;
  wrap.addEventListener('mousedown', e => { if (e.target === wrap) closeModal(); });
  setTimeout(() => { const f = wrap.querySelector('input:not([type=hidden]):not([type=checkbox]),select,textarea,button'); if (f) f.focus(); }, 40);
  return wrap;
}
function closeModal() { if (modalEl) { modalEl.remove(); modalEl = null; } }
function confirmBox(msg, onYes, label = 'Confirm') {
  openModal('Please confirm',
    '<p>' + esc(msg) + '</p><div class="row"><button class="btn btn-danger" data-act="confirm-yes">' + esc(label) + '</button>' +
    '<button class="btn" data-act="close-modal">Cancel</button></div>');
  pendingConfirm = onYes;
}
let pendingConfirm = null;
function download(name, text, type = 'text/csv;charset=utf-8') {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const csvCell = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
const toCSV = rows => rows.map(r => r.map(csvCell).join(',')).join('\r\n');
function printArea(sel) {
  const node = $(sel);
  if (!node) return;
  const w = window.open('', '_blank', 'width=1000,height=800');
  if (!w) { window.print(); return; }
  const link = $('link[rel=stylesheet]');
  w.document.write('<html><head><title>Staff-U-Lator</title>' +
    (link ? '<link rel="stylesheet" href="' + link.href + '">' : '') +
    '<style>body{background:#fff;color:#000;padding:18px}.no-print{display:none}</style></head><body>' +
    node.innerHTML + '</body></html>');
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 400);
}
function fileToDataURL(file) {
  return new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
}

/* ===================== theme ===================== */
function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}
function setTheme(t) {
  if (t === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  else document.documentElement.removeAttribute('data-theme');
  try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
  const btn = $('#theme-btn');
  if (btn) {
    btn.textContent = t === 'dark' ? '☀' : '☾';
    btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
}
function toggleTheme() { setTheme(currentTheme() === 'dark' ? 'light' : 'dark'); }

/* ===================== audit + notifications ===================== */
function audit(action, detail) {
  const u = me();
  if (!u) return;
  DB.audit.push({ id: uid('a'), businessId: u.businessId, userId: u.id, action, detail: detail || '', at: new Date().toISOString() });
}
function notify(userId, type, text) {
  const u = me();
  if (!userId) return;
  DB.notifications.push({ id: uid('n'), businessId: u ? u.businessId : null, userId, type, text, at: new Date().toISOString(), read: false });
}
function notifyManagers(type, text) {
  bizUsers(true).filter(u => u.role === 'owner' || u.role === 'manager').forEach(m => notify(m.id, type, text));
}
function unreadCount() {
  const u = me();
  return u ? DB.notifications.filter(n => n.userId === u.id && !n.read).length : 0;
}

/* ===================== time math ===================== */
function entryMinutes(e) {
  if (!e || !e.in || !e.out) return 0;
  let m = spanMin(e.in, e.out);
  let b = 0;
  (e.breaks || []).forEach(br => { if (br.in && br.out) b += spanMin(br.in, br.out); });
  return Math.max(0, m - b);
}
const entryHours = e => entryMinutes(e) / 60;
function weekEntries(userId, weekStart) {
  const end = addDays(weekStart, 6);
  return DB.timeEntries.filter(e => e.userId === userId && e.date >= weekStart && e.date <= end);
}
function weekHours(userId, weekStart) {
  return weekEntries(userId, weekStart).reduce((s, e) => s + entryHours(e), 0);
}
function payrollFor(userId, from, to) {
  const u = userById(userId);
  const b = myBiz();
  const s = (b && b.settings) || blankSettings();
  const rate = Number(u && u.payRate) || 0;
  const otDaily = Number(s.otDaily) || 8;
  const dtAfter = Math.max(Number(s.dtAfter) || 12, otDaily);
  const otWeek = Number(s.otWeek) || 40;
  const rows = DB.timeEntries.filter(e => e.userId === userId && e.date >= from && e.date <= to);

  const byDay = {};
  rows.forEach(e => { byDay[e.date] = (byDay[e.date] || 0) + entryHours(e); });

  let reg = 0, ot = 0, dt = 0;
  const weekBuckets = {};

  Object.keys(byDay).sort().forEach(d => {
    const h = byDay[d];
    const dayDt = Math.max(0, h - dtAfter);
    const dayOt = clamp(h - otDaily, 0, dtAfter - otDaily);
    const dayReg = Math.max(0, h - dayDt - dayOt);
    dt += dayDt;
    ot += dayOt;
    reg += dayReg;
    const ws = startOfWeek(d, s.weekStart || 0);
    weekBuckets[ws] = (weekBuckets[ws] || 0) + dayReg + dayOt;
  });

  Object.values(weekBuckets).forEach(w => {
    if (w > otWeek) {
      const ex = Math.min(w - otWeek, reg);
      reg -= ex;
      ot += ex;
    }
  });

  const gross = reg * rate + ot * rate * 1.5 + dt * rate * 2;
  return { reg, ot, dt, total: reg + ot + dt, gross, rate };
}

/* ===================== navigation ===================== */
const NAV_OWNER = [
  { g: 'Workforce', items: [['#/dashboard', 'Dashboard', '▦'], ['#/schedule', 'Schedule', '🗓'], ['#/clock', 'Time Clock', '⏱'], ['#/timesheets', 'Timesheets', '🧾'], ['#/payroll', 'Payroll', '💵'], ['#/reports', 'Reports', '📊']] },
  { g: 'People', items: [['#/employees', 'Employees', '👥'], ['#/availability', 'Availability', '🕒'], ['#/timeoff', 'Time Off', '🌴'], ['#/swaps', 'Shift Swaps', '🔁'], ['#/announcements', 'Announcements', '📣'], ['#/messages', 'Messages', '💬']] },
  { g: 'Business', items: [['#/structure', 'Departments & Roles', '🏷'], ['#/settings', 'Settings', '⚙'], ['#/billing', 'Billing', '💳'], ['#/audit', 'Activity Log', '📜']] },
  { g: 'Account', items: [['#/notifications', 'Notifications', '🔔'], ['#/account', 'My Account', '👤']] }
];
const NAV_EMPLOYEE = [
  { g: 'My Work', items: [['#/dashboard', 'My Dashboard', '▦'], ['#/my-schedule', 'My Schedule', '🗓'], ['#/clock', 'Clock In / Out', '⏱'], ['#/availability', 'My Availability', '🕒'], ['#/timeoff', 'Time Off', '🌴'], ['#/swaps', 'Shift Swaps', '🔁'], ['#/timesheets', 'My Timesheet', '🧾']] },
  { g: 'Team', items: [['#/announcements', 'Announcements', '📣'], ['#/messages', 'Messages', '💬'], ['#/notifications', 'Notifications', '🔔'], ['#/account', 'My Account', '👤']] }
];
const ROUTE_PERM = {
  '#/employees': 'manageEmployees', '#/schedule': 'editSchedule', '#/timeoff': 'approveTimeOff',
  '#/swaps': 'editSchedule', '#/timesheets': 'approveTimesheets', '#/payroll': 'viewPayroll',
  '#/settings': 'manageSettings', '#/structure': 'manageSettings', '#/reports': 'viewPayroll',
  '#/billing': 'manageSettings', '#/audit': 'manageSettings'
};
function navAllowed(href) {
  const u = me();
  if (!u) return false;
  if (u.role === 'owner') return true;
  if (u.role === 'employee') return !ROUTE_PERM[href];
  const p = ROUTE_PERM[href];
  return !p || can(p);
}
function shell(activeHref, inner) {
  const u = me(), b = myBiz();
  if (!u || !b) return inner;
  const nav = u.role === 'employee' ? NAV_EMPLOYEE : NAV_OWNER;
  const nb = unreadCount();
  const links = nav.map(group => {
    const items = group.items.filter(i => navAllowed(i[0]));
    if (!items.length) return '';
    return '<div class="navgroup">' + group.g + '</div>' + items.map(i => {
      const badge = (i[0] === '#/notifications' && nb) ? '<span class="badge">' + nb + '</span>' : '';
      return '<a class="navlink' + (i[0] === activeHref ? ' active' : '') + '" href="' + i[0] + '"' +
        (i[0] === activeHref ? ' aria-current="page"' : '') + '><span class="ic" aria-hidden="true">' + i[2] + '</span>' +
        esc(i[1]) + badge + '</a>';
    }).join('');
  }).join('');
  const logo = b.logo ? '<img class="mark" src="' + b.logo + '" alt="">' : '<span class="mark">SU</span>';
  const avatar = u.avatar
    ? '<img src="' + u.avatar + '" alt="">'
    : esc(initials(u));
  const dark = currentTheme() === 'dark';
  return '<div class="shell">' +
    '<aside class="sidebar" id="sidebar"><div class="brand">' + logo + '<span>Staff-U-Lator</span></div>' + links +
    '<div style="padding:1rem .6rem 0"><button class="btn btn-sm" data-act="logout" style="width:100%">Log out</button></div></aside>' +
    '<div class="main"><header class="topbar">' +
    '<button class="icon-btn hamburger" data-act="toggle-nav" aria-label="Toggle menu" aria-expanded="false">☰</button>' +
    '<div class="bizname">' + esc(b.name) + '</div>' +
    '<div class="row" style="margin-left:auto">' +
    '<button class="icon-btn" id="theme-btn" data-act="theme" aria-label="' + (dark ? 'Switch to light theme' : 'Switch to dark theme') + '">' + (dark ? '☀' : '☾') + '</button>' +
    '<a href="#/account" class="avatar" title="' + esc(fullName(u)) + '" aria-label="My account">' + avatar + '</a>' +
    '</div></header><main class="content" id="content">' + inner + '</main></div></div>';
}

/* ===================== router ===================== */
const routes = [];
const route = (re, roles, fn) => routes.push({ re, roles, fn });
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
async function render() {
  const h = location.hash || '#/dashboard';
  const u = me();
  closeModal();
  if (!u) {
    $('#app').innerHTML = (h === '#/signup') ? viewSignup() : viewLogin();
    return;
  }
  if (!myBiz()) { logout(); return; }
  for (const r of routes) {
    const m = h.match(r.re);
    if (m && r.roles.includes(u.role)) {
      const out = await r.fn.apply(null, m.slice(1));
      if (!out) return;
      const html = typeof out === 'string' ? out : out.html;
      $('#app').innerHTML = shell(h, html);
      if (typeof out === 'object' && out.mount) out.mount();
      const sb = $('#sidebar');
      if (sb) sb.classList.remove('open');
      const hb = $('.hamburger');
      if (hb) hb.setAttribute('aria-expanded', 'false');
      return;
    }
  }
  if (h !== '#/dashboard') { go('#/dashboard'); return; }
  $('#app').innerHTML = shell(h, '<div class="card"><h2>Not found</h2><p class="muted">That page does not exist or you do not have access.</p></div>');
}
function logout() {
  try { localStorage.removeItem(SES_KEY); } catch (e) {}
  SESSION = null;
  go('#/login');
  render();
}

/* ===================== auth views ===================== */
function viewLogin() {
  return '<div class="auth"><div class="card"><div class="brand" style="padding-bottom:.5rem"><span class="mark">SU</span><span>Staff-U-Lator</span></div>' +
    '<h1 style="font-size:1.3rem">Welcome back</h1>' +
    '<p class="muted" style="font-size:.88rem">Scheduling, time clock, and timesheets in one place.</p>' +
    '<form data-form="login">' +
    '<div class="field"><label for="l-email">Email</label><input id="l-email" type="email" name="email" required autocomplete="username"></div>' +
    '<div class="field"><label for="l-pw">Password</label><input id="l-pw" type="password" name="password" required autocomplete="current-password"></div>' +
    '<button class="btn btn-primary" style="width:100%">Log in</button></form>' +
    '<p style="margin:.9rem 0 0;font-size:.88rem">New business? <a href="#/signup">Create an account</a></p>' +
    '<p style="font-size:.8rem;margin:0"><button class="btn btn-ghost btn-sm" data-act="forgot">Forgot password? Use a recovery code</button></p>' +
    '<hr style="border:0;border-top:1px solid var(--line);margin:1rem 0">' +
    '<button class="btn btn-sm" data-act="seed" style="width:100%">Load demo business</button>' +
    '<p class="muted" style="font-size:.75rem;margin-top:.5rem">Demo owner: owner@demo.test / demo1234</p></div></div>';
}
function viewSignup() {
  return '<div class="auth"><div class="card"><div class="brand" style="padding-bottom:.5rem"><span class="mark">SU</span><span>Staff-U-Lator</span></div>' +
    '<h1 style="font-size:1.3rem">Create your business account</h1>' +
    '<p class="muted" style="font-size:.88rem">Free to run. Your data stays on this device.</p>' +
    '<form data-form="signup">' +
    '<div class="grid2"><div class="field"><label for="s-fn">First name</label><input id="s-fn" name="firstName" required></div>' +
    '<div class="field"><label for="s-ln">Last name</label><input id="s-ln" name="lastName" required></div></div>' +
    '<div class="field"><label for="s-biz">Business name</label><input id="s-biz" name="bizName" required placeholder="e.g. Harbor Street Diner"></div>' +
    '<div class="field"><label for="s-em">Email</label><input id="s-em" type="email" name="email" required autocomplete="username"></div>' +
    '<div class="field"><label for="s-pw">Password</label><input id="s-pw" type="password" name="password" required minlength="8" autocomplete="new-password"><div class="hint">At least 8 characters.</div></div>' +
    '<button class="btn btn-primary" style="width:100%">Create account</button></form>' +
    '<p style="margin:.9rem 0 0;font-size:.88rem">Already have an account? <a href="#/login">Log in</a></p></div></div>';
}
function viewRecovery() {
  openModal('Recover your account',
    '<p class="muted" style="font-size:.88rem">Enter your email and the recovery code you saved when you created the account.</p>' +
    '<form data-form="recover">' +
    '<div class="field"><label for="r-em">Email</label><input id="r-em" type="email" name="email" required></div>' +
    '<div class="field"><label for="r-code">Recovery code</label><input id="r-code" name="code" required placeholder="XXXX-XXXX-XXXX"></div>' +
    '<div class="field"><label for="r-pw">New password</label><input id="r-pw" type="password" name="password" required minlength="8"></div>' +
    '<button class="btn btn-primary" style="width:100%">Set new password</button></form>');
}

/* ===================== dashboard ===================== */
function viewDashboard() {
  const u = me(), b = myBiz(), t = todayISO();
  const ws = startOfWeek(t, b.settings.weekStart || 0);
  if (u.role === 'employee') {
    const mine = DB.shifts.filter(s => s.userId === u.id && s.date >= t && s.status === 'published')
      .sort((a, c) => (a.date + a.start).localeCompare(c.date + c.start));
    const next = mine[0];
    const open = DB.timeEntries.find(e => e.userId === u.id && e.date === t && !e.out);
    const wh = weekHours(u.id, ws);
    const pendingSwap = DB.swaps.filter(s => (s.fromUserId === u.id || s.toUserId === u.id) && s.status !== 'done').length;
    const approvedOff = DB.timeOff.filter(r => r.userId === u.id && r.status === 'approved' && r.startDate >= t);
    const items = mine.slice(0, 6).map(s => {
      const ack = s.ack
        ? '<span class="pill pub">Seen</span>'
        : '<button class="btn btn-sm" data-act="ack-shift" data-id="' + s.id + '">Acknowledge</button>';
      return '<li><div><strong>' + fmtDate(s.date) + '</strong><div class="muted">' + esc(s.start) + '–' + esc(s.end) +
        ' · ' + esc(posName(s.positionId)) + ' · ' + esc(locName(s.locationId)) + '</div></div>' + ack + '</li>';
    }).join('');
    return '<div class="spread"><div><h1>Hi, ' + esc(u.firstName) + '</h1><p class="muted">' + fmtLong(t) + '</p></div>' +
      '<div class="row"><button class="btn" data-act="goto" data-href="#/timeoff">Request time off</button>' +
      '<button class="btn btn-primary" data-act="goto" data-href="#/clock">' + (open ? 'Clock out' : 'Clock in') + '</button></div></div>' +
      '<div class="grid2" style="margin:1rem 0">' +
      '<div class="stat"><div class="k">Next shift</div><div class="v" style="font-size:1.05rem">' +
      (next ? esc(fmtDate(next.date)) + ' · ' + esc(next.start) + '–' + esc(next.end) : 'None scheduled') + '</div></div>' +
      '<div class="stat"><div class="k">Hours this week</div><div class="v' + (wh > 35 ? ' warn' : '') + '">' + num(wh) + '</div></div>' +
      '<div class="stat"><div class="k">Pending swaps</div><div class="v">' + pendingSwap + '</div></div>' +
      '<div class="stat"><div class="k">Upcoming time off</div><div class="v" style="font-size:1.05rem">' +
      (approvedOff.length ? fmtDate(approvedOff[0].startDate) : 'None') + '</div></div></div>' +
      '<div class="grid2"><div class="card"><h2 style="font-size:1.05rem">My upcoming shifts</h2>' +
      (items ? '<ul class="list">' + items + '</ul>' : '<p class="muted">No published shifts yet.</p>') + '</div>' +
      '<div class="card"><h2 style="font-size:1.05rem">Announcements</h2>' + announcementList(true) + '</div></div>';
  }
  const staff = bizUsers(true);
  const todays = DB.shifts.filter(s => s.date === t);
  const openShifts = DB.shifts.filter(s => !s.userId && s.date >= t);
  const pendOff = DB.timeOff.filter(r => r.status === 'pending');
  const pendSwap = DB.swaps.filter(s => s.status === 'peer_accepted');
  const pendTs = DB.timeEntries.filter(e => e.out && !e.approved && e.date >= addDays(t, -14));
  const totalWeek = staff.reduce((sum, s) => sum + weekHours(s.id, ws), 0);
  const otRisk = staff.filter(s => weekHours(s.id, ws) > (b.settings.otWarn || 38));
  const todayItems = todays.slice().sort((a, c) => a.start.localeCompare(c.start)).map(s => {
    const who = s.userId ? esc(fullName(userById(s.userId))) : 'OPEN';
    const pill = s.userId ? s.status : 'open';
    return '<li><div><strong>' + esc(s.start) + '–' + esc(s.end) + '</strong><div class="muted">' + who +
      ' · ' + esc(posName(s.positionId)) + '</div></div><span class="pill ' + pill + '">' + pill + '</span></li>';
  }).join('');
  const decisions = pendOff.slice(0, 5).map(r =>
    '<li><div><strong>' + esc(fullName(userById(r.userId))) + '</strong><div class="muted">' + esc(r.type) +
    ' · ' + fmtDate(r.startDate) + '</div></div><button class="btn btn-sm" data-act="goto" data-href="#/timeoff">Review</button></li>'
  ).join('') + pendSwap.slice(0, 5).map(s =>
    '<li><div><strong>Shift swap</strong><div class="muted">' + esc(fullName(userById(s.fromUserId))) +
    ' → ' + esc(fullName(userById(s.toUserId))) + '</div></div><button class="btn btn-sm" data-act="goto" data-href="#/swaps">Review</button></li>'
  ).join('');
  return '<div class="spread"><div><h1>Dashboard</h1><p class="muted">' + esc(b.name) + ' · ' + fmtLong(t) + '</p></div>' +
    '<div class="row"><button class="btn" data-act="goto" data-href="#/schedule">Open schedule</button>' +
    (can('manageEmployees') ? '<button class="btn btn-primary" data-act="new-employee">Add employee</button>' : '') + '</div></div>' +
    (otRisk.length ? '<div class="banner warn">Overtime watch: ' + otRisk.map(x => esc(fullName(x))).join(', ') +
      ' approaching the ' + (b.settings.otWarn || 38) + 'h threshold.</div>' : '') +
    (pendTs.length ? '<div class="banner info">' + pendTs.length + ' time entry(ies) need approval. <a href="#/timesheets">Review</a></div>' : '') +
    '<div class="grid2" style="margin:1rem 0">' +
    '<div class="stat"><div class="k">Active employees</div><div class="v">' + staff.length + '</div></div>' +
    '<div class="stat"><div class="k">Shifts today</div><div class="v">' + todays.length + '</div></div>' +
    '<div class="stat"><div class="k">Open shifts</div><div class="v' + (openShifts.length ? ' warn' : '') + '">' + openShifts.length + '</div></div>' +
    '<div class="stat"><div class="k">Hours scheduled this week</div><div class="v">' + num(totalWeek) + '</div></div>' +
    '<div class="stat"><div class="k">Pending time off</div><div class="v' + (pendOff.length ? ' warn' : '') + '">' + pendOff.length + '</div></div>' +
    '<div class="stat"><div class="k">Swaps awaiting you</div><div class="v' + (pendSwap.length ? ' warn' : '') + '">' + pendSwap.length + '</div></div></div>' +
    '<div class="grid2"><div class="card"><h2 style="font-size:1.05rem">Today on the clock</h2>' +
    (todayItems ? '<ul class="list">' + todayItems + '</ul>' : '<p class="muted">Nothing scheduled today.</p>') + '</div>' +
    '<div class="card"><h2 style="font-size:1.05rem">Needs your decision</h2>' +
    (decisions ? '<ul class="list">' + decisions + '</ul>' : '<p class="muted">All caught up.</p>') + '</div></div>';
}

/* ===================== schedule ===================== */
let schedWeek = null, schedLoc = 'all', schedDept = 'all';

function viewSchedule() {
  const b = myBiz();
  const ws = b.settings.weekStart || 0;
  if (!schedWeek) schedWeek = startOfWeek(todayISO(), ws);
  const days = [];
  for (let i = 0; i < 7; i++) days.push(addDays(schedWeek, i));
  let staff = bizUsers(true).sort((a, c) => fullName(a).localeCompare(fullName(c)));
  if (schedDept !== 'all') staff = staff.filter(s => s.departmentId === schedDept);
  const shifts = DB.shifts.filter(s => s.date >= days[0] && s.date <= days[6] &&
    (schedLoc === 'all' || s.locationId === schedLoc));
  const conflicts = new Set();
  staff.forEach(u => {
    const list = shifts.filter(s => s.userId === u.id).sort((a, c) => (a.date + a.start).localeCompare(c.date + c.start));
    list.forEach((s, i) => {
      list.slice(i + 1).forEach(o => {
        if (o.date === s.date && toMin(o.start) < toMin(s.end) && toMin(s.start) < toMin(o.end)) {
          conflicts.add(s.id);
          conflicts.add(o.id);
        }
      });
    });
  });
  const weekTotal = shifts.reduce((sum, s) => sum + (s.userId ? hrsOf(s.start, s.end) : 0), 0);
  const published = shifts.filter(s => s.status === 'published').length;
  const rows = staff.map(u => {
    const wh = weekHours(u.id, ws);
    const cells = days.map(d => {
      const cell = shifts.filter(s => s.userId === u.id && s.date === d);
      const chips = cell.map(s => {
        const cls = 'chip ' + (s.status === 'published' ? 'published' : 'draft') +
          (conflicts.has(s.id) ? ' conflict' : '') +
          (availableAt(u, d, s.start, s.end) ? '' : ' availwarn');
        return '<button type="button" class="' + cls + '" draggable="true" data-act="edit-shift" data-id="' + s.id +
          '" aria-label="Shift ' + esc(s.start) + ' to ' + esc(s.end) + ', ' + esc(posName(s.positionId)) + ', edit">' +
          '<span class="t">' + esc(s.start) + '–' + esc(s.end) + '</span>' + esc(posName(s.positionId)) + (s.note ? ' 📝' : '') + '</button>';
      }).join('');
      return '<td class="dropzone' + (d === todayISO() ? ' today' : '') + '" data-uid="' + u.id + '" data-date="' + d + '">' +
        chips + '<button type="button" class="celladd" data-act="new-shift" data-uid="' + u.id + '" data-date="' + d +
        '" aria-label="Add shift for ' + esc(fullName(u)) + ' on ' + esc(fmtDate(d)) + '">+</button></td>';
    }).join('');
    return '<tr><th scope="row" style="text-transform:none;font-size:.85rem;letter-spacing:0;color:var(--ink)"><strong>' + esc(fullName(u)) + '</strong>' +
      '<div class="muted" style="font-size:.75rem;font-weight:400">' + esc(u.empNo || '') + ' · ' + esc(deptName(u.departmentId)) + '</div>' +
      '<div class="muted" style="font-size:.75rem;font-weight:400">' + num(wh) + 'h' +
      (wh > (b.settings.otWarn || 38) ? ' <span class="pill bad">OT</span>' : '') + '</div></th>' + cells + '</tr>';
  }).join('');
  const head = days.map(d => '<th scope="col"' + (d === todayISO() ? ' style="color:var(--brand)"' : '') + '>' + esc(fmtDate(d)) + '</th>').join('');
  const openShifts = DB.shifts.filter(s => !s.userId && s.date >= days[0] && s.date <= days[6]);
  const locOpts = b.locations.map(l => '<option value="' + l.id + '"' + (schedLoc === l.id ? ' selected' : '') + '>' + esc(l.name) + '</option>').join('');
  const deptOpts = b.departments.map(d => '<option value="' + d.id + '"' + (schedDept === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('');
  return '<div class="spread"><div><h1>Schedule</h1><p class="muted">Week of ' + fmtDate(days[0]) + ' · ' +
    shifts.length + ' shifts · ' + num(weekTotal) + 'h · ' + published + ' published</p></div>' +
    '<div class="row no-print"><button class="btn" data-act="week-prev">← Prev</button>' +
    '<button class="btn" data-act="week-this">This week</button>' +
    '<button class="btn" data-act="week-next">Next →</button></div></div>' +
    '<div class="row no-print" style="margin:.75rem 0">' +
    '<select data-act="filter-loc" aria-label="Filter by location" style="max-width:220px"><option value="all">All locations</option>' + locOpts + '</select>' +
    '<select data-act="filter-dept" aria-label="Filter by department" style="max-width:220px"><option value="all">All departments</option>' + deptOpts + '</select>' +
    '<button class="btn btn-sm" data-act="copy-week">Copy last week</button>' +
    '<button class="btn btn-sm" data-act="save-template">Save as template</button>' +
    (DB.templates.length ? '<button class="btn btn-sm" data-act="apply-template">Apply template</button>' : '') +
    '<button class="btn btn-sm btn-primary" data-act="publish-week" data-start="' + days[0] + '">Publish week</button>' +
    '<button class="btn btn-sm" data-act="print-schedule">Print</button></div>' +
    (conflicts.size ? '<div class="banner bad">' + conflicts.size + ' shift(s) overlap for the same employee.</div>' : '') +
    (openShifts.length ? '<div class="banner info">' + openShifts.length + ' open shift(s) this week waiting to be claimed.</div>' : '') +
    '<div class="schedwrap"><table class="sched"><thead><tr><th scope="col">Employee</th>' + head + '</tr></thead><tbody>' +
    (rows || '<tr><td colspan="8" class="empty">No employees match this filter.</td></tr>') + '</tbody></table></div>' +
    '<p class="muted" style="font-size:.8rem;margin-top:.6rem">Drag a shift to move it. Click a shift to edit. Click + to add. Dotted red border = outside availability.</p>';
}
function availableAt(u, date, start, end) {
  const day = dow(date);
  const a = (u.availability || []).find(x => x.day === day);
  if (!a || a.off) return true;
  return toMin(start) >= toMin(a.from) && toMin(end) <= toMin(a.to);
}
function shiftModal(shift) {
  const b = myBiz();
  const firstLoc = b.locations[0] ? b.locations[0].id : '';
  const s = shift || { id: '', userId: '', date: schedWeek || todayISO(), start: '09:00', end: '17:00',
    positionId: '', departmentId: '', locationId: firstLoc, note: '', status: 'draft' };
  const staffOpts = bizUsers(true).sort((a, c) => fullName(a).localeCompare(fullName(c)))
    .map(u => '<option value="' + u.id + '"' + (s.userId === u.id ? ' selected' : '') + '>' + esc(fullName(u)) + '</option>').join('');
  const posOpts = b.positions.map(p => '<option value="' + p.id + '"' + (s.positionId === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('');
  const deptOpts = b.departments.map(d => '<option value="' + d.id + '"' + (s.departmentId === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('');
  const locOpts = b.locations.map(l => '<option value="' + l.id + '"' + (s.locationId === l.id ? ' selected' : '') + '>' + esc(l.name) + '</option>').join('');
  const repeatOpts = [1, 2, 3, 4, 6, 8].map(n => '<option value="' + n + '">' + n + ' week(s)</option>').join('');
  const del = shift ? '<button class="btn btn-danger" type="button" data-act="del-shift" data-id="' + s.id + '">Delete</button>' : '';
  openModal(shift ? 'Edit shift' : 'New shift',
    '<form data-form="save-shift"><input type="hidden" name="id" value="' + esc(s.id) + '">' +
    '<div class="field"><label for="sh-emp">Employee</label><select id="sh-emp" name="userId"><option value="">— Open shift (unassigned) —</option>' + staffOpts + '</select></div>' +
    '<div class="field"><label for="sh-date">Date</label><input id="sh-date" type="date" name="date" value="' + esc(s.date) + '" required></div>' +
    '<div class="grid2"><div class="field"><label for="sh-start">Start</label><input id="sh-start" type="time" name="start" value="' + esc(s.start) + '" required></div>' +
    '<div class="field"><label for="sh-end">End</label><input id="sh-end" type="time" name="end" value="' + esc(s.end) + '" required></div></div>' +
    '<div class="grid2"><div class="field"><label for="sh-pos">Position</label><select id="sh-pos" name="positionId"><option value="">—</option>' + posOpts + '</select></div>' +
    '<div class="field"><label for="sh-dept">Department</label><select id="sh-dept" name="departmentId"><option value="">—</option>' + deptOpts + '</select></div></div>' +
    '<div class="field"><label for="sh-loc">Location</label><select id="sh-loc" name="locationId">' + locOpts + '</select></div>' +
    '<div class="field"><label for="sh-note">Notes / instructions</label><textarea id="sh-note" name="note">' + esc(s.note || '') + '</textarea></div>' +
    '<div class="field"><label for="sh-rep">Repeat weekly for</label><select id="sh-rep" name="repeat">' + repeatOpts + '</select></div>' +
    '<div class="row"><button class="btn btn-primary" type="submit">Save shift</button>' + del + '</div></form>');
}

/* ===================== my schedule ===================== */
function viewMySchedule() {
  const u = me(), t = todayISO();
  const mine = DB.shifts.filter(s => s.userId === u.id && s.date >= addDays(t, -7))
    .sort((a, c) => (a.date + a.start).localeCompare(c.date + c.start));
  const open = DB.shifts.filter(s => !s.userId && s.status === 'published' && s.date >= t)
    .sort((a, c) => a.date.localeCompare(c.date));
  const byWeek = {};
  mine.forEach(s => {
    const w = startOfWeek(s.date, settings().weekStart || 0);
    (byWeek[w] = byWeek[w] || []).push(s);
  });
  const blocks = Object.keys(byWeek).sort().map(w => {
    const hrs = byWeek[w].reduce((sum, s) => sum + hrsOf(s.start, s.end), 0);
    return '<div class="card" style="margin-bottom:1rem"><div class="spread"><h2 style="font-size:1rem">Week of ' + fmtDate(w) +
      '</h2><span class="muted">' + num(hrs) + 'h</span></div><ul class="list">' +
      byWeek[w].map(s => '<li><div><strong>' + fmtDate(s.date) + '</strong><div class="muted">' + esc(s.start) + '–' + esc(s.end) +
        ' · ' + esc(posName(s.positionId)) + ' · ' + esc(locName(s.locationId)) + '</div>' +
        (s.note ? '<div class="muted" style="font-size:.8rem">' + esc(s.note) + '</div>' : '') + '</div>' +
        '<div class="row"><span class="pill ' + (s.status === 'published' ? 'pub' : 'draft') + '">' + esc(s.status) + '</span>' +
        (s.userId ? '<button class="btn btn-sm" data-act="request-swap" data-id="' + s.id + '">Swap</button>' : '') + '</div></li>').join('') +
      '</ul></div>';
  }).join('');
  return '<h1>My Schedule</h1><p class="muted">Published shifts from the last week forward.</p>' + blocks +
    '<h2 style="font-size:1.05rem;margin-top:1.5rem">Open shifts you can claim</h2>' +
    (open.length ? '<ul class="list">' + open.map(s => '<li><div><strong>' + fmtDate(s.date) + '</strong><div class="muted">' +
      esc(s.start) + '–' + esc(s.end) + ' · ' + esc(posName(s.positionId)) + '</div></div>' +
      '<button class="btn btn-sm btn-primary" data-act="claim-shift" data-id="' + s.id + '">Claim</button></li>').join('') + '</ul>'
      : '<p class="muted">No open shifts right now.</p>') +
    (blocks ? '' : '<p class="muted" style="margin-top:1rem">Nothing scheduled yet.</p>');
}

/* ===================== clock ===================== */
function viewClock() {
  const u = me(), t = todayISO();
  const today = DB.timeEntries.filter(e => e.userId === u.id && e.date === t).sort((a, b) => (a.in || '').localeCompare(b.in || ''));
  const active = today.find(e => !e.out);
  const onBreak = active && (active.breaks || []).some(b => b.in && !b.out);
  const total = today.reduce((s, e) => s + entryHours(e), 0);
  const rows = today.map(e => '<tr><td>' + esc(e.in || '—') + '</td><td>' + esc(e.out || '—') + '</td><td>' +
    (e.breaks || []).map(b => esc(b.in) + '–' + esc(b.out || '…')).join(', ') + '</td><td>' + num(entryHours(e)) + '</td>' +
    '<td>' + (e.approved ? '<span class="pill pub">approved</span>' : '<span class="pill pending">pending</span>') + '</td></tr>').join('');
  return '<h1>Time Clock</h1><p class="muted">' + fmtLong(t) + '</p>' +
    '<div class="card center" style="padding:1.5rem">' +
    '<div class="bigclock" id="live-clock">' + nowHHMM() + '</div>' +
    '<p class="muted">Hours today: <strong>' + num(total) + '</strong></p>' +
    '<div class="row" style="justify-content:center">' +
    (!active ? '<button class="btn btn-primary" data-act="clock-in">Clock in</button>'
      : (onBreak
        ? '<button class="btn btn-primary" data-act="break-end">End break</button>'
        : '<button class="btn" data-act="break-start">Start break</button>') +
        '<button class="btn btn-danger" data-act="clock-out">Clock out</button>') +
    '</div>' + (active ? '<p class="muted" style="font-size:.82rem;margin-top:.75rem">On the clock since ' + esc(active.in) +
      (onBreak ? ' · on break' : '') + '</p>' : '') + '</div>' +
    '<h2 style="font-size:1.05rem;margin-top:1.5rem">Today\'s entries</h2>' +
    '<div class="tablewrap"><table><thead><tr><th scope="col">In</th><th scope="col">Out</th><th scope="col">Breaks</th><th scope="col">Hours</th><th scope="col">Status</th></tr></thead>' +
    '<tbody>' + (rows || '<tr><td colspan="5" class="empty">No entries yet today.</td></tr>') + '</tbody></table></div>';
}

/* ===================== timesheets ===================== */
let tsWeek = null, tsUser = 'all';
function viewTimesheets() {
  const b = myBiz();
  const approver = can('approveTimesheets');
  if (!tsWeek) tsWeek = startOfWeek(todayISO(), b.settings.weekStart || 0);
  const end = addDays(tsWeek, 6);
  let list = DB.timeEntries.filter(e => e.date >= tsWeek && e.date <= end);
  if (approver && tsUser !== 'all') list = list.filter(e => e.userId === tsUser);
  if (!approver) list = list.filter(e => e.userId === me().id);
  list.sort((a, c) => (a.date + (a.in || '')).localeCompare(c.date + (c.in || '')));
  const rows = list.map(e => {
    const u = userById(e.userId);
    return '<tr><td>' + fmtDate(e.date) + '</td><td>' + esc(fullName(u)) + '</td><td>' + esc(e.in || '—') + '</td><td>' +
      esc(e.out || '—') + '</td><td>' + num(entryHours(e)) + '</td>' +
      '<td>' + (e.approved ? '<span class="pill pub">approved</span>' : '<span class="pill pending">pending</span>') + '</td>' +
      '<td class="no-print"><div class="row">' +
      (approver && !e.approved ? '<button class="btn btn-sm btn-primary" data-act="approve-entry" data-id="' + e.id + '">Approve</button>' : '') +
      (approver && e.approved ? '<button class="btn btn-sm" data-act="unapprove-entry" data-id="' + e.id + '">Undo</button>' : '') +
      ((!approver || approver) ? '<button class="btn btn-sm" data-act="edit-entry" data-id="' + e.id + '">Edit</button>' : '') +
      '</div></td></tr>';
  }).join('');
  const total = list.reduce((s, e) => s + entryHours(e), 0);
  const userOpts = bizUsers(true).map(u => '<option value="' + u.id + '"' + (tsUser === u.id ? ' selected' : '') + '>' + esc(fullName(u)) + '</option>').join('');
  return '<div class="spread"><div><h1>' + (approver ? 'Timesheets' : 'My Timesheet') + '</h1>' +
    '<p class="muted">Week of ' + fmtDate(tsWeek) + ' · ' + num(total) + 'h</p></div>' +
    '<div class="row no-print"><button class="btn" data-act="ts-prev">← Prev</button>' +
    '<button class="btn" data-act="ts-this">This week</button>' +
    '<button class="btn" data-act="ts-next">Next →</button></div></div>' +
    '<div class="row no-print" style="margin:.75rem 0">' +
    (approver ? '<select data-act="ts-user" aria-label="Filter by employee" style="max-width:240px"><option value="all">All employees</option>' + userOpts + '</select>' : '') +
    '<button class="btn btn-sm" data-act="add-entry">Add entry</button>' +
    (approver ? '<button class="btn btn-sm btn-primary" data-act="approve-week">Approve all</button>' : '') +
    '<button class="btn btn-sm" data-act="export-timesheet">Export CSV</button>' +
    '<button class="btn btn-sm" data-act="print-timesheet">Print</button></div>' +
    '<div class="tablewrap" id="ts-print"><table><thead><tr><th scope="col">Date</th><th scope="col">Employee</th><th scope="col">In</th>' +
    '<th scope="col">Out</th><th scope="col">Hours</th><th scope="col">Status</th><th scope="col" class="no-print"></th></tr></thead>' +
    '<tbody>' + (rows || '<tr><td colspan="7" class="empty">No entries this week.</td></tr>') + '</tbody></table></div>';
}
function entryModal(entry) {
  const u = me();
  const e = entry || { id: '', userId: u.id, date: todayISO(), in: '09:00', out: '17:00' };
  const staffOpts = bizUsers(true).map(x => '<option value="' + x.id + '"' + (e.userId === x.id ? ' selected' : '') + '>' + esc(fullName(x)) + '</option>').join('');
  openModal(entry ? 'Edit time entry' : 'Add time entry',
    '<form data-form="save-entry"><input type="hidden" name="id" value="' + esc(e.id) + '">' +
    (can('approveTimesheets') ? '<div class="field"><label for="en-emp">Employee</label><select id="en-emp" name="userId">' + staffOpts + '</select></div>' : '') +
    '<div class="field"><label for="en-date">Date</label><input id="en-date" type="date" name="date" value="' + esc(e.date) + '" required></div>' +
    '<div class="grid2"><div class="field"><label for="en-in">Clock in</label><input id="en-in" type="time" name="in" value="' + esc(e.in) + '" required></div>' +
    '<div class="field"><label for="en-out">Clock out</label><input id="en-out" type="time" name="out" value="' + esc(e.out || '') + '"></div></div>' +
    '<div class="row"><button class="btn btn-primary" type="submit">Save</button>' +
    (entry ? '<button class="btn btn-danger" type="button" data-act="del-entry" data-id="' + e.id + '">Delete</button>' : '') + '</div></form>');
}

/* ===================== payroll ===================== */
let payWeek = null;
function viewPayroll() {
  const b = myBiz();
  if (!payWeek) payWeek = startOfWeek(todayISO(), b.settings.weekStart || 0);
  const end = addDays(payWeek, 6);
  const staff = bizUsers(true).sort((a, c) => fullName(a).localeCompare(fullName(c)));
  const rows = staff.map(u => {
    const p = payrollFor(u.id, payWeek, end);
    if (!p.total) return '';
    return '<tr><td>' + esc(fullName(u)) + '</td><td>' + money(p.rate) + '</td><td>' + num(p.reg) + '</td><td>' + num(p.ot) +
      '</td><td>' + num(p.dt) + '</td><td>' + num(p.total) + '</td><td><strong>' + money(p.gross) + '</strong></td></tr>';
  }).join('');
  const totals = staff.reduce((acc, u) => {
    const p = payrollFor(u.id, payWeek, end);
    acc.reg += p.reg; acc.ot += p.ot; acc.dt += p.dt; acc.gross += p.gross; return acc;
  }, { reg: 0, ot: 0, dt: 0, gross: 0 });
  return '<div class="spread"><div><h1>Payroll</h1><p class="muted">Week of ' + fmtDate(payWeek) +
    ' · daily OT over ' + (b.settings.otDaily || 8) + 'h · double time over ' + (b.settings.dtAfter || 12) + 'h</p></div>' +
    '<div class="row no-print"><button class="btn" data-act="pay-prev">← Prev</button>' +
    '<button class="btn" data-act="pay-this">This week</button>' +
    '<button class="btn" data-act="pay-next">Next →</button></div></div>' +
    '<div class="banner info no-print">Estimate only. Rules are configurable in Settings; verify against your local labour law.</div>' +
    '<div class="row no-print" style="margin:.75rem 0"><button class="btn btn-sm" data-act="export-payroll">Export CSV</button>' +
    '<button class="btn btn-sm" data-act="print-payroll">Print</button></div>' +
    '<div class="tablewrap" id="pay-print"><table><thead><tr><th scope="col">Employee</th><th scope="col">Rate</th>' +
    '<th scope="col">Reg</th><th scope="col">OT 1.5x</th><th scope="col">DT 2x</th><th scope="col">Hours</th><th scope="col">Gross</th></tr></thead>' +
    '<tbody>' + (rows || '<tr><td colspan="7" class="empty">No approved hours this week.</td></tr>') +
    '<tr><th scope="row">Total</th><td></td><td>' + num(totals.reg) + '</td><td>' + num(totals.ot) + '</td><td>' +
    num(totals.dt) + '</td><td>' + num(totals.reg + totals.ot + totals.dt) + '</td><td><strong>' + money(totals.gross) + '</strong></td></tr>' +
    '</tbody></table></div>';
}

/* ===================== reports ===================== */
let repFrom = null, repTo = null;
function viewReports() {
  const t = todayISO();
  if (!repFrom) repFrom = addDays(t, -13);
  if (!repTo) repTo = t;
  const staff = bizUsers(true);
  const rows = staff.map(u => {
    const p = payrollFor(u.id, repFrom, repTo);
    if (!p.total) return '';
    return '<tr><td>' + esc(fullName(u)) + '</td><td>' + esc(deptName(u.departmentId)) + '</td><td>' + num(p.reg) +
      '</td><td>' + num(p.ot) + '</td><td>' + num(p.dt) + '</td><td>' + money(p.gross) + '</td></tr>';
  }).join('');
  const byDept = {};
  staff.forEach(u => {
    const p = payrollFor(u.id, repFrom, repTo);
    const k = deptName(u.departmentId);
    byDept[k] = (byDept[k] || 0) + p.total;
  });
  const deptRows = Object.keys(byDept).filter(k => byDept[k] > 0)
    .map(k => '<tr><td>' + esc(k) + '</td><td>' + num(byDept[k]) + '</td></tr>').join('');
  const shiftCount = DB.shifts.filter(s => s.date >= repFrom && s.date <= repTo).length;
  const openCount = DB.shifts.filter(s => !s.userId && s.date >= repFrom && s.date <= repTo).length;
  return '<h1>Reports</h1>' +
    '<div class="row no-print" style="margin-bottom:1rem">' +
    '<div class="field" style="margin:0"><label for="rep-from">From</label><input id="rep-from" type="date" data-act="rep-from" value="' + repFrom + '"></div>' +
    '<div class="field" style="margin:0"><label for="rep-to">To</label><input id="rep-to" type="date" data-act="rep-to" value="' + repTo + '"></div>' +
    '<button class="btn btn-sm" data-act="export-report" style="align-self:flex-end">Export CSV</button></div>' +
    '<div class="grid2" style="margin-bottom:1rem">' +
    '<div class="stat"><div class="k">Shifts in range</div><div class="v">' + shiftCount + '</div></div>' +
    '<div class="stat"><div class="k">Unfilled shifts</div><div class="v' + (openCount ? ' warn' : '') + '">' + openCount + '</div></div></div>' +
    '<div class="tablewrap" style="margin-bottom:1rem"><table><thead><tr><th scope="col">Employee</th><th scope="col">Department</th>' +
    '<th scope="col">Reg</th><th scope="col">OT</th><th scope="col">DT</th><th scope="col">Gross</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="6" class="empty">No hours in this range.</td></tr>') + '</tbody></table></div>' +
    '<div class="tablewrap"><table><thead><tr><th scope="col">Department</th><th scope="col">Hours</th></tr></thead><tbody>' +
    (deptRows || '<tr><td colspan="2" class="empty">No department hours.</td></tr>') + '</tbody></table></div>';
}

/* ===================== employees ===================== */
function viewEmployees() {
  const list = bizUsers().sort((a, c) => fullName(a).localeCompare(fullName(c)));
  const rows = list.map(u => '<tr><td><strong>' + esc(fullName(u)) + '</strong><div class="muted" style="font-size:.8rem">' +
    esc(u.email) + '</div></td><td>' + esc(u.empNo || '—') + '</td><td>' + esc(deptName(u.departmentId)) + '</td>' +
    '<td>' + esc(posName(u.positionId)) + '</td><td>' + (u.role === 'employee' ? '' : '<span class="pill pub">' + esc(u.role) + '</span>') +
    (u.active ? '' : ' <span class="pill bad">inactive</span>') + '</td>' +
    '<td class="no-print"><div class="row"><button class="btn btn-sm" data-act="edit-employee" data-id="' + u.id + '">Edit</button>' +
    '<button class="btn btn-sm" data-act="reset-pw" data-id="' + u.id + '">Reset password</button>' +
    (u.active ? '<button class="btn btn-sm" data-act="deactivate-employee" data-id="' + u.id + '">Deactivate</button>'
      : '<button class="btn btn-sm" data-act="activate-employee" data-id="' + u.id + '">Reactivate</button>') +
    '</div></td></tr>').join('');
  return '<div class="spread"><div><h1>Employees</h1><p class="muted">' + list.filter(u => u.active).length + ' active</p></div>' +
    '<button class="btn btn-primary" data-act="new-employee">Add employee</button></div>' +
    '<div class="tablewrap"><table><thead><tr><th scope="col">Name</th><th scope="col">No.</th><th scope="col">Department</th>' +
    '<th scope="col">Position</th><th scope="col">Role</th><th scope="col" class="no-print"></th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="6" class="empty">No employees yet.</td></tr>') + '</tbody></table></div>';
}
function employeeModal(user) {
  const b = myBiz();
  const u = user || { id: '', firstName: '', lastName: '', email: '', empNo: '', role: 'employee',
    payRate: '', departmentId: '', positionId: '', locationId: '', perms: {}, active: true };
  const opt = (arr, sel) => arr.map(x => '<option value="' + x.id + '"' + (sel === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('');
  openModal(user ? 'Edit employee' : 'Add employee',
    '<form data-form="save-employee"><input type="hidden" name="id" value="' + esc(u.id) + '">' +
    '<div class="grid2"><div class="field"><label for="em-fn">First name</label><input id="em-fn" name="firstName" value="' + esc(u.firstName) + '" required></div>' +
    '<div class="field"><label for="em-ln">Last name</label><input id="em-ln" name="lastName" value="' + esc(u.lastName) + '" required></div></div>' +
    '<div class="field"><label for="em-em">Email</label><input id="em-em" type="email" name="email" value="' + esc(u.email) + '" required></div>' +
    '<div class="grid2"><div class="field"><label for="em-no">Employee number</label><input id="em-no" name="empNo" value="' + esc(u.empNo) + '"></div>' +
    '<div class="field"><label for="em-rate">Pay rate</label><input id="em-rate" type="number" step="0.01" min="0" name="payRate" value="' + esc(u.payRate) + '"></div></div>' +
    '<div class="grid2"><div class="field"><label for="em-dept">Department</label><select id="em-dept" name="departmentId"><option value="">—</option>' + opt(b.departments, u.departmentId) + '</select></div>' +
    '<div class="field"><label for="em-pos">Position</label><select id="em-pos" name="positionId"><option value="">—</option>' + opt(b.positions, u.positionId) + '</select></div></div>' +
    '<div class="grid2"><div class="field"><label for="em-loc">Location</label><select id="em-loc" name="locationId"><option value="">—</option>' + opt(b.locations, u.locationId) + '</select></div>' +
    '<div class="field"><label for="em-role">Role</label><select id="em-role" name="role">' +
    '<option value="employee"' + (u.role === 'employee' ? ' selected' : '') + '>Employee</option>' +
    '<option value="manager"' + (u.role === 'manager' ? ' selected' : '') + '>Manager</option>' +
    '<option value="owner"' + (u.role === 'owner' ? ' selected' : '') + '>Owner</option></select></div></div>' +
    (user ? '' : '<div class="field"><label for="em-pw">Temporary password</label><input id="em-pw" type="text" name="password" minlength="8" required><div class="hint">Share it, then have them change it under My Account.</div></div>') +
    '<fieldset><legend>Manager permissions</legend>' + ALL_PERMS.map(p =>
      '<label class="check" style="margin-bottom:.35rem"><input type="checkbox" name="perm_' + p + '"' +
      (u.perms && u.perms[p] ? ' checked' : '') + '> ' + PERM_LABEL[p] + '</label>').join('') + '</fieldset>' +
    '<button class="btn btn-primary" type="submit">Save employee</button></form>');
}

/* ===================== availability ===================== */
let availUser = null;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function viewAvailability() {
  const u = me();
  const manager = can('manageEmployees');
  if (!availUser || (!manager && availUser !== u.id)) availUser = u.id;
  const target = userById(availUser) || u;
  const opts = manager ? bizUsers(true).map(x => '<option value="' + x.id + '"' + (x.id === target.id ? ' selected' : '') + '>' + esc(fullName(x)) + '</option>').join('') : '';
  const rows = DAYS.map((name, i) => {
    const a = (target.availability || []).find(x => x.day === i) || { from: '09:00', to: '17:00', off: false };
    return '<tr><th scope="row">' + name + '</th>' +
      '<td><label class="check"><input type="checkbox" name="off_' + i + '"' + (a.off ? ' checked' : '') + '> Unavailable</label></td>' +
      '<td><input type="time" name="from_' + i + '" value="' + esc(a.from) + '" aria-label="' + name + ' from"></td>' +
      '<td><input type="time" name="to_' + i + '" value="' + esc(a.to) + '" aria-label="' + name + ' to"></td></tr>';
  }).join('');
  return '<div class="spread"><div><h1>Availability</h1><p class="muted">Shifts scheduled outside these hours are flagged.</p></div>' +
    (manager ? '<select data-act="avail-user" aria-label="Employee" style="max-width:240px">' + opts + '</select>' : '') + '</div>' +
    '<form data-form="save-availability"><input type="hidden" name="userId" value="' + esc(target.id) + '">' +
    '<div class="tablewrap"><table><thead><tr><th scope="col">Day</th><th scope="col">Status</th><th scope="col">From</th><th scope="col">To</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table></div>' +
    '<button class="btn btn-primary" style="margin-top:1rem">Save availability</button></form>';
}

/* ===================== time off ===================== */
function viewTimeOff() {
  const approver = can('approveTimeOff');
  let list = DB.timeOff.slice();
  if (!approver) list = list.filter(r => r.userId === me().id);
  list.sort((a, c) => c.startDate.localeCompare(a.startDate));
  const rows = list.map(r => '<tr><td>' + esc(fullName(userById(r.userId))) + '</td><td>' + esc(r.type) + '</td><td>' +
    fmtDate(r.startDate) + '</td><td>' + fmtDate(r.endDate) + '</td><td>' + esc(r.note || '') + '</td>' +
    '<td><span class="pill ' + (r.status === 'approved' ? 'pub' : r.status === 'rejected' ? 'bad' : 'pending') + '">' + esc(r.status) + '</span></td>' +
    '<td class="no-print">' + (approver && r.status === 'pending'
      ? '<div class="row"><button class="btn btn-sm btn-primary" data-act="decide-off" data-id="' + r.id + '" data-yes="1">Approve</button>' +
        '<button class="btn btn-sm" data-act="decide-off" data-id="' + r.id + '" data-yes="0">Deny</button></div>'
      : (!approver && r.status === 'pending' ? '<button class="btn btn-sm" data-act="cancel-off" data-id="' + r.id + '">Cancel</button>' : '')) + '</td></tr>').join('');
  return '<div class="spread"><div><h1>Time Off</h1><p class="muted">' + list.filter(r => r.status === 'pending').length + ' pending</p></div>' +
    '<button class="btn btn-primary" data-act="new-timeoff">Request time off</button></div>' +
    '<div class="tablewrap"><table><thead><tr><th scope="col">Employee</th><th scope="col">Type</th><th scope="col">From</th>' +
    '<th scope="col">To</th><th scope="col">Note</th><th scope="col">Status</th><th scope="col" class="no-print"></th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="7" class="empty">No requests.</td></tr>') + '</tbody></table></div>';
}
function timeOffModal() {
  openModal('Request time off',
    '<form data-form="save-timeoff">' +
    '<div class="field"><label for="to-type">Type</label><select id="to-type" name="type">' +
    ['Vacation', 'Sick', 'Personal', 'Unpaid', 'Other'].map(t => '<option>' + t + '</option>').join('') + '</select></div>' +
    '<div class="grid2"><div class="field"><label for="to-from">From</label><input id="to-from" type="date" name="startDate" value="' + todayISO() + '" required></div>' +
    '<div class="field"><label for="to-to">To</label><input id="to-to" type="date" name="endDate" value="' + todayISO() + '" required></div></div>' +
    '<div class="field"><label for="to-note">Note</label><textarea id="to-note" name="note"></textarea></div>' +
    '<button class="btn btn-primary" type="submit">Submit request</button></form>');
}

/* ===================== swaps ===================== */
function viewSwaps() {
  const u = me();
  const approver = can('editSchedule');
  let list = DB.swaps.slice();
  if (!approver) list = list.filter(s => s.fromUserId === u.id || s.toUserId === u.id);
  list.sort((a, c) => (c.createdAt || '').localeCompare(a.createdAt || ''));
  const rows = list.map(s => {
    const sh = DB.shifts.find(x => x.id === s.shiftId);
    const mine = s.toUserId === u.id && s.status === 'pending';
    return '<tr><td>' + (sh ? fmtDate(sh.date) + ' · ' + esc(sh.start) + '–' + esc(sh.end) : '—') + '</td>' +
      '<td>' + esc(fullName(userById(s.fromUserId))) + ' → ' + esc(fullName(userById(s.toUserId))) + '</td>' +
      '<td><span class="pill ' + (s.status === 'done' ? 'pub' : s.status === 'rejected' ? 'bad' : 'pending') + '">' + esc(s.status) + '</span></td>' +
      '<td class="no-print"><div class="row">' +
      (mine ? '<button class="btn btn-sm btn-primary" data-act="swap-accept" data-id="' + s.id + '">Accept</button>' +
        '<button class="btn btn-sm" data-act="swap-decline" data-id="' + s.id + '">Decline</button>' : '') +
      (approver && s.status === 'peer_accepted' ? '<button class="btn btn-sm btn-primary" data-act="swap-approve" data-id="' + s.id + '">Approve</button>' : '') +
      '</div></td></tr>';
  }).join('');
  return '<div class="spread"><div><h1>Shift Swaps</h1><p class="muted">Employee accepts, then a manager approves.</p></div>' +
    '<button class="btn btn-primary" data-act="new-swap">Request a swap</button></div>' +
    '<div class="tablewrap"><table><thead><tr><th scope="col">Shift</th><th scope="col">From → To</th><th scope="col">Status</th>' +
    '<th scope="col" class="no-print"></th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="4" class="empty">No swap requests.</td></tr>') + '</tbody></table></div>';
}
function swapModal(shiftId) {
  const u = me();
  const mine = DB.shifts.filter(s => s.userId === u.id && s.date >= todayISO());
  const opts = mine.map(s => '<option value="' + s.id + '"' + (s.id === shiftId ? ' selected' : '') + '>' +
    esc(fmtDate(s.date) + ' ' + s.start + '–' + s.end) + '</option>').join('');
  const peers = bizUsers(true).filter(x => x.id !== u.id).map(x => '<option value="' + x.id + '">' + esc(fullName(x)) + '</option>').join('');
  openModal('Request a swap',
    '<form data-form="save-swap"><div class="field"><label for="sw-shift">Your shift</label><select id="sw-shift" name="shiftId">' + opts + '</select></div>' +
    '<div class="field"><label for="sw-to">Swap with</label><select id="sw-to" name="toUserId">' + peers + '</select></div>' +
    '<div class="field"><label for="sw-note">Note</label><textarea id="sw-note" name="note"></textarea></div>' +
    '<button class="btn btn-primary" type="submit">Send request</button></form>');
}

/* ===================== announcements ===================== */
function announcementList(limit) {
  const list = DB.announcements.slice().sort((a, c) => c.at.localeCompare(a.at));
  const shown = limit ? list.slice(0, 3) : list;
  if (!shown.length) return '<p class="muted">Nothing posted yet.</p>';
  return '<ul class="list">' + shown.map(a => '<li><div><strong>' + esc(userById(a.userId) ? fullName(userById(a.userId)) : 'System') +
    '</strong><div class="muted" style="font-size:.78rem">' + timeAgo(a.at) + '</div><p style="margin:.3rem 0 0">' + esc(a.text) + '</p></div>' +
    (can('sendAnnouncements') ? '<button class="btn btn-sm" data-act="del-announcement" data-id="' + a.id + '">Delete</button>' : '') + '</li>').join('') + '</ul>';
}
function viewAnnouncements() {
  return '<h1>Announcements</h1>' +
    (can('sendAnnouncements') ? '<form data-form="save-announcement" class="card" style="margin-bottom:1rem">' +
      '<div class="field"><label for="an-text">New announcement</label><textarea id="an-text" name="text" required placeholder="Closers: new closing checklist starts Monday."></textarea></div>' +
      '<button class="btn btn-primary">Post to everyone</button></form>' : '') +
    announcementList(false);
}

/* ===================== messages ===================== */
let threadWith = null;
function viewMessages() {
  const u = me();
  const peers = bizUsers(true).filter(x => x.id !== u.id);
  if (!threadWith || !userById(threadWith)) threadWith = peers[0] ? peers[0].id : null;
  const thread = DB.messages.filter(m => (m.fromUserId === u.id && m.toUserId === threadWith) ||
    (m.fromUserId === threadWith && m.toUserId === u.id)).sort((a, b) => a.at.localeCompare(b.at));
  thread.filter(m => m.toUserId === u.id && !m.read).forEach(m => { m.read = true; });
  const listRows = peers.map(p => {
    const unread = DB.messages.filter(m => m.fromUserId === p.id && m.toUserId === u.id && !m.read).length;
    return '<button class="navlink' + (p.id === threadWith ? ' active' : '') + '" data-act="thread" data-id="' + p.id + '" style="width:100%;text-align:left">' +
      esc(fullName(p)) + (unread ? '<span class="badge">' + unread + '</span>' : '') + '</button>';
  }).join('');
  const bubbles = thread.map(m => '<div class="msg' + (m.fromUserId === u.id ? ' mine' : '') + '">' + esc(m.text) +
    '<div class="muted" style="font-size:.7rem">' + timeAgo(m.at) + '</div></div>').join('');
  return '<h1>Messages</h1><div class="grid2" style="grid-template-columns:minmax(160px,240px) 1fr">' +
    '<div class="card tight">' + (listRows || '<p class="muted">No teammates yet.</p>') + '</div>' +
    '<div class="card"><div class="thread" id="thread">' + (bubbles || '<p class="muted">No messages yet.</p>') + '</div>' +
    (threadWith ? '<form data-form="send-message" class="row" style="margin-top:.75rem"><input name="text" placeholder="Write a message" required aria-label="Message">' +
      '<button class="btn btn-primary">Send</button></form>' : '') + '</div></div>';
}

/* ===================== structure ===================== */
function viewStructure() {
  const b = myBiz();
  const block = (title, key, name) => {
    const items = b[key] || [];
    return '<div class="card"><h2 style="font-size:1rem">' + title + '</h2>' +
      (items.length ? '<ul class="list" style="margin-bottom:.75rem">' + items.map(i =>
        '<li><span>' + esc(i.name) + '</span><button class="btn btn-sm" data-act="del-struct" data-key="' + key + '" data-id="' + i.id + '">Delete</button></li>').join('') + '</ul>'
        : '<p class="muted">None yet.</p>') +
      '<form data-form="add-struct" class="row"><input type="hidden" name="key" value="' + key + '">' +
      '<input name="name" placeholder="New ' + name + '" required aria-label="New ' + name + '" style="flex:1">' +
      '<button class="btn btn-sm">Add</button></form></div>';
  };
  return '<h1>Departments & Roles</h1><p class="muted">Used for filtering the schedule and grouping reports.</p>' +
    '<div class="grid2">' + block('Departments', 'departments', 'department') +
    block('Positions', 'positions', 'position') + block('Locations', 'locations', 'location') + '</div>';
}

/* ===================== settings ===================== */
function viewSettings() {
  const b = myBiz(), s = b.settings;
  const weekOpts = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    .map((d, i) => '<option value="' + i + '"' + (Number(s.weekStart) === i ? ' selected' : '') + '>' + d + '</option>').join('');
  return '<h1>Settings</h1>' +
    '<form data-form="save-settings"><div class="card" style="margin-bottom:1rem"><h2 style="font-size:1rem">Business</h2>' +
    '<div class="field"><label for="se-name">Business name</label><input id="se-name" name="name" value="' + esc(b.name) + '" required></div>' +
    '<div class="field"><label for="se-email">Business email</label><input id="se-email" type="email" name="email" value="' + esc(b.email || '') + '"></div>' +
    '<div class="field"><label for="se-logo">Logo URL or upload</label><input id="se-logo" name="logo" value="' + esc(b.logo || '') + '" placeholder="https://…">' +
    '<input type="file" accept="image/*" data-act="upload-logo" aria-label="Upload logo" style="margin-top:.4rem"></div></div>' +
    '<div class="card" style="margin-bottom:1rem"><h2 style="font-size:1rem">Scheduling & pay rules</h2>' +
    '<div class="grid2"><div class="field"><label for="se-week">Week starts on</label><select id="se-week" name="weekStart">' + weekOpts + '</select></div>' +
    '<div class="field"><label for="se-warn">Overtime warning at (h/week)</label><input id="se-warn" type="number" min="1" name="otWarn" value="' + esc(s.otWarn) + '"></div></div>' +
    '<div class="grid2"><div class="field"><label for="se-otd">Daily overtime after (h)</label><input id="se-otd" type="number" min="1" name="otDaily" value="' + esc(s.otDaily) + '"></div>' +
    '<div class="field"><label for="se-dt">Double time after (h/day)</label><input id="se-dt" type="number" min="1" name="dtAfter" value="' + esc(s.dtAfter) + '"></div></div>' +
    '<div class="field"><label for="se-cur">Currency</label><input id="se-cur" name="currency" maxlength="3" value="' + esc(s.currency) + '"></div>' +
    '<button class="btn btn-primary">Save settings</button></div></form>' +
    '<div class="card" style="margin-bottom:1rem"><h2 style="font-size:1rem">Backup</h2>' +
    '<p class="muted" style="font-size:.88rem">Data lives in this browser only. Export a JSON backup before clearing site data or switching devices.</p>' +
    '<div class="row"><button class="btn" data-act="export-json">Download backup</button>' +
    '<label class="btn" style="margin:0">Restore backup<input type="file" accept="application/json" data-act="import-json" class="sr"></label></div></div>' +
    '<div class="card"><h2 style="font-size:1rem">Danger zone</h2>' +
    '<p class="muted" style="font-size:.88rem">Deletes every employee, shift, and time entry in this business. Keeps your login.</p>' +
    '<button class="btn btn-danger" data-act="reset-business">Erase all business data</button></div>';
}

/* ===================== billing ===================== */
function viewBilling() {
  return '<h1>Billing</h1><div class="banner warn">No payment provider is connected yet. Nothing is charged.</div>' +
    '<div class="grid2"><div class="card"><h2 style="font-size:1rem">Free</h2><p class="muted">Current plan</p>' +
    '<p>Unlimited employees, scheduling, time clock, timesheets, CSV export.</p></div>' +
    '<div class="card"><h2 style="font-size:1rem">Paid (planned)</h2><p class="muted">Not live</p>' +
    '<p>Multi-device sync, email and SMS reminders, payroll file exports.</p></div></div>';
}

/* ===================== audit ===================== */
function viewAudit() {
  const list = DB.audit.slice().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 300);
  const rows = list.map(a => '<tr><td>' + timeAgo(a.at) + '</td><td>' + esc(fullName(userById(a.userId))) + '</td><td>' +
    esc(a.action) + '</td><td>' + esc(a.detail) + '</td></tr>').join('');
  return '<div class="spread"><div><h1>Activity Log</h1><p class="muted">Last 300 actions</p></div>' +
    '<button class="btn btn-sm" data-act="export-audit">Export CSV</button></div>' +
    '<div class="tablewrap"><table><thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">Action</th>' +
    '<th scope="col">Detail</th></tr></thead><tbody>' + (rows || '<tr><td colspan="4" class="empty">No activity yet.</td></tr>') + '</tbody></table></div>';
}

/* ===================== notifications ===================== */
function viewNotifications() {
  const u = me();
  const list = DB.notifications.filter(n => n.userId === u.id).sort((a, b) => b.at.localeCompare(a.at));
  const rows = list.map(n => '<li><div><p style="margin:0">' + esc(n.text) + '</p>' +
    '<div class="muted" style="font-size:.75rem">' + timeAgo(n.at) + '</div></div>' +
    (n.read ? '' : '<button class="btn btn-sm" data-act="read-note" data-id="' + n.id + '">Mark read</button>') + '</li>').join('');
  return '<div class="spread"><div><h1>Notifications</h1><p class="muted">' + unreadCount() + ' unread</p></div>' +
    '<button class="btn btn-sm" data-act="read-all">Mark all read</button></div>' +
    (rows ? '<ul class="list">' + rows + '</ul>' : '<p class="muted">Nothing here.</p>');
}

/* ===================== account ===================== */
function viewAccount() {
  const u = me();
  return '<h1>My Account</h1>' +
    '<form data-form="save-profile"><div class="card" style="margin-bottom:1rem"><h2 style="font-size:1rem">Profile</h2>' +
    '<div class="grid2"><div class="field"><label for="ac-fn">First name</label><input id="ac-fn" name="firstName" value="' + esc(u.firstName) + '" required></div>' +
    '<div class="field"><label for="ac-ln">Last name</label><input id="ac-ln" name="lastName" value="' + esc(u.lastName) + '" required></div></div>' +
    '<div class="field"><label for="ac-em">Email</label><input id="ac-em" type="email" name="email" value="' + esc(u.email) + '" required></div>' +
    '<div class="field"><label for="ac-av">Photo URL or upload</label><input id="ac-av" name="avatar" value="' + esc(u.avatar || '') + '">' +
    '<input type="file" accept="image/*" data-act="upload-avatar" aria-label="Upload photo" style="margin-top:.4rem"></div>' +
    '<button class="btn btn-primary">Save profile</button></div></form>' +
    '<form data-form="change-pw"><div class="card" style="margin-bottom:1rem"><h2 style="font-size:1rem">Password</h2>' +
    '<div class="field"><label for="ac-old">Current password</label><input id="ac-old" type="password" name="oldPw" required autocomplete="current-password"></div>' +
    '<div class="field"><label for="ac-new">New password</label><input id="ac-new" type="password" name="newPw" minlength="8" required autocomplete="new-password"></div>' +
    '<button class="btn btn-primary">Change password</button></div></form>' +
    '<div class="card" style="margin-bottom:1rem"><h2 style="font-size:1rem">Recovery code</h2>' +
    '<p class="muted" style="font-size:.88rem">' + (u.recoveryHash ? 'A code is set. Regenerating invalidates the old one.' : 'No recovery code set yet.') + '</p>' +
    '<button class="btn" data-act="regen-recovery">Generate new code</button></div>' +
    '<div class="card"><h2 style="font-size:1rem">Appearance</h2>' +
    '<button class="btn" data-act="theme">Switch to ' + (currentTheme() === 'dark' ? 'light' : 'dark') + ' theme</button></div>';
}

/* ===================== route table ===================== */
route(/^#\/dashboard$/, ['owner', 'manager', 'employee'], viewDashboard);
route(/^#\/schedule$/, ['owner', 'manager'], viewSchedule);
route(/^#\/my-schedule$/, ['owner', 'manager', 'employee'], viewMySchedule);
route(/^#\/clock$/, ['owner', 'manager', 'employee'], viewClock);
route(/^#\/timesheets$/, ['owner', 'manager', 'employee'], viewTimesheets);
route(/^#\/payroll$/, ['owner', 'manager'], viewPayroll);
route(/^#\/reports$/, ['owner', 'manager'], viewReports);
route(/^#\/employees$/, ['owner', 'manager'], viewEmployees);
route(/^#\/availability$/, ['owner', 'manager', 'employee'], viewAvailability);
route(/^#\/timeoff$/, ['owner', 'manager', 'employee'], viewTimeOff);
route(/^#\/swaps$/, ['owner', 'manager', 'employee'], viewSwaps);
route(/^#\/announcements$/, ['owner', 'manager', 'employee'], viewAnnouncements);
route(/^#\/messages$/, ['owner', 'manager', 'employee'], viewMessages);
route(/^#\/structure$/, ['owner', 'manager'], viewStructure);
route(/^#\/settings$/, ['owner', 'manager'], viewSettings);
route(/^#\/billing$/, ['owner', 'manager'], viewBilling);
route(/^#\/audit$/, ['owner', 'manager'], viewAudit);
route(/^#\/notifications$/, ['owner', 'manager', 'employee'], viewNotifications);
route(/^#\/account$/, ['owner', 'manager', 'employee'], viewAccount);

/* ===================== seed ===================== */
async function seedDemo() {
  const salt = newSalt();
  const hash = await hashPw('demo1234', salt);
  const bizId = uid('b');
  const mk = (name, arr) => arr.map(n => ({ id: uid('x'), name: n }));
  const departments = mk('d', ['Front of House', 'Kitchen']);
  const positions = mk('p', ['Server', 'Cook', 'Host']);
  const locations = mk('l', ['Main Street']);
  DB = blankDB();
  DB.businesses.push({ id: bizId, name: 'Harbor Street Diner', email: 'owner@demo.test',
    departments, positions, locations, settings: blankSettings() });
  const owner = { id: uid('u'), businessId: bizId, firstName: 'Dana', lastName: 'Reed', email: 'owner@demo.test',
    empNo: '001', role: 'owner', perms: {}, payRate: 30, active: true, availability: [],
    departmentId: departments[0].id, positionId: positions[0].id, locationId: locations[0].id,
    pwSalt: salt, pwHash: hash, recoveryHash: null, createdAt: new Date().toISOString() };
  DB.users.push(owner);
  const staff = [
    { firstName: 'Miles', lastName: 'Okafor', empNo: '002', role: 'manager', payRate: 24, perms: { editSchedule: true, approveTimeOff: true, approveTimesheets: true } },
    { firstName: 'Priya', lastName: 'Raman', empNo: '003', role: 'employee', payRate: 18 },
    { firstName: 'Tobias', lastName: 'Vega', empNo: '004', role: 'employee', payRate: 17.5 }
  ];
  for (const s of staff) {
    const salt2 = newSalt();
    DB.users.push(Object.assign({ id: uid('u'), businessId: bizId, email: s.firstName.toLowerCase() + '@demo.test',
      active: true, availability: [], departmentId: departments[0].id, positionId: positions[0].id,
      locationId: locations[0].id, pwSalt: salt2, pwHash: await hashPw('demo1234', salt2),
      recoveryHash: null, createdAt: new Date().toISOString() }, s));
  }
  const t = todayISO();
  for (let i = 0; i < 7; i++) {
    const d = addDays(startOfWeek(t, 1), i);
    DB.shifts.push({ id: uid('s'), businessId: bizId, userId: DB.users[1 + (i % 3)].id, date: d,
      start: i % 2 ? '16:00' : '09:00', end: i % 2 ? '22:00' : '15:00', positionId: positions[0].id,
      departmentId: departments[0].id, locationId: locations[0].id, note: '', status: 'published', ack: false, createdAt: new Date().toISOString() });
  }
  DB.announcements.push({ id: uid('an'), businessId: bizId, userId: owner.id,
    text: 'Welcome to Staff-U-Lator. Publish a week from the Schedule page to notify the team.', at: new Date().toISOString() });
  SESSION = owner.id;
  writeSession(owner.id);
  save();
  go('#/dashboard');
  render();
  toast('Demo business loaded. Log in as owner@demo.test / demo1234.');
}

/* ===================== auth actions ===================== */
async function doLogin(email, pw) {
  const e = String(email).trim().toLowerCase();
  const u = DB.users.find(x => x.email.toLowerCase() === e);
  if (!u) { toast('No account with that email.', 'bad'); return; }
  if (!u.active) { toast('That account is deactivated.', 'bad'); return; }
  const h = await hashPw(pw, u.pwSalt);
  if (h !== u.pwHash) { toast('Wrong password.', 'bad'); return; }
  writeSession(u.id);
  audit('Signed in', '');
  save();
  go('#/dashboard');
  render();
}
async function doSignup(fd) {
  const email = String(fd.email).trim().toLowerCase();
  if (DB.users.some(u => u.email.toLowerCase() === email)) { toast('That email is already used.', 'bad'); return; }
  const salt = newSalt();
  const recovery = newRecovery();
  const bizId = uid('b');
  const mk = (arr) => arr.map(n => ({ id: uid('x'), name: n }));
  DB.businesses.push({ id: bizId, name: fd.bizName, email,
    departments: mk(['General']), positions: mk(['Staff']), locations: mk(['Main']),
    settings: blankSettings() });
  const b = DB.businesses[DB.businesses.length - 1];
  const owner = { id: uid('u'), businessId: bizId, firstName: fd.firstName, lastName: fd.lastName,
    email, empNo: '001', role: 'owner', perms: {}, payRate: 0, active: true, availability: [],
    departmentId: b.departments[0].id, positionId: b.positions[0].id, locationId: b.locations[0].id,
    pwSalt: salt, pwHash: await hashPw(fd.password, salt),
    recoveryHash: await hashPw(recovery, salt), createdAt: new Date().toISOString() };
  DB.users.push(owner);
  SESSION = owner.id;
  writeSession(owner.id);
  save();
  go('#/dashboard');
  render();
  openModal('Save your recovery code',
    '<p>Write this down. It is the only way back in if you forget your password.</p>' +
    '<p class="bigclock" style="font-size:1.5rem">' + esc(recovery) + '</p>' +
    '<p class="muted" style="font-size:.85rem">It will not be shown again.</p>' +
    '<button class="btn btn-primary" data-act="close-modal">I saved it</button>');
}
async function doRecover(fd) {
  const e = String(fd.email).trim().toLowerCase();
  const u = DB.users.find(x => x.email.toLowerCase() === e);
  if (!u || !u.recoveryHash) { toast('No recovery code on file for that email.', 'bad'); return; }
  const h = await hashPw(String(fd.code).trim().toUpperCase(), u.pwSalt);
  if (h !== u.recoveryHash) { toast('That code does not match.', 'bad'); return; }
  u.pwSalt = newSalt();
  u.pwHash = await hashPw(fd.password, u.pwSalt);
  u.recoveryHash = null;
  save();
  closeModal();
  toast('Password reset. Log in with the new one.');
  go('#/login');
  render();
}

/* ===================== form handling ===================== */
const FORMS = {
  login: fd => doLogin(fd.email, fd.password),
  signup: fd => doSignup(fd),
  recover: fd => doRecover(fd),

  'save-shift': fd => {
    const b = myBiz();
    const id = fd.id || '';
    const repeat = Number(fd.repeat) || 1;
    const base = { userId: fd.userId || '', date: fd.date, start: fd.start, end: fd.end,
      positionId: fd.positionId || '', departmentId: fd.departmentId || '',
      locationId: fd.locationId || (b.locations[0] && b.locations[0].id) || '', note: fd.note || '' };
    if (id) {
      const s = DB.shifts.find(x => x.id === id);
      Object.assign(s, base);
      audit('Edited shift', base.date + ' ' + base.start);
    } else {
      for (let i = 0; i < repeat; i++) {
        DB.shifts.push(Object.assign({}, base, { id: uid('s'), businessId: b.id,
          date: addDays(base.date, i * 7), status: 'draft', ack: false, createdAt: new Date().toISOString() }));
      }
      audit('Added shift', base.date + ' ' + base.start);
    }
    save(); closeModal(); render(); toast('Shift saved.');
  },

  'save-employee': async fd => {
    const b = myBiz();
    const perms = {};
    ALL_PERMS.forEach(p => { if (fd['perm_' + p]) perms[p] = true; });
    const email = String(fd.email).trim().toLowerCase();
    if (DB.users.some(u => u.email.toLowerCase() === email && u.id !== fd.id)) { toast('Email already used.', 'bad'); return; }
    if (fd.id) {
      const u = userById(fd.id);
      Object.assign(u, { firstName: fd.firstName, lastName: fd.lastName, email, empNo: fd.empNo,
        payRate: Number(fd.payRate) || 0, departmentId: fd.departmentId, positionId: fd.positionId,
        locationId: fd.locationId, role: fd.role, perms });
      audit('Edited employee', fullName(u));
    } else {
      const salt = newSalt();
      const recovery = newRecovery();
      DB.users.push({ id: uid('u'), businessId: b.id, firstName: fd.firstName, lastName: fd.lastName,
        email, empNo: fd.empNo, role: fd.role, perms, payRate: Number(fd.payRate) || 0,
        departmentId: fd.departmentId, positionId: fd.positionId, locationId: fd.locationId,
        active: true, availability: [], pwSalt: salt, pwHash: await hashPw(fd.password, salt),
        recoveryHash: await hashPw(recovery, salt), createdAt: new Date().toISOString() });
      audit('Added employee', fd.firstName + ' ' + fd.lastName);
      save(); closeModal(); render();
      openModal('Employee created',
        '<p>Give these to ' + esc(fd.firstName) + ':</p>' +
        '<p><strong>Email:</strong> ' + esc(email) + '<br><strong>Temp password:</strong> ' + esc(fd.password) +
        '<br><strong>Recovery code:</strong> ' + esc(recovery) + '</p>' +
        '<button class="btn btn-primary" data-act="close-modal">Done</button>');
      return;
    }
    save(); closeModal(); render(); toast('Employee saved.');
  },

  'save-availability': fd => {
    const u = userById(fd.userId);
    u.availability = DAYS.map((n, i) => ({ day: i, off: !!fd['off_' + i], from: fd['from_' + i] || '09:00', to: fd['to_' + i] || '17:00' }));
    audit('Updated availability', fullName(u));
    save(); render(); toast('Availability saved.');
  },

  'save-timeoff': fd => {
    const u = me();
    if (fd.endDate < fd.startDate) { toast('End date is before start date.', 'bad'); return; }
    DB.timeOff.push({ id: uid('t'), businessId: u.businessId, userId: u.id, type: fd.type,
      startDate: fd.startDate, endDate: fd.endDate, note: fd.note || '', status: 'pending', createdAt: new Date().toISOString() });
    notifyManagers('timeoff', fullName(u) + ' requested ' + fd.type + ' from ' + fd.startDate);
    audit('Requested time off', fd.startDate);
    save(); closeModal(); render(); toast('Request sent.');
  },

  'save-swap': fd => {
    const u = me();
    const shift = DB.shifts.find(s => s.id === fd.shiftId);
    if (!shift) { toast('Pick a shift.', 'bad'); return; }
    DB.swaps.push({ id: uid('sw'), businessId: u.businessId, shiftId: fd.shiftId, fromUserId: u.id,
      toUserId: fd.toUserId, note: fd.note || '', status: 'pending', createdAt: new Date().toISOString() });
    notify(fd.toUserId, 'swap', fullName(u) + ' wants you to take a shift on ' + shift.date);
    audit('Requested swap', shift.date);
    save(); closeModal(); render(); toast('Swap request sent.');
  },

  'save-announcement': fd => {
    const u = me();
    DB.announcements.push({ id: uid('an'), businessId: u.businessId, userId: u.id, text: fd.text, at: new Date().toISOString() });
    bizUsers(true).filter(x => x.id !== u.id).forEach(x => notify(x.id, 'announcement', 'New announcement from ' + fullName(u)));
    audit('Posted announcement', fd.text.slice(0, 40));
    save(); render(); toast('Posted.');
  },

  'send-message': fd => {
    const u = me();
    if (!threadWith) return;
    DB.messages.push({ id: uid('m'), businessId: u.businessId, fromUserId: u.id, toUserId: threadWith,
      text: fd.text, at: new Date().toISOString(), read: false });
    notify(threadWith, 'message', 'Message from ' + fullName(u));
    save(); render();
    const th = $('#thread');
    if (th) th.scrollTop = th.scrollHeight;
  },

  'save-entry': fd => {
    const u = me();
    const userId = fd.userId || u.id;
    if (fd.id) {
      const e = DB.timeEntries.find(x => x.id === fd.id);
      Object.assign(e, { userId, date: fd.date, in: fd.in, out: fd.out || '', approved: false });
      audit('Edited time entry', fd.date);
    } else {
      DB.timeEntries.push({ id: uid('e'), businessId: u.businessId, userId, date: fd.date,
        in: fd.in, out: fd.out || '', breaks: [], approved: false, createdAt: new Date().toISOString() });
      audit('Added time entry', fd.date);
    }
    save(); closeModal(); render(); toast('Entry saved.');
  },

  'save-settings': fd => {
    const b = myBiz();
    b.name = fd.name;
    b.email = fd.email;
    b.logo = fd.logo;
    b.settings.weekStart = Number(fd.weekStart);
    b.settings.otWarn = Number(fd.otWarn) || 38;
    b.settings.otDaily = Number(fd.otDaily) || 8;
    b.settings.dtAfter = Math.max(Number(fd.dtAfter) || 12, b.settings.otDaily);
    b.settings.currency = (fd.currency || 'USD').toUpperCase().slice(0, 3);
    audit('Updated settings', '');
    save(); render(); toast('Settings saved.');
  },

  'add-struct': fd => {
    const b = myBiz();
    const key = fd.key;
    if (!['departments', 'positions', 'locations'].includes(key)) return;
    b[key].push({ id: uid('x'), name: fd.name.trim() });
    audit('Added ' + key.slice(0, -1), fd.name);
    save(); render();
  },

  'save-profile': fd => {
    const u = me();
    const email = String(fd.email).trim().toLowerCase();
    if (DB.users.some(x => x.email.toLowerCase() === email && x.id !== u.id)) { toast('Email already used.', 'bad'); return; }
    Object.assign(u, { firstName: fd.firstName, lastName: fd.lastName, email, avatar: fd.avatar });
    audit('Updated profile', '');
    save(); render(); toast('Profile saved.');
  },

  'change-pw': async fd => {
    const u = me();
    if (await hashPw(fd.oldPw, u.pwSalt) !== u.pwHash) { toast('Current password is wrong.', 'bad'); return; }
    u.pwSalt = newSalt();
    u.pwHash = await hashPw(fd.newPw, u.pwSalt);
    audit('Changed password', '');
    save(); render(); toast('Password changed.');
  }
};

/* ===================== actions ===================== */
const ACTIONS = {
  'close-modal': () => closeModal(),
  'confirm-yes': () => { const f = pendingConfirm; pendingConfirm = null; closeModal(); if (f) f(); },
  'goto': el => go(el.dataset.href),
  'theme': () => toggleTheme(),
  'logout': () => { audit('Signed out', ''); save(); logout(); },
  'toggle-nav': el => {
    const sb = $('#sidebar');
    if (!sb) return;
    sb.classList.toggle('open');
    el.setAttribute('aria-expanded', sb.classList.contains('open') ? 'true' : 'false');
  },
  'forgot': () => viewRecovery(),
  'seed': () => seedDemo(),

  'week-prev': () => { schedWeek = addDays(schedWeek, -7); render(); },
  'week-this': () => { schedWeek = startOfWeek(todayISO(), settings().weekStart || 0); render(); },
  'week-next': () => { schedWeek = addDays(schedWeek, 7); render(); },
  'new-shift': el => shiftModal(null),
  'edit-shift': el => { const s = DB.shifts.find(x => x.id === el.dataset.id); if (s) shiftModal(s); },
  'del-shift': el => {
    confirmBox('Delete this shift?', () => {
      DB.shifts = DB.shifts.filter(s => s.id !== el.dataset.id);
      audit('Deleted shift', el.dataset.id);
      save(); render(); toast('Shift deleted.');
    }, 'Delete');
  },
  'publish-week': el => {
    const start = el.dataset.start, end = addDays(start, 6);
    let n = 0;
    DB.shifts.filter(s => s.date >= start && s.date <= end).forEach(s => {
      if (s.status !== 'published') { s.status = 'published'; s.ack = false; n++; }
    });
    bizUsers(true).forEach(u => notify(u.id, 'schedule', 'Schedule published for week of ' + start));
    audit('Published week', start);
    save(); render(); toast(n + ' shift(s) published.');
  },
  'copy-week': () => {
    const prev = addDays(schedWeek, -7);
    const src = DB.shifts.filter(s => s.date >= prev && s.date <= addDays(prev, 6));
    if (!src.length) { toast('Nothing to copy from last week.', 'warn'); return; }
    confirmBox('Copy ' + src.length + ' shift(s) from last week into this week?', () => {
      src.forEach(s => DB.shifts.push(Object.assign({}, s, { id: uid('s'),
        date: addDays(s.date, 7), status: 'draft', ack: false, createdAt: new Date().toISOString() })));
      audit('Copied week', schedWeek);
      save(); render(); toast('Week copied as drafts.');
    }, 'Copy');
  },
  'save-template': () => {
    const name = prompt('Template name', 'Standard week');
    if (!name) return;
    const start = schedWeek, end = addDays(start, 6);
    const shifts = DB.shifts.filter(s => s.date >= start && s.date <= end).map(s => ({
      day: dow(s.date), start: s.start, end: s.end, positionId: s.positionId,
      departmentId: s.departmentId, locationId: s.locationId, userId: s.userId, note: s.note
    }));
    if (!shifts.length) { toast('This week is empty.', 'warn'); return; }
    DB.templates.push({ id: uid('tpl'), businessId: me().businessId, name, shifts });
    save(); render(); toast('Template saved.');
  },
  'apply-template': () => {
    openModal('Apply template', DB.templates.map(t => '<button class="btn" style="width:100%;margin-bottom:.5rem" data-act="use-template" data-id="' + t.id + '">' +
      esc(t.name) + ' · ' + t.shifts.length + ' shifts</button>').join(''));
  },
  'use-template': el => {
    const tpl = DB.templates.find(t => t.id === el.dataset.id);
    if (!tpl) return;
    closeModal();
    confirmBox('Apply "' + tpl.name + '" to the week of ' + schedWeek + '?', () => {
      tpl.shifts.forEach(s => {
        const offset = (s.day - (settings().weekStart || 0) + 7) % 7;
        DB.shifts.push({ id: uid('s'), businessId: me().businessId, userId: s.userId, date: addDays(schedWeek, offset),
          start: s.start, end: s.end, positionId: s.positionId, departmentId: s.departmentId,
          locationId: s.locationId, note: s.note, status: 'draft', ack: false, createdAt: new Date().toISOString() });
      });
      audit('Applied template', tpl.name);
      save(); render(); toast('Template applied as drafts.');
    }, 'Apply');
  },
  'print-schedule': () => printArea('.schedwrap'),

  'ack-shift': el => { const s = DB.shifts.find(x => x.id === el.dataset.id); if (s) { s.ack = true; save(); render(); } },
  'claim-shift': el => {
    const s = DB.shifts.find(x => x.id === el.dataset.id);
    if (!s) return;
    s.userId = me().id; s.ack = true;
    notifyManagers('claim', fullName(me()) + ' claimed a shift on ' + s.date);
    audit('Claimed shift', s.date);
    save(); render(); toast('Shift claimed.');
  },
  'request-swap': el => swapModal(el.dataset.id),
  'new-swap': () => swapModal(null),
  'swap-accept': el => {
    const s = DB.swaps.find(x => x.id === el.dataset.id);
    s.status = 'peer_accepted';
    notify(s.fromUserId, 'swap', fullName(me()) + ' accepted your swap. Waiting on a manager.');
    notifyManagers('swap', 'Swap needs approval: ' + fullName(userById(s.fromUserId)) + ' → ' + fullName(userById(s.toUserId)));
    save(); render(); toast('Accepted. Waiting for manager approval.');
  },
  'swap-decline': el => {
    const s = DB.swaps.find(x => x.id === el.dataset.id);
    s.status = 'rejected';
    notify(s.fromUserId, 'swap', fullName(me()) + ' declined your swap.');
    save(); render(); toast('Declined.');
  },
  'swap-approve': el => {
    const s = DB.swaps.find(x => x.id === el.dataset.id);
    const shift = DB.shifts.find(x => x.id === s.shiftId);
    if (shift) { shift.userId = s.toUserId; shift.ack = false; }
    s.status = 'done';
    notify(s.fromUserId, 'swap', 'Your swap was approved.');
    notify(s.toUserId, 'swap', 'You now own a shift on ' + (shift ? shift.date : ''));
    audit('Approved swap', shift ? shift.date : '');
    save(); render(); toast('Swap approved.');
  },

  'clock-in': () => {
    const u = me(), t = todayISO();
    if (DB.timeEntries.some(e => e.userId === u.id && e.date === t && !e.out)) { toast('Already clocked in.', 'warn'); return; }
    DB.timeEntries.push({ id: uid('e'), businessId: u.businessId, userId: u.id, date: t,
      in: nowHHMM(), out: '', breaks: [], approved: false, createdAt: new Date().toISOString() });
    audit('Clocked in', nowHHMM());
    save(); render(); toast('Clocked in at ' + nowHHMM() + '.');
  },
  'clock-out': () => {
    const u = me(), t = todayISO();
    const e = DB.timeEntries.find(x => x.userId === u.id && x.date === t && !x.out);
    if (!e) return;
    (e.breaks || []).forEach(b => { if (b.in && !b.out) b.out = nowHHMM(); });
    e.out = nowHHMM();
    audit('Clocked out', nowHHMM());
    save(); render(); toast('Clocked out. ' + num(entryHours(e)) + 'h recorded.');
  },
  'break-start': () => {
    const u = me(), t = todayISO();
    const e = DB.timeEntries.find(x => x.userId === u.id && x.date === t && !x.out);
    if (!e) return;
    e.breaks = e.breaks || [];
    e.breaks.push({ in: nowHHMM(), out: '' });
    save(); render(); toast('Break started.');
  },
  'break-end': () => {
    const u = me(), t = todayISO();
    const e = DB.timeEntries.find(x => x.userId === u.id && x.date === t && !x.out);
    if (!e) return;
    const b = (e.breaks || []).find(x => x.in && !x.out);
    if (b) b.out = nowHHMM();
    save(); render(); toast('Break ended.');
  },

  'ts-prev': () => { tsWeek = addDays(tsWeek, -7); render(); },
  'ts-this': () => { tsWeek = startOfWeek(todayISO(), settings().weekStart || 0); render(); },
  'ts-next': () => { tsWeek = addDays(tsWeek, 7); render(); },
  'add-entry': () => entryModal(null),
  'edit-entry': el => { const e = DB.timeEntries.find(x => x.id === el.dataset.id); if (e) entryModal(e); },
  'del-entry': el => {
    confirmBox('Delete this entry?', () => {
      DB.timeEntries = DB.timeEntries.filter(e => e.id !== el.dataset.id);
      save(); render(); toast('Entry deleted.');
    }, 'Delete');
  },
  'approve-entry': el => {
    const e = DB.timeEntries.find(x => x.id === el.dataset.id);
    e.approved = true;
    notify(e.userId, 'timesheet', 'Your hours for ' + e.date + ' were approved.');
    audit('Approved entry', e.date);
    save(); render(); toast('Approved.');
  },
  'unapprove-entry': el => {
    const e = DB.timeEntries.find(x => x.id === el.dataset.id);
    e.approved = false;
    save(); render();
  },
  'approve-week': () => {
    const end = addDays(tsWeek, 6);
    let n = 0;
    DB.timeEntries.filter(e => e.date >= tsWeek && e.date <= end && e.out && !e.approved).forEach(e => { e.approved = true; n++; });
    audit('Approved week', tsWeek);
    save(); render(); toast(n + ' entry(ies) approved.');
  },
  'export-timesheet': () => {
    const end = addDays(tsWeek, 6);
    const rows = [['Date', 'Employee', 'In', 'Out', 'Hours', 'Approved']];
    DB.timeEntries.filter(e => e.date >= tsWeek && e.date <= end)
      .forEach(e => rows.push([e.date, fullName(userById(e.userId)), e.in, e.out, num(entryHours(e)), e.approved ? 'yes' : 'no']));
    download('timesheet-' + tsWeek + '.csv', toCSV(rows));
  },
  'print-timesheet': () => printArea('#ts-print'),

  'pay-prev': () => { payWeek = addDays(payWeek, -7); render(); },
  'pay-this': () => { payWeek = startOfWeek(todayISO(), settings().weekStart || 0); render(); },
  'pay-next': () => { payWeek = addDays(payWeek, 7); render(); },
  'export-payroll': () => {
    const end = addDays(payWeek, 6);
    const rows = [['Employee', 'Rate', 'Regular', 'OT', 'DT', 'Hours', 'Gross']];
    bizUsers(true).forEach(u => {
      const p = payrollFor(u.id, payWeek, end);
      if (p.total) rows.push([fullName(u), num(p.rate), num(p.reg), num(p.ot), num(p.dt), num(p.total), num(p.gross)]);
    });
    download('payroll-' + payWeek + '.csv', toCSV(rows));
  },
  'print-payroll': () => printArea('#pay-print'),

  'export-report': () => {
    const rows = [['Employee', 'Department', 'Regular', 'OT', 'DT', 'Gross']];
    bizUsers(true).forEach(u => {
      const p = payrollFor(u.id, repFrom, repTo);
      if (p.total) rows.push([fullName(u), deptName(u.departmentId), num(p.reg), num(p.ot), num(p.dt), num(p.gross)]);
    });
    download('report-' + repFrom + '_' + repTo + '.csv', toCSV(rows));
  },

  'new-employee': () => employeeModal(null),
  'edit-employee': el => { const u = userById(el.dataset.id); if (u) employeeModal(u); },
  'deactivate-employee': el => {
    const u = userById(el.dataset.id);
    confirmBox('Deactivate ' + fullName(u) + '? They keep their history but cannot log in.', () => {
      u.active = false; audit('Deactivated employee', fullName(u)); save(); render(); toast('Deactivated.');
    }, 'Deactivate');
  },
  'activate-employee': el => { const u = userById(el.dataset.id); u.active = true; save(); render(); toast('Reactivated.'); },
  'reset-pw': el => {
    const u = userById(el.dataset.id);
    const pw = 'tmp-' + Math.random().toString(36).slice(2, 8);
    hashPw(pw, u.pwSalt).then(h => {
      u.pwHash = h; save();
      openModal('Password reset', '<p><strong>' + esc(fullName(u)) + '</strong> new password:</p>' +
        '<p class="bigclock" style="font-size:1.4rem">' + esc(pw) + '</p>' +
        '<p class="muted">They should change it under My Account.</p><button class="btn btn-primary" data-act="close-modal">Done</button>');
    });
  },

  'decide-off': el => {
    const r = DB.timeOff.find(x => x.id === el.dataset.id);
    const yes = el.dataset.yes === '1';
    r.status = yes ? 'approved' : 'rejected';
    r.decidedBy = me().id;
    r.decidedAt = new Date().toISOString();
    notify(r.userId, 'timeoff', 'Your ' + r.type + ' request was ' + r.status + '.');
    audit('Time off ' + r.status, r.startDate);
    save(); render(); toast('Request ' + r.status + '.');
  },
  'cancel-off': el => {
    DB.timeOff = DB.timeOff.filter(r => r.id !== el.dataset.id);
    save(); render(); toast('Request cancelled.');
  },
  'new-timeoff': () => timeOffModal(),

  'del-announcement': el => {
    DB.announcements = DB.announcements.filter(a => a.id !== el.dataset.id);
    save(); render();
  },
  'thread': el => { threadWith = el.dataset.id; render(); },

  'del-struct': el => {
    const b = myBiz(), key = el.dataset.key;
    b[key] = b[key].filter(x => x.id !== el.dataset.id);
    save(); render();
  },

  'upload-logo': el => {
    const f = el.files && el.files[0];
    if (!f) return;
    fileToDataURL(f).then(url => { myBiz().logo = url; save(); render(); toast('Logo updated.'); });
  },
  'upload-avatar': el => {
    const f = el.files && el.files[0];
    if (!f) return;
    fileToDataURL(f).then(url => { me().avatar = url; save(); render(); toast('Photo updated.'); });
  },
  'export-json': () => {
    const b = myBiz();
    const payload = { exportedAt: new Date().toISOString(), business: b,
      users: DB.users.filter(u => u.businessId === b.id), shifts: DB.shifts.filter(s => s.businessId === b.id),
      timeEntries: DB.timeEntries.filter(e => e.businessId === b.id), timeOff: DB.timeOff.filter(e => e.businessId === b.id),
      swaps: DB.swaps.filter(e => e.businessId === b.id), announcements: DB.announcements.filter(e => e.businessId === b.id),
      messages: DB.messages.filter(e => e.businessId === b.id), audit: DB.audit.filter(e => e.businessId === b.id),
      templates: DB.templates.filter(e => e.businessId === b.id) };
    download('staff-u-lator-backup-' + todayISO() + '.json', JSON.stringify(payload, null, 2), 'application/json');
  },
  'import-json': el => {
    const f = el.files && el.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const p = JSON.parse(r.result);
        if (!p.business || !p.users) throw new Error('bad file');
        confirmBox('Replace all business data with this backup?', () => {
          const bid = p.business.id;
          ['users', 'shifts', 'timeEntries', 'timeOff', 'swaps', 'announcements', 'messages', 'audit', 'templates']
            .forEach(k => { DB[k] = DB[k].filter(x => x.businessId !== bid).concat(p[k] || []); });
          DB.businesses = DB.businesses.filter(b => b.id !== bid).concat([p.business]);
          save(); render(); toast('Backup restored.');
        }, 'Restore');
      } catch (e) { toast('That file is not a valid backup.', 'bad'); }
    };
    r.readAsText(f);
  },
  'reset-business': () => {
    const b = myBiz();
    confirmBox('Erase every employee, shift, and time entry?', () => {
      ['shifts', 'timeEntries', 'timeOff', 'swaps', 'announcements', 'messages', 'notifications', 'audit', 'templates']
        .forEach(k => { DB[k] = DB[k].filter(x => x.businessId !== b.id); });
      const keep = me().id;
      DB.users = DB.users.filter(u => u.businessId !== b.id || u.id === keep);
      DB.users.forEach(u => { if (u.businessId === b.id) u.perms = {}; });
      audit('Erased business data', '');
      save(); render(); toast('Business data erased.');
    }, 'Erase');
  },
  'regen-recovery': () => {
    const u = me();
    const code = newRecovery();
    hashPw(code, u.pwSalt).then(h => {
      u.recoveryHash = h; save();
      openModal('New recovery code', '<p class="bigclock" style="font-size:1.5rem">' + esc(code) + '</p>' +
        '<p class="muted">Write it down. The old code no longer works.</p>' +
        '<button class="btn btn-primary" data-act="close-modal">Saved</button>');
    });
  },
  'export-audit': () => {
    const rows = [['When', 'Who', 'Action', 'Detail']];
    DB.audit.slice().sort((a, b) => b.at.localeCompare(a.at))
      .forEach(a => rows.push([a.at, fullName(userById(a.userId)), a.action, a.detail]));
    download('activity-log.csv', toCSV(rows));
  },
  'read-note': el => {
    const n = DB.notifications.find(x => x.id === el.dataset.id);
    if (n) { n.read = true; save(); render(); }
  },
  'read-all': () => {
    const u = me();
    DB.notifications.filter(n => n.userId === u.id).forEach(n => { n.read = true; });
    save(); render();
  }
};

/* ===================== wiring ===================== */
function bindGlobal() {
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'confirm-yes' || act === 'close-modal' || act === 'goto' || act === 'theme' ||
        act === 'thread' || act === 'upload-logo' || act === 'upload-avatar' || act === 'import-json') {
      if (act !== 'confirm-yes' && act !== 'close-modal') { /* fall through */ }
    }
    if (el.tagName === 'INPUT' && (act === 'upload-logo' || act === 'upload-avatar' || act === 'import-json')) return;
    const fn = ACTIONS[act];
    if (fn) { e.preventDefault(); fn(el, e); }
  });

  document.addEventListener('submit', e => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const fn = FORMS[form.dataset.form];
    if (!fn) return;
    const fd = {};
    new FormData(form).forEach((v, k) => { fd[k] = typeof v === 'string' ? v.trim() : v; });
    fn(fd);
  });

  document.addEventListener('change', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'filter-loc') { schedLoc = el.value; render(); }
    else if (act === 'filter-dept') { schedDept = el.value; render(); }
    else if (act === 'ts-user') { tsUser = el.value; render(); }
    else if (act === 'avail-user') { availUser = el.value; render(); }
    else if (act === 'rep-from') { repFrom = el.value; render(); }
    else if (act === 'rep-to') { repTo = el.value; render(); }
    else if (act === 'upload-logo' || act === 'upload-avatar' || act === 'import-json') {
      const fn = ACTIONS[act];
      if (fn) fn(el, e);
    }
  });

  /* drag and drop */
  let dragId = null;
  document.addEventListener('dragstart', e => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    dragId = chip.dataset.id;
    e.dataTransfer.effectAllowed = 'move';
  });
  document.addEventListener('dragover', e => {
    const zone = e.target.closest('.dropzone');
    if (!zone || !dragId) return;
    e.preventDefault();
    zone.classList.add('over');
  });
  document.addEventListener('dragleave', e => {
    const zone = e.target.closest('.dropzone');
    if (zone) zone.classList.remove('over');
  });
  document.addEventListener('drop', e => {
    const zone = e.target.closest('.dropzone');
    if (!zone || !dragId) return;
    e.preventDefault();
    zone.classList.remove('over');
    const s = DB.shifts.find(x => x.id === dragId);
    if (!s) return;
    s.userId = zone.dataset.uid;
    s.date = zone.dataset.date;
    s.ack = false;
    audit('Moved shift', s.date);
    save(); render();
    dragId = null;
  });

  /* keyboard escape closes modal */
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  /* live clock + cross-tab sync */
  setInterval(() => { const c = $('#live-clock'); if (c) c.textContent = nowHHMM(); }, 15000);
  window.addEventListener('storage', e => {
    if (e.key === DB_KEY || e.key === SES_KEY) { loadDB(); render(); }
  });
  window.addEventListener('hashchange', render);
}

function boot() {
  loadDB();
  bindGlobal();
  render();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
}

boot();
