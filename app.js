'use strict';
/* Staff-U-Lator — single-page workforce management app. Data is stored locally on device. */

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
const initials = u => ((u.firstName || '?')[0] + (u.lastName || '')[0] || '?').toUpperCase();
const fullName = u => u ? (((u.firstName || '') + ' ' + (u.lastName || '')).trim() || u.email) : 'Unknown';
const timeAgo = ts => {
  const s = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  if (s < 604800) return Math.floor(s / 86400) + 'd ago';
  return new Date(ts).toLocaleDateString();
};

/* ===================== data store ===================== */
const DB_KEY = 'staffulator_db_v1';
const SES_KEY = 'staffulator_session';
let DB = null;
let SESSION = null;

function blankDB() {
  return { v: 1, businesses: [], users: [], shifts: [], timeEntries: [], timeOff: [], swaps: [],
    announcements: [], messages: [], notifications: [], audit: [], templates: [] };
}
function loadDB() {
  try { DB = JSON.parse(localStorage.getItem(DB_KEY)) || blankDB(); } catch (e) { DB = blankDB(); }
  if (!DB.businesses) DB = blankDB();
  SESSION = localStorage.getItem(SES_KEY) || null;
}
function save() {
  try { localStorage.setItem(DB_KEY, JSON.stringify(DB)); }
  catch (e) { toast('Storage full — export a backup and remove old records.', 'bad'); }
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

const ALL_PERMS = ['manageEmployees', 'editSchedule', 'approveTimeOff', 'approveTimesheets', 'viewPayroll', 'manageSettings', 'sendAnnouncements'];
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

/* ===================== hashing ===================== */
async function hashPw(pw, salt) {
  const text = salt + '::' + pw;
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return 'f' + h.toString(16);
}
const newSalt = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

/* ===================== toast / modal / files ===================== */
function toast(msg, type = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + (type === 'ok' ? '' : type);
  t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => t.remove(), 3600);
}
let modalEl = null;
function openModal(title, html, opts = {}) {
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = '<div class="modal ' + (opts.wide ? 'wide' : '') + '" role="dialog" aria-modal="true">' +
    '<div class="modal-head"><h3>' + esc(title) + '</h3>' +
    '<button class="icon-btn" data-act="close-modal" aria-label="Close">✕</button></div>' +
    '<div class="modal-body">' + html + '</div></div>';
  document.body.append(wrap);
  modalEl = wrap;
  wrap.addEventListener('click', e => { if (e.target === wrap) closeModal(); });
  setTimeout(() => { const f = wrap.querySelector('input:not([type=hidden]),select,textarea'); if (f) f.focus(); }, 40);
  return wrap;
}
function closeModal() { if (modalEl) { modalEl.remove(); modalEl = null; } }
function download(name, text, type = 'text/csv;charset=utf-8') {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const csvCell = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
const toCSV = rows => rows.map(r => r.map(csvCell).join(',')).join('\r\n');
function printArea(sel) {
  const node = $(sel);
  if (!node) return;
  const w = window.open('', '_blank', 'width=1000,height=800');
  if (!w) { window.print(); return; }
  const css = $('link[rel=stylesheet]') ? $('link[rel=stylesheet]').href : '';
  w.document.write('<html><head><title>Print — Staff-U-Lator</title><link rel="stylesheet" href="' + css + '">' +
    '<style>body{background:#fff;color:#000;padding:18px}.no-print{display:none}</style></head><body>' +
    node.innerHTML + '</body></html>');
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 350);
}
function fileToDataURL(file) {
  return new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
}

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
  const rate = Number(u && u.payRate) || 0;
  const rows = DB.timeEntries.filter(e => e.userId === userId && e.date >= from && e.date <= to);
  const byDay = {};
  rows.forEach(e => { byDay[e.date] = (byDay[e.date] || 0) + entryHours(e); });
  let reg = 0, ot = 0, dt = 0;
  const weekBuckets = {};
  Object.keys(byDay).sort().forEach(d => {
    const h = byDay[d];
    dt += Math.max(0, h - 12);
    ot += clamp(h - 8, 0, 4);
    const base = Math.min(h, 8);
    reg += base;
    const ws = startOfWeek(d, myBiz().settings.weekStart || 0);
    weekBuckets[ws] = (weekBuckets[ws] || 0) + base;
  });
  Object.values(weekBuckets).forEach(w => {
    if (w > 40) { const ex = w - 40; reg -= ex; ot += ex; }
  });
  const gross = reg * rate + ot * rate * 1.5 + dt * rate * 2;
  return { reg, ot, dt, total: reg + ot + dt, gross, rate };
}

