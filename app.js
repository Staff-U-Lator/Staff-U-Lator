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
  if (!approver) list = list.filter(r