/* ===================== layout ===================== */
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
function unreadCount() {
  const u = me();
  return u ? DB.notifications.filter(n => n.userId === u.id && !n.read).length : 0;
}
function shell(activeHref, inner) {
  const u = me(), b = myBiz();
  if (!u || !b) return inner;
  const nav = u.role === 'employee' ? NAV_EMPLOYEE : NAV_OWNER;
  const nb = unreadCount();
  const links = nav.map(group => {
    const items = group.items.filter(item => navAllowed(item[0]));
    if (!items.length) return '';
    const anchors = items.map(item => {
      const h = item[0], label = item[1], ic = item[2];
      const badge = (h === '#/notifications' && nb) ? '<span class="badge">' + nb + '</span>' : '';
      return '<a class="navlink' + (h === activeHref ? ' active' : '') + '" href="' + h + '">' +
        '<span class="ic">' + ic + '</span>' + esc(label) + badge + '</a>';
    }).join('');
    return '<div class="navgroup">' + group.g + '</div>' + anchors;
  }).join('');
  const logo = b.logo ? '<img class="mark" src="' + b.logo + '" alt="">' : '<span class="mark">SU</span>';
  const avatar = u.avatar
    ? '<img src="' + u.avatar + '" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover">'
    : initials(u);
  return '<div class="shell">' +
    '<aside class="sidebar" id="sidebar"><div class="brand">' + logo + '<span>Staff-U-Lator</span></div>' + links +
    '<div style="padding:1rem .6rem 0"><button class="btn btn-sm" data-act="logout" style="width:100%">Log out</button></div></aside>' +
    '<div class="main"><header class="topbar">' +
    '<button class="icon-btn hamburger" data-act="toggle-nav" aria-label="Menu">☰</button>' +
    '<div class="bizname">' + esc(b.name) + '</div>' +
    '<div class="row" style="margin-left:auto"><span class="avatar" title="' + esc(fullName(u)) + '">' + avatar + '</span></div>' +
    '</header><main class="content" id="content">' + inner + '</main></div></div>';
}

/* ===================== router ===================== */
const routes = [];
const route = (re, roles, fn) => routes.push({ re, roles, fn });
function go(hash) { location.hash = hash; }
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
      if (out.mount) out.mount();
      const sb = $('#sidebar');
      if (sb) sb.classList.remove('open');
      return;
    }
  }
  if (h !== '#/dashboard') { go('#/dashboard'); return; }
  $('#app').innerHTML = shell(h, '<div class="card"><h2>Not found</h2><p class="muted">That page does not exist or you do not have access.</p></div>');
}
function logout() {
  localStorage.removeItem(SES_KEY);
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
    '<p style="font-size:.8rem" class="muted">Forgot password? <a href="#" data-act="forgot">Recover with your recovery code</a></p>' +
    '<hr style="border:0;border-top:1px solid var(--line);margin:1rem 0">' +
    '<button class="btn btn-sm" data-act="seed" style="width:100%">Load demo business</button>' +
    '<p class="muted" style="font-size:.75rem;margin-top:.5rem">Demo owner: owner@demo.test / demo1234</p></div></div>';
}
function viewSignup() {
  return '<div class="auth"><div class="card"><div class="brand" style="padding-bottom:.5rem"><span class="mark">SU</span><span>Staff-U-Lator</span></div>' +
    '<h1 style="font-size:1.3rem">Create your business account</h1>' +
    '<p class="muted" style="font-size:.88rem">$19/month after a 14-day free trial. No card needed to start.</p>' +
    '<form data-form="signup">' +
    '<div class="grid2">' +
    '<div class="field"><label>First name</label><input name="firstName" required></div>' +
    '<div class="field"><label>Last name</label><input name="lastName" required></div></div>' +
    '<div class="field"><label>Business name</label><input name="bizName" required placeholder="e.g. Harbor Street Diner"></div>' +
    '<div class="field"><label>Business email</label><input type="email" name="email" required></div>' +
    '<div class="field"><label>Password</label><input type="password" name="password" required minlength="8"><div class="hint">At least 8 characters.</div></div>' +
    '<button class="btn btn-primary" style="width:100%">Create account</button></form>' +
    '<p style="margin:.9rem 0 0;font-size:.88rem">Already have an account? <a href="#/login">Log in</a></p></div></div>';
}

/* ===================== dashboard ===================== */
function viewDashboard() {
  const u = me(), b = myBiz(), t = todayISO();
  const ws = startOfWeek(t, b.settings.weekStart || 0);
  if (u.role === 'employee') {
    const mine = DB.shifts.filter(s => s.userId === u.id && s.date >= t && s.status === 'published')
      .sort((a, c) => a.date.localeCompare(c.date));
    const next = mine[0];
    const open = DB.timeEntries.find(e => e.userId === u.id && e.date === t && !e.out);
    const wh = weekHours(u.id, ws);
    const pendingSwap = DB.swaps.filter(s => (s.fromUserId === u.id || s.toUserId === u.id) && s.status !== 'done').length;
    const approvedOff = DB.timeOff.filter(r => r.userId === u.id && r.status === 'approved' && r.startDate >= t);
    const shiftItems = mine.slice(0, 6).map(s => {
      const ack = s.ack
        ? '<span class="pill pub">Seen</span>'
        : '<button class="btn btn-sm" data-act="ack-shift" data-id="' + s.id + '">Acknowledge</button>';
      return '<li><div><strong>' + fmtDate(s.date) + '</strong><div class="muted">' + s.start + '–' + s.end +
        ' · ' + esc(posName(s.positionId)) + ' · ' + esc(locName(s.locationId)) + '</div></div>' + ack + '</li>';
    }).join('');
    return '<div class="spread"><div><h1>Hi, ' + esc(u.firstName) + '</h1><p class="muted">' + fmtLong(t) + '</p></div>' +
      '<div class="row"><button class="btn" data-act="goto" data-href="#/timeoff">Request time off</button>' +
      '<button class="btn btn-primary" data-act="goto" data-href="#/clock">' + (open ? 'Clock out' : 'Clock in') + '</button></div></div>' +
      '<div class="grid2" style="margin:1rem 0">' +
      '<div class="stat"><div class="k">Next shift</div><div class="v" style="font-size:1.05rem">' +
      (next ? fmtDate(next.date) + ' · ' + next.start + '–' + next.end : 'None scheduled') + '</div></div>' +
      '<div class="stat"><div class="k">Hours this week</div><div class="v' + (wh > 35 ? ' warn' : '') + '">' + num(wh) + '</div></div>' +
      '<div class="stat"><div class="k">Pending swaps</div><div class="v">' + pendingSwap + '</div></div>' +
      '<div class="stat"><div class="k">Upcoming time off</div><div class="v" style="font-size:1.05rem">' +
      (approvedOff.length ? fmtDate(approvedOff[0].startDate) : 'None') + '</div></div></div>' +
      '<div class="grid2"><div class="card"><h3>My upcoming shifts</h3>' +
      (shiftItems ? '<ul class="list">' + shiftItems + '</ul>' : '<p class="muted">No published shifts yet.</p>') + '</div>' +
      '<div class="card"><h3>Announcements</h3>' + announcementList(true) + '</div></div>';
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
    return '<li><div><strong>' + s.start + '–' + s.end + '</strong><div class="muted">' + who +
      ' · ' + esc(posName(s.positionId)) + '</div></div><span class="pill ' + pill + '">' + pill + '</span></li>';
  }).join('');
  const decisionItems = pendOff.slice(0, 5).map(r =>
    '<li><div><strong>' + esc(fullName(userById(r.userId))) + '</strong><div class="muted">' + esc(r.type) +
    ' · ' + fmtDate(r.startDate) + '</div></div><button class="btn btn-sm" data-act="goto" data-href="#/timeoff">Review</button></li>'
  ).join('') + pendSwap.slice(0, 5).map(s =>
    '<li><div><strong>Shift swap</strong><div class="muted">' + esc(fullName(userById(s.fromUserId))) +
    ' → ' + esc(fullName(userById(s.toUserId))) + '</div></div><button class="btn btn-sm" data-act="goto" data-href="#/swaps">Review</button></li>'
  ).join('');
  return '<div class="spread"><div><h1>Dashboard</h1><p class="muted">' + esc(b.name) + ' · ' + fmtLong(t) + '</p></div>' +
    '<div class="row"><button class="btn" data-act="goto" data-href="#/schedule">Open schedule</button>' +
    '<button class="btn btn-primary" data-act="new-employee">Add employee</button></div></div>' +
    (otRisk.length ? '<div class="banner warn">Overtime watch: ' + otRisk.map(x => esc(fullName(x))).join(', ') + ' approaching the ' + (b.settings.otWarn || 38) + 'h threshold.</div>' : '') +
    (pendTs.length ? '<div class="banner info">' + pendTs.length + ' time entry(ies) need approval. <a href="#/timesheets">Review</a></div>' : '') +
    '<div class="grid2" style="margin:1rem 0">' +
    '<div class="stat"><div class="k">Active employees</div><div class="v">' + staff.length + '</div></div>' +
    '<div class="stat"><div class="k">Shifts today</div><div class="v">' + todays.length + '</div></div>' +
    '<div class="stat"><div class="k">Open shifts</div><div class="v' + (openShifts.length ? ' warn' : '') + '">' + openShifts.length + '</div></div>' +
    '<div class="stat"><div class="k">Hours scheduled this week</div><div class="v">' + num(totalWeek) + '</div></div>' +
    '<div class="stat"><div class="k">Pending time off</div><div class="v' + (pendOff.length ? ' warn' : '') + '">' + pendOff.length + '</div></div>' +
    '<div class="stat"><div class="k">Swaps awaiting you</div><div class="v' + (pendSwap.length ? ' warn' : '') + '">' + pendSwap.length + '</div></div></div>' +
    '<div class="grid2"><div class="card"><h3>Today on the clock</h3>' +
    (todayItems ? '<ul class="list">' + todayItems + '</ul>' : '<p class="muted">Nothing scheduled today.</p>') + '</div>' +
    '<div class="card"><h3>Needs your decision</h3>' +
    (decisionItems ? '<ul class="list">' + decisionItems + '</ul>' : '<p class="muted">All caught up.</p>') + '</div></div>';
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
  const shifts = DB.shifts.filter(s => s.date >= days[0] && s.date <= days[6] && (schedLoc === 'all' || s.locationId === schedLoc));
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
        return '<div class="' + cls + '" draggable="true" data-act="edit-shift" data-id="' + s.id + '" title="' + esc(s.note || '') + '">' +
          '<span class="t">' + s.start + '–' + s.end + '</span>' + esc(posName(s.positionId)) + (s.note ? ' 📝' : '') + '</div>';
      }).join('');
      const add = '<button class="celladd" data-act="new-shift" data-uid="' + u.id + '" data-date="' + d + '">+</button>';
      return '<td class="dropzone' + (d === todayISO() ? ' today' : '') + '" data-uid="' + u.id + '" data-date="' + d + '">' + chips + add + '</td>';
    }).join('');
    return '<tr><td><strong>' + esc(fullName(u)) + '</strong><div class="muted" style="font-size:.75rem">' +
      esc(u.empNo || '') + ' · ' + esc(deptName(u.departmentId)) + '</div>' +
      '<div class="muted" style="font-size:.75rem">' + num(wh) + 'h' +
      (wh > (b.settings.otWarn || 38) ? ' <span class="pill bad">OT</span>' : '') + '</div></td>' + cells + '</tr>';
  }).join('');
  const head = days.map(d => '<th' + (d === todayISO() ? ' style="color:var(--brand)"' : '') + '>' + esc(fmtDate(d)) + '</th>').join('');
  const openShifts = DB.shifts.filter(s => !s.userId && s.date >= days[0] && s.date <= days[6]);
  const locOpts = b.locations.map(l => '<option value="' + l.id + '"' + (schedLoc === l.id ? ' selected' : '') + '>' + esc(l.name) + '</option>').join('');
  const deptOpts = b.departments.map(d => '<option value="' + d.id + '"' + (schedDept === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('');
  return '<div class="spread"><div><h1>Schedule</h1><p class="muted">Week of ' + fmtDate(days[0]) + ' · ' +
    shifts.length + ' shifts · ' + num(weekTotal) + 'h · ' + published + ' published</p></div>' +
    '<div class="row"><button class="btn" data-act="week-prev">← Prev</button>' +
    '<button class="btn" data-act="week-this">This week</button>' +
    '<button class="btn" data-act="week-next">Next →</button></div></div>' +
    '<div class="row" style="margin:.75rem 0">' +
    '<select data-act="filter-loc" style="max-width:220px"><option value="all">All locations</option>' + locOpts + '</select>' +
    '<select data-act="filter-dept" style="max-width:220px"><option value="all">All departments</option>' + deptOpts + '</select>' +
    '<button class="btn btn-sm" data-act="copy-week">Copy last week</button>' +
    '<button class="btn btn-sm" data-act="save-template">Save as template</button>' +
    '<button class="btn btn-sm btn-primary" data-act="publish-week" data-start="' + days[0] + '">Publish week</button>' +
    '<button class="btn btn-sm" data-act="print-schedule">Print</button></div>' +
    (conflicts.size ? '<div class="banner bad">' + conflicts.size + ' shift(s) overlap for the same employee. Solid red outline.</div>' : '') +
    (openShifts.length ? '<div class="banner info">' + openShifts.length + ' open shift(s) this week waiting to be claimed.</div>' : '') +
    '<div class="schedwrap"><table class="sched"><thead><tr><th>Employee</th>' + head + '</tr></thead><tbody>' +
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
  const s = shift || { id: '', userId: '', date: schedWeek || todayISO(), start: '09:00', end: '17:00', positionId: '', departmentId: '', locationId: firstLoc, note: '', status: 'draft' };
  const staffOpts = bizUsers(true).sort((a, c) => fullName(a).localeCompare(fullName(c)))
    .map(u => '<option value="' + u.id + '"' + (s.userId === u.id ? ' selected' : '') + '>' + esc(fullName(u)) + '</option>').join('');
  const posOpts = b.positions.map(p => '<option value="' + p.id + '"' + (s.positionId === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('');
  const deptOpts = b.departments.map(d => '<option value="' + d.id + '"' + (s.departmentId === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('');
  const locOpts = b.locations.map(l => '<option value="' + l.id + '"' + (s.locationId === l.id ? ' selected' : '') + '>' + esc(l.name) + '</option>').join('');
  const repeatOpts = [1, 2, 3, 4, 6, 8].map(n => '<option value="' + n + '">' + n + ' week(s)</option>').join('');
  const delBtn = shift ? '<button class="btn btn-danger" type="button" data-act="del-shift" data-id="' + s.id + '">Delete</button>' : '';
  openModal(shift ? 'Edit shift' : 'New shift',
    '<form data-form="save-shift"><input type="hidden" name="id" value="' + esc(s.id) + '">' +
    '<div class="field"><label>Employee</label><select name="userId"><option value="">— Open shift (unassigned) —</option>' + staffOpts + '</select></div>' +
    '<div class="field"><label>Date</label><input type="date" name="date" value="' + esc(s.date) + '" required></div>' +
    '<div class="grid2"><div class="field"><label>Start</label><input type="time" name="start" value="' + esc(s.start) + '" required></div>' +
    '<div class="field"><label>End</label><input type="time" name="end" value="' + esc(s.end) + '" required></div></div>' +
    '<div class="grid2"><div class="field"><label>Position</label><select name="positionId"><option value="">—</option>' + posOpts + '</select></div>' +
    '<div class="field"><label>Department</label><select name="departmentId"><option value="">—</option>' + deptOpts + '</select></div></div>' +
    '<div class="field"><label>Location</label><select name="locationId">' + locOpts + '</select></div>' +
    '<div class="field"><label>Notes / instructions</label><textarea name="note">' + esc(s.note || '') + '</textarea></div>' +
    '<div class="field"><label>Repeat weekly for</label><select name="repeat">' + repeatOpts + '</select></div>' +
    '<div class="row"><button class="btn btn-primary" type="submit">Save shift</button>' + delBtn + '</div></form>');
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
    const w = startOfWeek(s.date, myBiz().settings.weekStart || 0);
    if (!byWeek[w]) byWeek[w] = [];
