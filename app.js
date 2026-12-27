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
const timeAgo = ts => {
  const s = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  if (s < 604800) return Math.floor(s / 86400) + 'd ago';
  return new Date(ts).toLocaleDateString();
};
const initials = u => ((u.firstName || '?')[0] + (u.lastName || '')[0] || '?').toUpperCase();
const fullName = u => u ? ((u.firstName || '') + ' ' + (u.lastName || '')).trim() || u.email : 'Unknown';
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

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
function save() { try { localStorage.setItem(DB_KEY, JSON.stringify(DB)); } catch (e) { toast('Storage full — export a backup and remove old records.', 'bad'); } }

const me = () => DB.users.find(u => u.id === SESSION) || null;
const myBiz = () => { const u = me(); return u ? DB.businesses.find(b => b.id === u.businessId) || null : null; };
const userById = id => DB.users.find(u => u.id === id) || null;
const bizUsers = (active = null) => { const b = myBiz(); if (!b) return []; return DB.users.filter(u => u.businessId === b.id && (active === null || !!u.active === active)); };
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
  const u = me(); if (!u) return false;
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
  let h = 5381; for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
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
  wrap.innerHTML = '<div class="modal ' + (opts.wide ? 'wide' : '') + '" role="dialog" aria-modal="true"><div class="modal-head"><h3>' + esc(title) + '</h3><button class="icon-btn" data-act="close-modal" aria-label="Close">✕</button></div><div class="modal-body">' + html + '</div></div>';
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
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const csvCell = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
const toCSV = (rows) => rows.map(r => r.map(csvCell).join(',')).join('\r\n');
function printArea(sel) {
  const node = $(sel);
  if (!node) return;
  const w = window.open('', '_blank', 'width=1000,height=800');
  if (!w) { window.print(); return; }
  const css = $('link[rel=stylesheet]') ? $('link[rel=stylesheet]').href : '';
  w.document.write('<html><head><title>Print — Staff-U-Lator</title><link rel="stylesheet" href="' + css + '"><style>body{background:#fff;color:#000;padding:18px}.no-print{display:none}</style></head><body>' + node.innerHTML + '</body></html>');
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 350);
}

/* ===================== audit + notifications ===================== */
function audit(action, detail) {
  const u = me(); if (!u) return;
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
function weekHours(userId, weekStart) { return weekEntries(userId, weekStart).reduce((s, e) => s + entryHours(e), 0); }

/* Payroll math: daily OT after 8h, double-time after 12h, weekly OT after 40h */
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
    const dbl = Math.max(0, h - 12);
    const over = clamp(h - 8, 0, 4);
    const base = Math.min(h, 8);
    dt += dbl; ot += over; reg += base;
    const ws = startOfWeek(d, (myBiz().settings.weekStart || 0));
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
  const u = me(); if (!u) return false;
  if (u.role === 'owner') return true;
  if (u.role === 'employee') return !ROUTE_PERM[href];
  const p = ROUTE_PERM[href];
  return !p || can(p);
}
function unreadCount() { const u = me(); return u ? DB.notifications.filter(n => n.userId === u.id && !n.read).length : 0; }

function shell(activeHref, inner) {
  const u = me(), b = myBiz();
  if (!u || !b) return inner;
  const nav = u.role === 'employee' ? NAV_EMPLOYEE : NAV_OWNER;
  const nb = unreadCount();
  const links = nav.map(group => {
    const items = group.items.filter(([h]) => navAllowed(h));
    if (!items.length) return '';
    return '<div class="navgroup">' + group.g + '</div>' + items.map(([h, label, ic]) =>
      '<a class="navlink' + (h === activeHref ? ' active' : '') + '" href="' + h + '"><span class="ic">' + ic + '</span>' + esc(label) +
      (h === '#/notifications' && nb ? '<span class="badge">' + nb + '</span>' : '') + '</a>').join('');
  }).join('');
  const logo = b.logo ? '<img class="mark" src="' + b.logo + '" alt="">' : '<span class="mark">SU</span>';
  return '<div class="shell">' +
    '<aside class="sidebar" id="sidebar"><div class="brand">' + logo + '<span>Staff-U-Lator</span></div>' + links +
    '<div style="padding:1rem .6rem 0"><button class="btn btn-sm" data-act="logout" style="width:100%">Log out</button></div></aside>' +
    '<div class="main"><header class="topbar"><button class="icon-btn hamburger" data-act="toggle-nav" aria-label="Menu">☰</button>' +
    '<div class="bizname">' + esc(b.name) + '</div><div class="row" style="margin-left:auto">' +
    '<span class="avatar" title="' + esc(fullName(u)) + '">' + (u.avatar ? '<img src="' + u.avatar + '" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover">' : initials(u)) + '</span>' +
    '</div></header><main class="content" id="content">' + inner + '</main></div></div>';
}

/* ===================== router ===================== */
const routes = [];
const route = (re, roles, fn) => routes.push({ re, roles, fn });
function go(hash) { location.hash = hash; }
async function render() {
  const h = (location.hash || '#/dashboard');
  const u = me();
  closeModal();
  if (!u) {
    if (h !== '#/signup') { $('#app').innerHTML = viewLogin(); return; }
    $('#app').innerHTML = viewSignup(); return;
  }
  if (!myBiz()) { logout(); return; }
  for (const r of routes) {
    const m = h.match(r.re);
    if (m && r.roles.includes(u.role)) {
      const out = await r.fn(...m.slice(1));
      if (!out) return;
      const html = typeof out === 'string' ? out : out.html;
      $('#app').innerHTML = shell(h, html);
      if (out.mount) out.mount();
      $('#sidebar')?.classList.remove('open');
      return;
    }
  }
  const fallback = u.role === 'employee' ? '#/dashboard' : '#/dashboard';
  if (h !== fallback) go(fallback);
  else $('#app').innerHTML = shell(h, '<div class="card"><h2>Not found</h2><p class="muted">That page does not exist or you do not have access.</p></div>');
}

/* ===================== auth views ===================== */
function viewLogin() {
  return '<div class="auth"><div class="card"><div class="brand" style="padding-bottom:.5rem"><span class="mark">SU</span><span>Staff-U-Lator</span></div>' +
    '<h1 style="font-size:1.3rem">Welcome back</h1><p class="muted" style="font-size:.88rem">Scheduling, time clock, and timesheets in one place.</p>' +
    '<form data-form="login"><div class="field"><label for="l-email">Email</label><input id="l-email" type="email" name="email" required autocomplete="username"></div>' +
    '<div class="field"><label for="l-pw">Password</label><input id="l-pw" type="password" name="password" required autocomplete="current-password"></div>' +
    '<button class="btn btn-primary" style="width:100%">Log in</button></form>' +
    '<p style="margin:.9rem 0 0;font-size:.88rem">New business? <a href="#/signup">Create an account</a></p>' +
    '<p style="font-size:.8rem" class="muted">Forgot password? <a href="#" data-act="forgot">Recover with your recovery code</a></p>' +
    '<hr style="border:0;border-top:1px solid var(--line);margin:1rem 0"><button class="btn btn-sm" data-act="seed" style="width:100%">Load demo business</button>' +
    '<p class="muted" style="font-size:.75rem;margin-top:.5rem">Demo owner: owner@demo.test / demo1234</p></div></div>';
}
function viewSignup() {
  return '<div class="auth"><div class="card"><div class="brand" style="padding-bottom:.5rem"><span class="mark">SU</span><span>Staff-U-Lator</span></div>' +
    '<h1 style="font-size:1.3rem">Create your business account</h1><p class="muted" style="font-size:.88rem">$19/month after a 14-day free trial. No card needed to start.</p>' +
    '<form data-form="signup"><div class="grid2"><div class="field"><label>First name</label><input name="firstName" required></div><div class="field"><label>Last name</label><input name="lastName" required></div></div>' +
    '<div class="field"><label>Business name</label><input name="bizName" required placeholder="e.g. Harbor Street Diner"></div>' +
    '<div class="field"><label>Business email</label><input type="email" name="email" required></div>' +
    '<div class="field"><label>Password</label><input type="password" name="password" required minlength="8"><div class="hint">At least 8 characters.</div></div>' +
    '<button class="btn btn-primary" style="width:100%">Create account</button></form>' +
    '<p style="margin:.9rem 0 0;font-size:.88rem">Already have an account? <a href="#/login">Log in</a></p></div></div>';
}

/* ===================== dashboard ===================== */
function viewDashboard() {
  const u = me(), b = myBiz(), t = todayISO(), ws = startOfWeek(t, b.settings.weekStart || 0);
  if (u.role === 'employee') {
    const mine = DB.shifts.filter(s => s.userId === u.id && s.date >= t && s.status === 'published').sort((a, c) => a.date.localeCompare(c.date));
    const next = mine[0];
    const open = DB.timeEntries.find(e => e.userId === u.id && e.date === t && !e.out);
    const wh = weekHours(u.id, ws);
    const pendingSwap = DB.swaps.filter(s => (s.fromUserId === u.id || s.toUserId === u.id) && s.status !== 'done').length;
    const approvedOff = DB.timeOff.filter(r => r.userId === u.id && r.status === 'approved' && r.startDate >= t);
    return '<div class="spread"><div><h1>Hi, ' + esc(u.firstName) + '</h1><p class="muted">' + fmtLong(t) + '</p></div>' +
      '<div class="row"><button class="btn" data-act="goto" data-href="#/timeoff">Request time off</button><button class="btn btn-primary" data-act="goto" data-href="#/clock">' + (open ? 'Clock out' : 'Clock in') + '</button></div></div>' +
      '<div class="grid2" style="margin:1rem 0">' +
      '<div class="stat"><div class="k">Next shift</div><div class="v" style="font-size:1.05rem">' + (next ? fmtDate(next.date) + ' · ' + next.start + '–' + next.end : 'None scheduled') + '</div></div>' +
      '<div class="stat"><div class="k">Hours this week</div><div class="v' + (wh > 35 ? ' warn' : '') + '">' + num(wh) + '</div></div>' +
      '<div class="stat"><div class="k">Pending swaps</div><div class="v">' + pendingSwap + '</div></div>' +
      '<div class="stat"><div class="k">Upcoming time off</div><div class="v" style="font-size:1.05rem">' + (approvedOff.length ? fmtDate(approvedOff[0].startDate) : 'None') + '</div></div></div>' +
      '<div class="grid2"><div class="card"><h3>My upcoming shifts</h3>' + (mine.length ? '<ul class="list">' + mine.slice(0, 6).map(s => '<li><div><strong>' + fmtDate(s.date) + '</strong><div class="muted">' + s.start + '–' + s.end + ' · ' + esc(posName(s.positionId)) + ' · ' + esc(locName(s.locationId)) + '</div></div>' + (s.ack ? '<span class="pill pub">Seen</span>' : '<button class="btn btn-sm" data-act="ack-shift" data-id="' + s.id + '">Acknowledge</button>') + '</li>').join('') + '</ul>' : '<p class="muted">No published shifts yet.</p>') + '</div>' +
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
  return '<div class="spread"><div><h1>Dashboard</h1><p class="muted">' + esc(b.name) + ' · ' + fmtLong(t) + '</p></div>' +
    '<div class="row"><button class="btn" data-act="goto" data-href="#/schedule">Open schedule</button><button class="btn btn-primary" data-act="goto" data-href="#/employees?new=1">Add employee</button></div></div>' +
    (otRisk.length ? '<div class="banner warn">Overtime watch: ' + otRisk.map(x => esc(fullName(x))).join(', ') + ' approaching the ' + (b.settings.otWarn || 38) + 'h threshold.</div>' : '') +
    (pendTs.length ? '<div class="banner info">' + pendTs.length + ' time entry(ies) need approval. <a href="#/timesheets">Review</a></div>' : '') +
    '<div class="grid2" style="margin:1rem 0">' +
    '<div class="stat"><div class="k">Active employees</div><div class="v">' + staff.length + '</div></div>' +
    '<div class="stat"><div class="k">Shifts today</div><div class="v">' + todays.length + '</div></div>' +
    '<div class="stat"><div class="k">Open shifts</div><div class="v' + (openShifts.length ? ' warn' : '') + '">' + openShifts.length + '</div></div>' +
    '<div class="stat"><div class="k">Hours scheduled this week</div><div class="v">' + num(totalWeek) + '</div></div>' +
    '<div class="stat"><div class="k">Pending time off</div><div class="v' + (pendOff.length ? ' warn' : '') + '">' + pendOff.length + '</div></div>' +
    '<div class="stat"><div class="k">Swaps awaiting you</div><div class="v' + (pendSwap.length ? ' warn' : '') + '">' + pendSwap.length + '</div></div></div>' +
    '<div class="grid2"><div class="card"><h3>Today on the clock</h3>' + (todays.length ? '<ul class="list">' + todays.sort((a, c) => a.start.localeCompare(c.start)).map(s => '<li><div><strong>' + s.start + '–' + s.end + '</strong><div class="muted">' + esc(s.userId ? fullName(userById(s.userId)) : 'OPEN') + ' · ' + esc(posName(s.positionId)) + '</div></div><span class="pill ' + (s.userId ? s.status : 'open') + '">' + (s.userId ? s.status : 'open') + '</span></li>').join('') + '</ul>' : '<p class="muted">Nothing scheduled today.</p>') + '</div>' +
    '<div class="card"><h3>Needs your decision</h3>' + ((pendOff.length + pendSwap.length) ? '<ul class="list">' +
      pendOff.slice(0, 5).map(r => '<li><div><strong>' + esc(fullName(userById(r.userId))) + '</strong><div class="muted">' + esc(r.type) + ' · ' + fmtDate(r.startDate) + '</div></div><button class="btn btn-sm" data-act="goto" data-href="#/timeoff">Review</button></li>').join('') +
      pendSwap.slice(0, 5).map(s => '<li><div><strong>Shift swap</strong><div class="muted">' + esc(fullName(userById(s.fromUserId))) + ' → ' + esc(fullName(userById(s.toUserId))) + '</div></div><button class="btn btn-sm" data-act="goto" data-href="#/swaps">Review</button></li>').join('') + '</ul>' : '<p class="muted">All caught up.</p>') + '</div></div>';
}

/* ===================== schedule ===================== */
let schedWeek = null, schedLoc = 'all', schedDept = 'all';
function viewSchedule() {
  const b = myBiz(), ws = b.settings.weekStart || 0;
  if (!schedWeek) schedWeek = startOfWeek(todayISO(), ws);
  const days = [...Array(7)].map((_, i) => addDays(schedWeek, i));
  let staff = bizUsers(true).sort((a, c) => fullName(a).localeCompare(fullName(c)));
  if (schedDept !== 'all') staff = staff.filter(s => s.departmentId === schedDept);
  const shifts = DB.shifts.filter(s => s.date >= days[0] && s.date <= days[6] && (schedLoc === 'all' || s.locationId === schedLoc));
  const conflicts = new Set();
  staff.forEach(u => {
    const list = shifts.filter(s => s.userId === u.id).sort((a, c) => (a.date + a.start).localeCompare(c.date + c.start));
    list.forEach((s, i) => list.slice(i + 1).forEach(o => { if (o.date === s.date && toMin(o.start) < toMin(s.end) && toMin(s.start) < toMin(o.end)) { conflicts.add(s.id); conflicts.add(o.id); } }));
  });
  const weekTotal = shifts.reduce((sum, s) => sum + (s.userId ? hrsOf(s.start, s.end) : 0), 0);
  const published = shifts.filter(s => s.status === 'published').length;
  const rows = staff.map(u => {
    const wh = weekHours(u.id, ws);
    const cells = days.map(d => {
      const cell = shifts.filter(s => s.userId === u.id && s.date === d);
      return '<td class="dropzone' + (d === todayISO() ? ' today' : '') + '" data-uid="' + u.id + '" data-date="' + d + '">' +
        cell.map(s => {
          const availWarn = !availableAt(u, d, s.start, s.end);
          return '<div class="chip ' + (s.status === 'published' ? 'published' : 'draft') + (conflicts.has(s.id) ? ' conflict' : '') + (availWarn ? ' availwarn' : '') + '" draggable="true" data-act="edit-shift" data-id="' + s.id + '" title="' + esc(s.note || '') + '">' +
            '<span class="t">' + s.start + '–' + s.end + '</span>' + esc(posName(s.positionId)) + (s.note ? ' 📝' : '') + '</div>';
        }).join('') + '<button class="celladd" data-act="new-shift" data-uid="' + u.id + '" data-date="' + d + '">+</button></td>';
    }).join('');
    return '<tr><td><strong>' + esc(fullName(u)) + '</strong><div class="muted" style="font-size:.75rem">' + esc(u.empNo || '') + ' · ' + esc(deptName(u.departmentId)) + '</div>' +
      '<div class="muted" style="font-size:.75rem">' + num(wh) + 'h' + (wh > (b.settings.otWarn || 38) ? ' <span class="pill bad">OT</span>' : '') + '</div></td>' + cells + '</tr>';
  }).join('');
  const head = days.map(d => '<th' + (d === todayISO() ? ' style="color:var(--brand)"' : '') + '>' + esc(fmtDate(d)) + '</th>').join('');
  const openShifts = DB.shifts.filter(s => !s.userId && s.date >= days[0] && s.date <= days[6]);
  return '<div class="spread"><div><h1>Schedule</h1><p class="muted">Week of ' + fmtDate(days[0]) + ' · ' + shifts.length + ' shifts · ' + num(weekTotal) + 'h · ' + published + ' published</p></div>' +
    '<div class="row"><button class="btn" data-act="week-prev">← Prev</button><button class="btn" data-act="week-this">This week</button><button class="btn" data-act="week-next">Next →</button></div></div>' +
    '<div class="row" style="margin:.75rem 0"><select data-act="filter-loc" style="max-width:220px"><option value="all">All locations</option>' + b.locations.map(l => '<option value="' + l.id + '"' + (schedLoc === l.id ? ' selected' : '') + '>' + esc(l.name) + '</option>').join('') + '</select>' +
    '<select data-act="filter-dept" style="max-width:220px"><option value="all">All departments</option>' + b.departments.map(d => '<option value="' + d.id + '"' + (schedDept === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('') + '</select>' +
    '<button class="btn btn-sm" data-act="copy-week">Copy last week</button><button class="btn btn-sm" data-act="save-template">Save as template</button>' +
    '<button class="btn btn-sm btn-primary" data-act="publish-week" data-start="' + days[0] + '">Publish week</button>' +
    '<button class="btn btn-sm" data-act="print-schedule">Print</button></div>' +
    (conflicts.size ? '<div class="banner bad">' + conflicts.size + ' shift(s) overlap for the same employee. Solid red outline.</div>' : '') +
    (openShifts.length ? '<div class="banner info">' + openShifts.length + ' open shift(s) this week waiting to be claimed.</div>' : '') +
    '<div class="schedwrap"><table class="sched"><thead><tr><th>Employee</th>' + head + '</tr></thead><tbody>' + (rows || '<tr><td colspan="8" class="empty">No employees match this filter.</td></tr>') + '</tbody></table></div>' +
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
  const s = shift || { id: '', userId: '', date: schedWeek || todayISO(), start: '09:00', end: '17:00', positionId: '', departmentId: '', locationId: b.locations[0]?.id || '', note: '', status: 'draft' };
  const staffOpts = bizUsers(true).sort((a, c) => fullName(a).localeCompare(fullName(c)));
  openModal(shift ? 'Edit shift' : 'New shift',
    '<form data-form="save-shift"><input type="hidden" name="id" value="' + esc(s.id) + '">' +
    '<div class="field"><label>Employee</label><select name="userId"><option value="">— Open shift (unassigned) —</option>' +
    staffOpts.map(u => '<option value="' + u.id + '"' + (s.userId === u.id ? ' selected' : '') + '>' + esc(fullName(u)) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label>Date</label><input type="date" name="date" value="' + esc(s.date) + '" required></div>' +
    '<div class="grid2"><div class="field"><label>Start</label><input type="time" name="start" value="' + esc(s.start) + '" required></div>' +
    '<div class="field"><label>End</label><input type="time" name="end" value="' + esc(s.end) + '" required></div></div>' +
    '<div class="grid2"><div class="field"><label>Position</label><select name="positionId"><option value="">—</option>' + b.positions.map(p => '<option value="' + p.id + '"' + (s.positionId === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label>Department</label><select name="departmentId"><option value="">—</option>' + b.departments.map(d => '<option value="' + d.id + '"' + (s.departmentId === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('') + '</select></div></div>' +
    '<div class="field"><label>Location</label><select name="locationId">' + b.locations.map(l => '<option value="' + l.id + '"' + (s.locationId === l.id ? ' selected' : '') + '>' + esc(l.name) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label>Notes / instructions</label><textarea name="note">' + esc(s.note || '') + '</textarea></div>' +
    '<div class="field"><label>Repeat weekly for</label><select name="repeat">' + [1, 2, 3, 4, 6, 8].map(n => '<option value="' + n + '">' + n + ' week(s)</option>').join('') + '</select></div>' +
    '<div class="row"><button class="btn btn-primary" type="submit">Save shift</button>' +
    (shift ? '<button class="btn btn-danger" type="button" data-act="del-shift" data-id="' + s.id + '">Delete</button>' : '') + '</form>');
}

/* ===================== my schedule ===================== */
function viewMySchedule() {
  const u = me(), t = todayISO();
  const mine = DB.shifts.filter(s => s.userId === u.id && s.date >= addDays(t, -7)).sort((a, c) => (a.date + a.start).localeCompare(c.date + c.start));
  const open = DB.shifts.filter(s => !s.userId && s.status === 'published' && s.date >= t).sort((a, c) => a.date.localeCompare(c.date));
  const byWeek = {};
  mine.forEach(s => { const w = startOfWeek(s.date, myBiz().settings.weekStart || 0); (byWeek[w] = byWeek[w] || []).push(s); });
  return '<h1>My schedule</h1><p class="muted">Shifts from the last week forward. Acknowledge each published shift.</p>' +
    (Object.keys(byWeek).length ? Object.keys(byWeek).sort().map(w => {
      const tot = byWeek[w].reduce((s, x) => s + hrsOf(x.start, x.end), 0);
      return '<div class="card" style="margin-bottom:1rem"><div class="spread"><h3>Week of ' + fmtDate(w) + '</h3><span class="muted">' + num(tot) + 'h</span></div><ul class="list">' +
        byWeek[w].map(s => '<li><div><strong>' + fmtDate(s.date) + ' · ' + s.start + '–' + s.end + '</strong><div class="muted">' + esc(posName(s.positionId)) + ' · ' + esc(locName(s.locationId)) + (s.note ? ' · ' + esc(s.note) : '') + '</div></div>' +
          '<div class="row">' + (s.status === 'published' ? (s.ack ? '<span class="pill pub">Seen</span>' : '<button class="btn btn-sm" data-act="ack-shift" data-id="' + s.id + '">Acknowledge</button>') : '<span class="pill draft">Draft</span>') +
          '<button class="btn btn-sm" data-act="offer-shift" data-id="' + s.id + '">Offer</button></div></li>').join('') + '</ul></div>';
    }).join('') : '<div class="card"><p class="muted">No shifts yet.</p></div>') +
    '<div class="card"><h3>Open shifts you can claim</h3>' + (open.length ? '<ul class="list">' + open.map(s => '<li><div><strong>' + fmtDate(s.date) + ' · ' + s.start + '–' + s.end + '</strong><div class="muted">' + esc(posName(s.positionId)) + ' · ' + esc(locName(s.locationId)) + '</div></div><button class="btn btn-sm btn-primary" data-act="claim-shift" data-id="' + s.id + '">Claim</button></li>').join('') + '</ul>' : '<p class="muted">No open shifts right now.</p>') + '</div>' +
    '<div class="row" style="margin-top:1rem"><button class="btn" data-act="print-schedule">Print my schedule</button></div>';
}

/* ===================== availability ===================== */
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function viewAvailability() {
  const u = me(), target = availTarget || u.id;
  const person = userById(target) || u;
  const avail = person.availability || [];
  const pend = person.availPending;
  const editable = person.id === u.id;
  const rows = DAYS.map((d, i) => {
    const a = avail.find(x => x.day === i) || { off: true, from: '09:00', to: '17:00' };
    return '<tr><td>' + d + '</td><td><label class="check"><input type="checkbox" name="on' + i + '"' + (a.off ? '' : ' checked') + (editable ? '' : ' disabled') + '> Available</label></td>' +
      '<td><input type="time" name="from' + i + '" value="' + a.from + '"' + (editable ? '' : ' disabled') + '></td>' +
      '<td><input type="time" name="to' + i + '" value="' + a.to + '"' + (editable ? '' : ' disabled') + '></td></tr>';
  }).join('');
  const staffSel = isManager() && can('manageEmployees') ? '<select data-act="avail-target" style="max-width:240px">' + bizUsers(true).map(x => '<option value="' + x.id + '"' + (x.id === person.id ? ' selected' : '') + '>' + esc(fullName(x)) + '</option>').join('') + '</select>' : '';
  return '<div class="spread"><div><h1>Availability</h1><p class="muted">' + (person.id === u.id ? 'Set the hours you can work each week.' : 'Availability for ' + esc(fullName(person))) + '</p></div>' + staffSel + '</div>' +
    (pend ? '<div class="banner warn">Pending change submitted ' + timeAgo(pend.at) + ' — awaiting manager approval.</div>' : '') +
    (person.preferredHours ? '<div class="banner info">Preferred weekly hours: ' + esc(person.preferredHours) + '</div>' : '') +
    '<div class="card"><form data-form="save-avail"><input type="hidden" name="uid" value="' + person.id + '"><div class="tablewrap"><table><thead><tr><th>Day</th><th>Status</th><th>From</th><th>To</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="field" style="margin-top:1rem"><label>Preferred weekly hours (optional)</label><input name="pref" type="number" min="0" max="60" value="' + esc(person.preferredHours || '') + '"' + (editable ? '' : ' disabled') + '></div>' +
    (editable ? '<button class="btn btn-primary">' + (person.id === u.id && u.role === 'employee' ? 'Submit for approval' : 'Save availability') + '</button>' : '') + '</form></div>' +
    (pend && isManager() ? '<div class="card" style="margin-top:1rem"><h3>Pending request</h3><p class="muted">Submitted ' + timeAgo(pend.at) + '</p><div class="row"><button class="btn btn-primary btn-sm" data-act="approve-avail" data-uid="' + person.id + '">Approve</button><button class="btn btn-sm" data-act="reject-avail" data-uid="' + person.id + '">Reject</button></div></div>' : '');
}
let availTarget = null;

/* ===================== time clock ===================== */
function viewClock() {
  const u = me(), t = todayISO();
  const mine = DB.timeEntries.filter(e => e.userId === u.id && e.date === t);
  const openEntry = mine.find(e => !e.out);
  const onBreak = openEntry && (openEntry.breaks || []).some(b => !b.out);
  const shift = DB.shifts.find(s => s.userId === u.id && s.date === t);
  const recent = DB.timeEntries.filter(e => e.userId === u.id).sort((a, c) => (c.date + (c.in || '')).localeCompare(a.date + (a.in || ''))).slice(0, 10);
  const total = mine.reduce((s, e) => s + entryHours(e), 0);
  return '<h1>Time clock</h1><p class="muted">' + fmtLong(t) + (shift ? ' · scheduled ' + shift.start + '–' + shift.end : ' · not scheduled today') + '</p>' +
    '<div class="card center"><div class="bigclock" id="liveclock">' + nowHHMM() + '</div>' +
    (openEntry ? (onBreak ? '<p class="pill draft">On break since ' + (openEntry.breaks.find(b => !b.out).in) + '</p>' : '<p class="pill pub">Clocked in at ' + openEntry.in + '</p>') : '<p class="muted">Not clocked in</p>') +
    '<div class="row" style="justify-content:center;margin-top:1rem">' +
    (!openEntry ? '<button class="btn btn-primary" data-act="clock-in">Clock in</button>' :
      (onBreak ? '<button class="btn btn-primary" data-act="break-end">End meal break</button><button class="btn btn-danger" data-act="clock-out">Clock out</button>'
        : '<button class="btn" data-act="break-start">Start meal break</button><button class="btn btn-danger" data-act="clock-out">Clock out</button>')) +
    '</div><p class="muted" style="margin-top:1rem">Hours today: <strong>' + num(total) + '</strong></p></div>' +
    '<div class="card" style="margin-top:1rem"><h3>Recent punches</h3>' + (recent.length ? '<div class="tablewrap"><table><thead><tr><th>Date</th><th>In</th><th>Out</th><th>Breaks</th><th>Hours</th></tr></thead><tbody>' +
      recent.map(e => '<tr><td>' + fmtDate(e.date) + '</td><td>' + (e.in || '—') + '</td><td>' + (e.out || '<span class="pill bad">Missing</span>') + '</td><td>' + (e.breaks || []).map(b => (b.in || '') + '–' + (b.out || '')).join(', ') + '</td><td>' + num(entryHours(e)) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">No punches yet.</p>') + '</div>';
}

/* ===================== timesheets ===================== */
let tsFrom = null, tsTo = null, tsUser = 'all';
function viewTimesheets() {
  const b = myBiz(), u = me(), t = todayISO();
  if (!tsFrom) { tsFrom = addDays(startOfWeek(t, b.settings.weekStart || 0), -7); tsTo = addDays(tsFrom, 6); }
  const scopeUsers = u.role === 'employee' ? [u] : (tsUser === 'all' ? bizUsers(true) : bizUsers(true).filter(x => x.id === tsUser));
  let rows = '', grand = 0;
  scopeUsers.forEach(person => {
    DB.timeEntries.filter(e => e.userId === person.id && e.date >= tsFrom && e.date <= tsTo).sort((a, c) => a.date.localeCompare(c.date)).forEach(e => {
      const h = entryHours(e); grand += h;
      const sch = DB.shifts.find(s => s.userId === person.id && s.date === e.date);
      rows += '<tr><td>' + esc(fullName(person)) + '</td><td>' + esc(person.empNo || '') + '</td><td>' + fmtDate(e.date) + '</td><td>' + (sch ? sch.start + '–' + sch.end : '—') + '</td><td>' + (e.in || '—') + '</td><td>' + (e.out || '—') + '</td><td>' + (e.breaks || []).map(x => (x.in || '') + '–' + (x.out || '')).join(', ') + '</td><td>' + num(h) + '</td>' +
        '<td>' + (e.approved ? '<span class="pill pub">Approved</span>' : '<span class="pill draft">Pending</span>') + '</td>' +
        (u.role === 'employee' ? '<td><button class="btn btn-sm" data-act="report-hours" data-id="' + e.id + '">Report</button></td>' :
          '<td class="row"><button class="btn btn-sm" data-act="edit-entry" data-id="' + e.id + '">Edit</button>' + (e.approved ? '' : '<button class="btn btn-sm btn-primary" data-act="approve-entry" data-id="' + e.id + '">Approve</button>') + '</td>') + '</tr>';
    });
  });
  const p = payrollFor; // alias
  return '<div class="spread"><div><h1>' + (u.role === 'employee' ? 'My timesheet' : 'Timesheets') + '</h1><p class="muted">' + fmtDate(tsFrom) + ' – ' + fmtDate(tsTo) + '</p></div>' +
    '<div class="row no-print"><input type="date" data-act="ts-from" value="' + tsFrom + '"><input type="date" data-act="ts-to" value="' + tsTo + '">' +
    (u.role !== 'employee' ? '<select data-act="ts-user" style="max-width:200px"><option value="all">All employees</option>' + bizUsers(true).map(x => '<option value="' + x.id + '"' + (tsUser === x.id ? ' selected' : '') + '>' + esc(fullName(x)) + '</option>').join('') + '</select>' : '') +
    '<button class="btn btn-sm" data-act="ts-csv">CSV</button><button class="btn btn-sm" data-act="ts-print">Print</button></div></div>' +
    '<div class="card" id="ts-print"><div class="spread"><h2>' + esc(b.name) + ' — Timesheet</h2><span class="muted">' + fmtDate(tsFrom) + ' – ' + fmtDate(tsTo) + '</span></div>' +
    '<div class="tablewrap" style="margin-top:.75rem"><table><thead><tr><th>Employee</th><th>ID</th><th>Date</th><th>Scheduled</th><th>In</th><th>Out</th><th>Breaks</th><th>Hours</th><th>Status</th><th class="no-print">Actions</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="10" class="empty">No entries in this range.</td></tr>') + '</tbody><tfoot><tr><th colspan="7">Total hours</th><th colspan="3">' + num(grand) + '</th></tr></tfoot></table></div></div>';
}

/* ===================== payroll ===================== */
let prFrom = null, prTo = null;
function viewPayroll() {
  const b = myBiz(), t = todayISO();
  if (!prFrom) { prFrom = addDays(startOfWeek(t, b.settings.weekStart || 0), -7); prTo = addDays(prFrom, 6); }
  let rows = '', tReg = 0, tOt = 0, tDt = 0, tGross = 0;
  bizUsers(true).forEach(person => {
    const p = payrollFor(person.id, prFrom, prTo);
    if (!p.total) return;
    tReg += p.reg; tOt += p.ot; tDt += p.dt; tGross += p.gross;
    rows += '<tr><td>' + esc(fullName(person)) + '</td><td>' + esc(person.empNo || '') + '</td><td>' + money(p.rate) + '</td><td>' + num(p.reg) + '</td><td>' + num(p.ot) + '</td><td>' + num(p.dt) + '</td><td>' + money(p.gross) + '</td></tr>';
  });
  const missing = DB.timeEntries.filter(e => e.date >= prFrom && e.date <= prTo && !e.out);
  const unapproved = DB.timeEntries.filter(e => e.date >= prFrom && e.date <= prTo && e.out && !e.approved);
  return '<div class="spread"><div><h1>Payroll preparation</h1><p class="muted">Estimated gross wages · ' + fmtDate(prFrom) + ' – ' + fmtDate(prTo) + '</p></div>' +
    '<div class="row no-print"><input type="date" data-act="pr-from" value="' + prFrom + '"><input type="date" data-act="pr-to" value="' + prTo + '"><button class="btn btn-sm" data-act="pr-csv">Export CSV</button><button class="btn btn-sm" data-act="pr-print">Print</button></div></div>' +
    (missing.length ? '<div class="banner bad">' + missing.length + ' missing clock-out(s) in this range.</div>' : '') +
    (unapproved.length ? '<div class="banner warn">' + unapproved.length + ' unapproved time entr(ies). <a href="#/timesheets">Approve</a></div>' : '') +
    '<div class="card" id="pr-print"><div class="tablewrap"><table><thead><tr><th>Employee</th><th>ID</th><th>Rate</th><th>Regular h</th><th>OT h</th><th>Double h</th><th>Est. gross</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="7" class="empty">No hours recorded.</td></tr>') + '</tbody><tfoot><tr><th colspan="3">Totals</th><th>' + num(tReg) + '</th><th>' + num(tOt) + '</th><th>' + num(tDt) + '</th><th>' + money(tGross) + '</th></tr></tfoot></table></div>' +
    '<p class="muted" style="margin-top:.75rem;font-size:.8rem">Estimates only. OT applied after 8h/day and 40h/week; double time after 12h/day. Verify against your state rules before running payroll.</p></div>';
}

/* ===================== employees ===================== */
function viewEmployees() {
  const list = bizUsers(true).sort((a, c) => fullName(a).localeCompare(fullName(c)));
  const inactive = bizUsers(false).filter(x => !x.active);
  return '<div class="spread"><div><h1>Employees</h1><p class="muted">' + list.length + ' active · ' + inactive.length + ' inactive</p></div>' +
    '<button class="btn btn-primary" data-act="new-employee">Add employee</button></div>' +
    '<div class="tablewrap" style="margin-top:1rem"><table><thead><tr><th>Name</th><th>ID</th><th>Title</th><th>Dept</th><th>Type</th><th>Rate</th><th>Contact</th><th></th></tr></thead><tbody>' +
    (list.map(u => '<tr><td><div class="row"><span class="avatar">' + (u.avatar ? '<img src="' + u.avatar + '" style="width:100%;height:100%;border-radius:50%;object-fit:cover" alt="">' : initials(u)) + '</span><strong>' + esc(fullName(u)) + '</strong></div></td>' +
      '<td>' + esc(u.empNo || '—') + '</td><td>' + esc(u.jobTitle || '—') + '</td><td>' + esc(deptName(u.departmentId)) + '</td><td>' + esc(u.employmentType || '—') + '</td>' +
      '<td>' + (can('viewPayroll') ? money(u.payRate) : '•••') + '</td><td>' + esc(u.email) + '<div class="muted">' + esc(u.phone || '') + '</div></td>' +
      '<td class="row"><button class="btn btn-sm" data-act="edit-employee" data-id="' + u.id + '">Edit</button><button class="btn btn-sm" data-act="goto" data-href="#/availability" data-uid="' + u.id + '">Avail</button>' +
      '<button class="btn btn-sm" data-act="deactivate" data-id="' + u.id + '">Deactivate</button></td></tr>').join('') || '<tr><td colspan="8" class="empty">No employees yet.</td></tr>') +
    '</tbody></table></div>' +
    (inactive.length ? '<h2 style="margin-top:1.5rem">Inactive</h2><div class="tablewrap"><table><thead><tr><th>Name</th><th>ID</th><th>Title</th><th></th></tr></thead><tbody>' +
      inactive.map(u => '<tr><td>' + esc(fullName(u)) + '</td><td>' + esc(u.empNo || '') + '</td><td>' + esc(u.jobTitle || '') + '</td><td><button class="btn btn-sm" data-act="reactivate" data-id="' + u.id + '">Reactivate</button></td></tr>').join('') + '</tbody></table></div>' : '');
}
function employeeModal(user) {
  const b = myBiz(), u = user || {};
  const isNew = !user;
  openModal(isNew ? 'Add employee' : 'Edit ' + fullName(user), '<form data-form="save-employee"><input type="hidden" name="id" value="' + esc(u.id || '') + '">' +
    '<div class="grid2"><div class="field"><label>First name</label><input name="firstName" value="' + esc(u.firstName || '') + '" required></div>' +
    '<div class="field"><label>Last name</label><input name="lastName" value="' + esc(u.lastName || '') + '" required></div></div>' +
    '<div class="field"><label>Email (login)</label><input type="email" name="email" value="' + esc(u.email || '') + '" required></div>' +
    '<div class="field"><label>Phone</label><input name="phone" value="' + esc(u.phone || '') + '"></div>' +
    '<div class="grid2"><div class="field"><label>Employee ID</label><input name="empNo" value="' + esc(u.empNo || '') + '"></div>' +
    '<div class="field"><label>Job title</label><input name="jobTitle" value="' + esc(u.jobTitle || '') + '"></div></div>' +
    '<div class="grid2"><div class="field"><label>Department</label><select name="departmentId"><option value="">—</option>' + b.departments.map(d => '<option value="' + d.id + '"' + (u.departmentId === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label>Employment type</label><select name="employmentType">' + ['Full-time', 'Part-time', 'Temporary', 'Seasonal'].map(x => '<option' + (u.employmentType === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div></div>' +
    '<div class="grid2"><div class="field"><label>Hire date</label><input type="date" name="hireDate" value="' + esc(u.hireDate || todayISO()) + '"></div>' +
    '<div class="field"><label>Hourly rate</label><input type="number" step="0.01" min="0" name="payRate" value="' + esc(u.payRate || '') + '"></div></div>' +
    '<div class="grid2"><div class="field"><label>Birthday</label><input type="date" name="dob" value="' + esc(u.dob || '') + '"></div>' +
    '<div class="field"><label>Anniversary</label><input type="date" name="anniversary" value="' + esc(u.anniversary || '') + '"></div></div>' +
    '<div class="field"><label>Role</label><select name="role"><option value="employee"' + (u.role === 'employee' ? ' selected' : '') + '>Employee</option><option value="manager"' + (u.role === 'manager' ? ' selected' : '') + '>Manager</option></select></div>' +
    (isNew ? '<div class="field"><label>Temp password</label><input name="password" value="Welcome123"><div class="hint">Share with the employee; they can change it in My Account.</div></div>' : '') +
    '<div class="field"><label>Certifications (one per line: Name | YYYY-MM-DD)</label><textarea name="certs">' + esc((u.certifications || []).map(c => c.name + ' | ' + c.expires).join('\n')) + '</textarea></div>' +
    '<div class="field"><label>Photo</label><input type="file" accept="image/*" data-act="photo-pick"><input type="hidden" name="avatar" value="' + esc(u.avatar || '') + '"></div>' +
    '<button class="btn btn-primary">Save employee</button></form>');
}

/* ===================== time off ===================== */
function viewTimeOff() {
  const u = me(), mgr = isManager() && can('approveTimeOff');
  const list = DB.timeOff.filter(r => u.role === 'employee' ? r.userId === u.id : true).sort((a, c) => c.startDate.localeCompare(a.startDate));
  const bal = u.timeOffBalance || { vacation: 0, sick: 0 };
  return '<div class="spread"><div><h1>Time off</h1><p class="muted">' + (mgr ? 'Approve or reject requests.' : 'Request vacation, sick, personal, or unpaid time.') + '</p></div>' +
    '<button class="btn btn-primary" data-act="new-timeoff">Request time off</button></div>' +
    (u.role === 'employee' ? '<div class="grid2" style="margin:1rem 0"><div class="stat"><div class="k">Vacation balance</div><div class="v">' + num(bal.vacation || 0) + ' d</div></div><div class="stat"><div class="k">Sick balance</div><div class="v">' + num(bal.sick || 0) + ' d</div></div></div>' : '') +
    (myBiz().blackoutDates.length ? '<div class="banner warn">Blackout dates: ' + myBiz().blackoutDates.map(fmtDate).join(', ') + '</div>' : '') +
    '<div class="tablewrap"><table><thead><tr><th>Employee</th><th>Type</th><th>Dates</th><th>Note</th><th>Status</th><th></th></tr></thead><tbody>' +
    (list.map(r => '<tr><td>' + esc(fullName(userById(r.userId))) + '</td><td>' + esc(r.type) + '</td><td>' + fmtDate(r.startDate) + (r.endDate !== r.startDate ? ' – ' + fmtDate(r.endDate) : '') + (r.partial ? ' (' + esc(r.partial) + ')' : '') + '</td><td>' + esc(r.note || '') + '</td>' +
      '<td><span class="pill ' + (r.status === 'approved' ? 'pub' : r.status === 'rejected' ? 'bad' : 'draft') + '">' + r.status + '</span></td>' +
      '<td>' + (mgr && r.status === 'pending' ? '<button class="btn btn-sm btn-primary" data-act="decide-off" data-id="' + r.id + '" data-yes="1">Approve</button> <button class="btn btn-sm" data-act="decide-off" data-id="' + r.id + '" data-yes="0">Reject</button>' : '') + '</td></tr>').join('') || '<tr><td colspan="6" class="empty">No requests.</td></tr>') +
    '</tbody></table></div>';
}

/* ===================== swaps ===================== */
function viewSwaps() {
  const u = me(), mgr = isManager() && can('editSchedule');
  const list = DB.swaps.filter(s => u.role === 'employee' ? (s.fromUserId === u.id || s.toUserId === u.id) : true).sort((a, c) => c.createdAt.localeCompare(a.createdAt));
  return '<div class="spread"><div><h1>Shift swaps</h1><p class="muted">Offers, claims, and approvals.</p></div>' +
    (mgr ? '<button class="btn" data-act="new-open-shift">Post open shift</button>' : '') + '</div>' +
    '<div class="tablewrap"><table><thead><tr><th>Shift</th><th>From</th><th>To</th><th>Status</th><th></th></tr></thead><tbody>' +
    (list.map(s => {
      const sh = DB.shifts.find(x => x.id === s.shiftId);
      let actions = '';
      if (u.role === 'employee' && s.toUserId === u.id && s.status === 'offered') actions = '<button class="btn btn-sm btn-primary" data-act="swap-respond" data-id="' + s.id + '" data-yes="1">Accept</button> <button class="btn btn-sm" data-act="swap-respond" data-id="' + s.id + '" data-yes="0">Decline</button>';
      if (mgr && s.status === 'peer_accepted') actions = '<button class="btn btn-sm btn-primary" data-act="swap-decide" data-id="' + s.id + '" data-yes="1">Approve</button> <button class="btn btn-sm" data-act="swap-decide" data-id="' + s.id + '" data-yes="0">Reject</button>';
      return '<tr><td>' + (sh ? fmtDate(sh.date) + ' ' + sh.start + '–' + sh.end : 'removed') + '</td><td>' + esc(fullName(userById(s.fromUserId))) + '</td><td>' + esc(s.toUserId ? fullName(userById(s.toUserId)) : 'open') + '</td>' +
        '<td><span class="pill ' + (s.status === 'done' ? 'pub' : s.status === 'rejected' ? 'bad' : 'draft') + '">' + s.status.replace('_', ' ') + '</span></td><td>' + actions + '</td></tr>';
    }).join('') || '<tr><td colspan="5" class="empty">No swap activity.</td></tr>') + '</tbody></table></div>';
}

/* ===================== announcements / messages / notifications ===================== */
function announcementList(limit) {
  const u = me();
  const list = DB.announcements.filter(a => a.scope === 'all' || (a.scope === 'dept' && a.targetId === u.departmentId) || (a.scope === 'user' && a.targetId === u.id))
    .sort((a, c) => c.createdAt.localeCompare(a.createdAt));
  const shown = limit ? list.slice(0, 3) : list;
  if (!shown.length) return '<p class="muted">No announcements.</p>';
  return '<ul class="list">' + shown.map(a => '<li><div><strong>' + esc(a.title) + '</strong><div class="muted" style="font-size:.85rem">' + esc(a.body) + '</div>' +
    '<small>' + timeAgo(a.createdAt) + ' · ' + (a.scope === 'all' ? 'Everyone' : a.scope === 'dept' ? esc(deptName(a.targetId)) : 'Direct') + ' · read by ' + (a.readBy || []).length + '</small></div>' +
    ((a.readBy || []).includes(u.id) ? '' : '<button class="btn btn-sm" data-act="read-ann" data-id="' + a.id + '">Mark read</button>') + '</li>').join('') + '</ul>';
}
function viewAnnouncements() {
  const b = myBiz();
  return '<div class="spread"><div><h1>Announcements</h1><p class="muted">Company-wide and department notices.</p></div>' +
    (can('sendAnnouncements') ? '<button class="btn btn-primary" data-act="new-announcement">New announcement</button>' : '') + '</div>' +
    '<div class="card" style="margin-top:1rem">' + announcementList(false) + '</div>';
}
function viewMessages() {
  const u = me();
  const partners = bizUsers(true).filter(x => x.id !== u.id);
  const peerId = msgPeer || (partners[0] && partners[0].id);
  const thread = DB.messages.filter(m => (m.fromUserId === u.id && m.toUserId === peerId) || (m.fromUserId === peerId && m.toUserId === u.id))
    .sort((a, c) => a.at.localeCompare(c.at));
  DB.messages.filter(m => m.toUserId === u.id && !m.read).forEach(m => m.read = true);
  return '<h1>Messages</h1><div class="grid2" style="align-items:start">' +
    '<div class="card"><label>Conversation with</label><select data-act="msg-peer">' + partners.map(p => '<option value="' + p.id + '"' + (p.id === peerId ? ' selected' : '') + '>' + esc(fullName(p)) + '</option>').join('') + '</select>' +
    '<div class="thread" id="thread">' + (thread.map(m => '<div class="msg' + (m.fromUserId === u.id ? ' mine' : '') + '">' + esc(m.body) + '<div><small>' + timeAgo(m.at) + '</small></div></div>').join('') || '<p class="muted">No messages yet.</p>') + '</div>' +
    '<form data-form="send-msg"><input type="hidden" name="to" value="' + peerId + '"><div class="row" style="margin-top:.5rem"><input name="body" placeholder="Write a message…" required><button class="btn btn-primary">Send</button></div></form></div>' +
    '<div class="card"><h3>Team</h3><ul class="list">' + partners.map(p => '<li><div><strong>' + esc(fullName(p)) + '</strong><div class="muted">' + esc(p.jobTitle || p.role) + '</div></div><button class="btn btn-sm" data-act="msg-open" data-id="' + p.id + '">Open</button></li>').join('') + '</ul></div></div>';
}
let msgPeer = null;
function viewNotifications() {
  const u = me();
  const list = DB.notifications.filter(n => n.userId === u.id).sort((a, c) => c.at.localeCompare(a.at));
  return '<div class="spread"><div><h1>Notifications</h1><p class="muted">' + unreadCount() + ' unread</p></div>' +
    '<div class="row"><button class="btn btn-sm" data-act="read-all">Mark all read</button><button class="btn btn-sm" data-act="clear-notifs">Clear</button></div></div>' +
    '<ul class="list" style="margin-top:1rem">' + (list.map(n => '<li style="' + (n.read ? 'opacity:.65' : '') + '"><div><div>' + esc(n.text) + '</div><small>' + timeAgo(n.at) + '</small></div>' +
      (n.read ? '' : '<button class="btn btn-sm" data-act="read-notif" data-id="' + n.id + '">Mark read</button>') + '</li>').join('') || '<li class="empty">Nothing yet.</li>') + '</ul>';
}

/* ===================== structure / settings / billing / audit / account ===================== */
function viewStructure() {
  const b = myBiz();
  const block = (title, arr, kind, extra) => '<div class="card"><h3>' + title + '</h3>' + extra +
    '<ul class="list">' + (arr.map(x => '<li><span>' + esc(x.name) + (x.minStaff ? ' <small>min ' + x.minStaff + '</small>' : '') + '</span><button class="btn btn-sm" data-act="del-struct" data-kind="' + kind + '" data-id="' + x.id + '">Delete</button></li>').join('') || '<li class="muted">None yet.</li>') + '</ul>' +
    '<form data-form="add-struct" style="margin-top:.75rem"><input type="hidden" name="kind" value="' + kind + '"><div class="row"><input name="name" placeholder="New ' + kind + '" required><button class="btn btn-sm">Add</button></div></form></div>';
  return '<h1>Departments, positions &amp; locations</h1><p class="muted">Structure your business. Minimum staffing flags understaffed days.</p>' +
    '<div class="grid2" style="margin-top:1rem">' +
    block('Departments', b.departments, 'department', '<form data-form="add-struct"><input type="hidden" name="kind" value="department-min"><div class="row"><input name="name" placeholder="Name"><input name="min" type="number" min="0" placeholder="Min staff" style="max-width:110px"><button class="btn btn-sm">Add</button></div></form>') +
    block('Positions', b.positions, 'position', '') + block('Locations', b.locations, 'location', '') + '</div>' +
    '<div class="card" style="margin-top:1rem"><h3>Blackout dates (no time off)</h3><form data-form="add-blackout"><div class="row"><input type="date" name="date" required><input name="label" placeholder="Label (optional)"><button class="btn btn-sm">Add</button></div></form>' +
    '<ul class="list" style="margin-top:.5rem">' + (b.blackoutDates.map(d => '<li><span>' + fmtDate(d) + '</span><button class="btn btn-sm" data-act="del-blackout" data-id="' + d + '">Remove</button></li>').join('') || '<li class="muted">None.</li>') + '</ul></div>';
}
function viewSettings() {
  const b = myBiz(), s = b.settings;
  return '<h1>Business settings</h1><p class="muted">Applies to schedules, overtime, and reports.</p>' +
    '<form data-form="save-biz"><div class="card"><h3>Business profile</h3><div class="grid2">' +
    '<div class="field"><label>Business name</label><input name="name" value="' + esc(b.name) + '" required></div>' +
    '<div class="field"><label>Phone</label><input name="phone" value="' + esc(b.phone || '') + '"></div></div>' +
    '<div class="field"><label>Address</label><input name="address" value="' + esc(b.address || '') + '"></div>' +
    '<div class="field"><label>Business email</label><input type="email" name="email" value="' + esc(b.email || '') + '"></div>' +
    '<div class="field"><label>Logo</label><input type="file" accept="image/*" data-act="logo-pick"><input type="hidden" name="logo" value="' + esc(b.logo || '') + '">' + (b.logo ? '<img src="' + b.logo + '" style="height:48px;margin-top:.5rem;border-radius:8px" alt="">' : '') + '</div></div>' +
    '<div class="card" style="margin-top:1rem"><h3>Rules</h3><div class="grid2">' +
    '<div class="field"><label>Time zone</label><input name="timezone" value="' + esc(s.timezone) + '"></div>' +
    '<div class="field"><label>First day of week</label><select name="weekStart">' + DAYS.map((d, i) => '<option value="' + i + '"' + (s.weekStart === i ? ' selected' : '') + '>' + d + '</option>').join('') + '</select></div>' +
    '<div class="field"><label>Pay period</label><select name="payPeriod">' + ['Weekly', 'Bi-weekly', 'Semi-monthly', 'Monthly'].map(x => '<option' + (s.payPeriod === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>' +
    '<div class="field"><label>Overtime warning (hours/week)</label><input type="number" name="otWarn" value="' + s.otWarn + '" min="0" max="60"></div>' +
    '<div class="field"><label>Required meal break after (hours)</label><input type="number" name="mealAfter" value="' + s.mealAfter + '" min="0" max="12"></div>' +
    '<div class="field"><label>Meal break length (minutes)</label><input type="number" name="mealLength" value="' + s.mealLength + '" min="0" max="120"></div></div>' +
    '<div class="field"><label>Operating hours</label><input name="hours" value="' + esc(s.hours) + '"></div>' +
    '<label class="check"><input type="checkbox" name="emailNotifs"' + (s.emailNotifs ? ' checked' : '') + '> Email notifications (in-app inbox always on)</label>' +
    '<label class="check"><input type="checkbox" name="requireAck"' + (s.requireAck ? ' checked' : '') + '> Require employees to acknowledge schedules</label>' +
    '<div style="margin-top:1rem"><button class="btn btn-primary">Save settings</button></div></div></form>' +
    (me().role === 'owner' ? '<div class="card" style="margin-top:1rem"><h3>Manager permissions</h3>' +
      bizUsers(true).filter(x => x.role === 'manager').map(m => '<div style="margin-bottom:.75rem"><strong>' + esc(fullName(m)) + '</strong><div class="row" style="margin-top:.35rem">' +
        ALL_PERMS.map(p => '<label class="check" style="font-size:.82rem"><input type="checkbox" data-act="perm-toggle" data-uid="' + m.id + '" data-perm="' + p + '"' + (m.perms && m.perms[p] ? ' checked' : '') + '> ' + PERM_LABEL[p] + '</label>').join('') + '</div></div>').join('') || '<p class="muted">No managers yet.</p>') + '</div>' : '') +
    '<div class="card" style="margin-top:1rem"><h3>Backup</h3><p class="muted" style="font-size:.85rem">Download a full JSON copy of your data. Import restores it.</p>' +
    '<div class="row"><button class="btn btn-sm" data-act="export-all">Export backup</button><label class="btn btn-sm" style="margin:0">Import backup<input type="file" accept="application/json" data-act="import-all" hidden></label></div></div>';
}
function viewBilling() {
  const b = myBiz(), sub = b.subscription;
  const trialLeft = sub.trialEnds ? Math.max(0, Math.ceil((parseISO(sub.trialEnds) - new Date()) / 86400000)) : 0;
  return '<h1>Billing</h1><p class="muted">$19/month per business.</p>' +
    '<div class="card"><div class="spread"><div><div class="k muted" style="font-size:.75rem;font-weight:800;text-transform:uppercase">Status</div>' +
    '<h2 style="margin:.25rem 0">' + (sub.status === 'active' ? 'Active — $19/mo' : sub.status === 'trial' ? 'Free trial — ' + trialLeft + ' day(s) left' : 'Canceled') + '</h2></div>' +
    '<div class="row">' + (sub.status === 'active' ? '<button class="btn" data-act="cancel-sub">Cancel</button>' : '<button class="btn btn-primary" data-act="activate-sub">' + (sub.status === 'trial' ? 'Start subscription' : 'Reactivate') + '</button>') + '</div></div>' +
    (sub.nextCharge ? '<p class="muted">Next charge ' + fmtDate(sub.nextCharge) + '</p>' : '') + '</div>' +
    '<div class="card" style="margin-top:1rem"><h3>Payment method</h3><form data-form="save-card"><div class="grid2">' +
    '<div class="field"><label>Cardholder</label><input name="cardName" value="' + esc(sub.cardName || '') + '"></div>' +
    '<div class="field"><label>Card number</label><input name="cardNum" value="' + esc(sub.cardNum || '') + '" placeholder="4242 4242 4242 4242"></div>' +
    '<div class="field"><label>Expiry</label><input name="cardExp" value="' + esc(sub.cardExp || '') + '" placeholder="MM/YY"></div>' +
    '<div class="field"><label>CVC</label><input name="cardCvc" value="' + esc(sub.cardCvc || '') + '" placeholder="123"></div></div>' +
    '<button class="btn btn-primary btn-sm">Save card</button><p class="muted" style="font-size:.78rem;margin-top:.5rem">Simulated until you connect a payment provider. Nothing is charged.</p></form></div>' +
    '<div class="card" style="margin-top:1rem"><h3>Receipts</h3><ul class="list">' + (sub.history.map(h => '<li><span>' + fmtDate(h.date) + ' — ' + money(h.amount) + '</span><span class="pill ' + (h.status === 'paid' ? 'pub' : 'bad') + '">' + h.status + '</span></li>').join('') || '<li class="muted">No receipts.</li>') + '</ul></div>';
}
function viewAudit() {
  const b = myBiz();
  const list = DB.audit.filter(a => a.businessId === b.id).sort((a, c) => c.at.localeCompare(a.at)).slice(0, 300);
  return '<h1>Activity log</h1><p class="muted">Recent changes to schedules, time records, and settings.</p>' +
    '<div class="tablewrap" style="margin-top:1rem"><table><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Detail</th></tr></thead><tbody>' +
    (list.map(a => '<tr><td>' + new Date(a.at).toLocaleString() + '</td><td>' + esc(fullName(userById(a.userId))) + '</td><td>' + esc(a.action) + '</td><td>' + esc(a.detail) + '</td></tr>').join('') || '<tr><td colspan="4" class="empty">No activity.</td></tr>') +
    '</tbody></table></div>';
}
function viewAccount() {
  const u = me();
  return '<h1>My account</h1><div class="grid2"><div class="card"><h3>Profile</h3><form data-form="save-me">' +
    '<div class="field"><label>First name</label><input name="firstName" value="' + esc(u.firstName) + '" required></div>' +
    '<div class="field"><label>Last name</label><input name="lastName" value="' + esc(u.lastName) + '" required></div>' +
    '<div class="field"><label>Email</label><input type="email" name="email" value="' + esc(u.email) + '" required></div>' +
    '<div class="field"><label>Phone</label><input name="phone" value="' + esc(u.phone || '') + '"></div>' +
    '<button class="btn btn-primary btn-sm">Save profile</button></form></div>' +
    '<div class="card"><h3>Password</h3><form data-form="change-pw">' +
    '<div class="field"><label>Current password</label><input type="password" name="current" required></div>' +
    '<div class="field"><label>New password</label><input type="password" name="next" minlength="8" required></div>' +
    '<button class="btn btn-primary btn-sm">Update password</button></form>' +
    '<hr style="border:0;border-top:1px solid var(--line);margin:1rem 0"><h3>Appearance</h3>' +
    '<button class="btn btn-sm" data-act="toggle-theme">Toggle dark mode</button></div></div>' +
    '<div class="card" style="margin-top:1rem"><h3>Recovery code</h3><p class="muted" style="font-size:.85rem">Write this down. It is the only way back in if you forget your password (no email server).</p>' +
    '<div class="row"><code style="font-size:1rem">' + esc(u.recovery || '—') + '</code><button class="btn btn-sm" data-act="new-recovery">Regenerate</button></div></div>';
}

/* ===================== reports ===================== */
function viewReports() {
  const b = myBiz(), t = todayISO(), ws = startOfWeek(t, b.settings.weekStart || 0);
  const from = repFrom || addDays(ws, -21), to = repTo || ws;
  const staff = bizUsers(true);
  const entries = DB.timeEntries.filter(e => e.date >= from && e.date <= to);
  const shifts = DB.shifts.filter(s => s.date >= from && s.date <= to);
  const actual = entries.reduce((s, e) => s + entryHours(e), 0);
  const scheduled = shifts.reduce((s, x) => s + hrsOf(x.start, x.end), 0);
  const late = entries.filter(e => { const sh = DB.shifts.find(x => x.userId === e.userId && x.date === e.date); return sh && toMin(e.in) > toMin(sh.start) + 5; }).length;
  const otHours = staff.reduce((s, u) => s + payrollFor(u.id, from, to).ot, 0);
  const unfilled = shifts.filter(s => !s.userId).length;
  const deptRows = b.departments.map(d => {
    const list = staff.filter(u => u.departmentId === d.id);
    const h = entries.filter(e => list.some(u => u.id === e.userId)).reduce((s, e) => s + entryHours(e), 0);
    return '<tr><td>' + esc(d.name) + '</td><td>' + list.length + '</td><td>' + num(h) + '</td></tr>';
  }).join('');
  return '<div class="spread"><div><h1>Reports</h1><p class="muted">' + fmtDate(from) + ' – ' + fmtDate(to) + '</p></div>' +
    '<div class="row no-print"><input type="date" data-act="rep-from" value="' + from + '"><input type="date" data-act="rep-to" value="' + to + '"><button class="btn btn-sm" data-act="rep-csv">CSV</button><button class="btn btn-sm" data-act="rep-print">Print</button></div></div>' +
    '<div class="grid2" id="rep-print" style="margin:1rem 0">' +
    '<div class="stat"><div class="k">Employees</div><div class="v">' + staff.length + '</div></div>' +
    '<div class="stat"><div class="k">Scheduled hours</div><div class="v">' + num(scheduled) + '</div></div>' +
    '<div class="stat"><div class="k">Actual hours</div><div class="v">' + num(actual) + '</div></div>' +
    '<div class="stat"><div class="k">Overtime hours</div><div class="v' + (otHours ? ' warn' : '') + '">' + num(otHours) + '</div></div>' +
    '<div class="stat"><div class="k">Late arrivals</div><div class="v">' + late + '</div></div>' +
    '<div class="stat"><div class="k">Unfilled shifts</div><div class="v">' + unfilled + '</div></div></div>' +
    '<div class="grid2"><div class="card"><h3>By department</h3><div class="tablewrap"><table><thead><tr><th>Department</th><th>Staff</th><th>Hours</th></tr></thead><tbody>' + (deptRows || '<tr><td colspan="3" class="empty">No departments.</td></tr>') + '</tbody></table></div></div>' +
    '<div class="card"><h3>Estimated labor cost</h3><p style="font-size:1.6rem;font-weight:800">' + money(staff.reduce((s, u) => s + payrollFor(u.id, from, to).gross, 0)) + '</p><p class="muted">Scheduled vs actual: ' + num(scheduled) + 'h / ' + num(actual) + 'h</p></div></div>';
}
let repFrom = null, repTo = null;

/* ===================== routes ===================== */
route(/^#\/dashboard$/, ['owner', 'manager', 'employee'], viewDashboard);
route(/^#\/schedule$/, ['owner', 'manager'], viewSchedule);
route(/^#\/my-schedule$/, ['owner', 'manager', 'employee'], viewMySchedule);
route(/^#\/availability$/, ['owner', 'manager', 'employee'], viewAvailability);
route(/^#\/clock$/, ['owner', 'manager', 'employee'], viewClock);
route(/^#\/timesheets$/, ['owner', 'manager', 'employee'], viewTimesheets);
route(/^#\/payroll$/, ['owner', 'manager'], viewPayroll);
route(/^#\/employees$/, ['owner', 'manager'], viewEmployees);
route(/^#\/timeoff$/, ['owner', 'manager', 'employee'], viewTimeOff);
route(/^#\/swaps$/, ['owner', 'manager', 'employee'], viewSwaps);
route(/^#\/announcements$/, ['owner', 'manager', 'employee'], viewAnnouncements);
route(/^#\/messages$/, ['owner', 'manager', 'employee'], viewMessages);
route(/^#\/notifications$/, ['owner', 'manager', 'employee'], viewNotifications);
route(/^#\/structure$/, ['owner', 'manager'], viewStructure);
route(/^#\/settings$/, ['owner', 'manager'], viewSettings);
route(/^#\/billing$/, ['owner', 'manager'], viewBilling);
route(/^#\/audit$/, ['owner', 'manager'], viewAudit);
route(/^#\/account$/, ['owner', 'manager', 'employee'], viewAccount);
route(/^#\/reports$/, ['owner', 'manager'], viewReports);

/* ===================== actions ===================== */
const actions = {
  'close-modal': closeModal,
  'toggle-nav': () => $('#sidebar')?.classList.toggle('open'),
  'goto': el => {
    if (el.dataset.uid) availTarget = el.dataset.uid;
    go(el.dataset.href);
  },
  'logout': () => {
    localStorage.removeItem(SES_KEY); SESSION = null; go('#/login'); render();
  },
  'forgot': () => {
    const code = prompt('Enter your recovery code:');
    if (!code) return;
    const u = DB.users.find(x => x.recovery === code.trim());
    if (!u) return toast('Code not found.', 'bad');
    const pw = prompt('New password (8+ characters):');
    if (!pw || pw.length < 8) return toast('Password too short.', 'bad');
    u.salt = newSalt(); hashPw(pw, u.salt).then(h => { u.password = h; save(); toast('Password reset. You can log in.'); });
  },
  'toggle-theme': () => {
    const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = d;
    localStorage.setItem('staffulator_theme', d);
  },
  'seed': seedDemo,
  'week-prev': () => { schedWeek = addDays(schedWeek, -7); render(); },
  'week-next': () => { schedWeek = addDays(schedWeek, 7); render(); },
  'week-this': () => { schedWeek = startOfWeek(todayISO(), myBiz().settings.weekStart || 0); render(); },
  'new-shift': el => { shiftModal({ date: el.dataset.date, userId: el.dataset.uid, locationId: myBiz().locations[0]?.id, status: 'draft' }); },
  'edit-shift': el => { const s = DB.shifts.find(x => x.id === el.dataset.id); if (s) shiftModal(s); },
  'del-shift': el => {
    DB.shifts = DB.shifts.filter(x => x.id !== el.dataset.id);
    audit('Shift deleted', el.dataset.id); save(); closeModal(); render(); toast('Shift deleted.');
  },
  'copy-week': () => {
    const prev = addDays(schedWeek, -7);
    const src = DB.shifts.filter(s => s.date >= prev && s.date <= addDays(prev, 6));
    if (!src.length) return toast('Nothing to copy from last week.', 'warn');
    src.forEach(s => DB.shifts.push({ ...s, id: uid('sh'), date: addDays(s.date, 7), status: 'draft', ack: false }));
    audit('Week copied', fmtDate(prev) + ' → ' + fmtDate(schedWeek)); save(); render(); toast('Copied ' + src.length + ' shifts as drafts.');
  },
  'save-template': () => {
    const name = prompt('Template name:');
    if (!name) return;
    const src = DB.shifts.filter(s => s.date >= schedWeek && s.date <= addDays(schedWeek, 6));
    DB.templates.push({ id: uid('t'), businessId: myBiz().id, name, shifts: src.map(s => ({ ...s, id: undefined, date: undefined })) });
    save(); toast('Template saved.');
  },
  'publish-week': el => {
    const start = el.dataset.start, end = addDays(start, 6);
    const list = DB.shifts.filter(s => s.date >= start && s.date <= end);
    if (!list.length) return toast('No shifts to publish.', 'warn');
    list.forEach(s => {
      s.status = 'published';
      if (s.userId) notify(s.userId, 'schedule', 'Your schedule was published for ' + fmtDate(s.date) + ' (' + s.start + '–' + s.end + ').');
    });
    audit('Schedule published', start); save(); render(); toast('Published ' + list.length + ' shifts and notified staff.');
  },
  'print-schedule': () => printArea('.content'),
  'ack-shift': el => {
    const s = DB.shifts.find(x => x.id === el.dataset.id);
    if (s) { s.ack = true; audit('Shift acknowledged', el.dataset.id); save(); render(); toast('Acknowledged.'); }
  },
  'offer-shift': el => {
    const s = DB.shifts.find(x => x.id === el.dataset.id);
    const others = bizUsers(true).filter(u => u.id !== me().id);
    openModal('Offer shift to a coworker', '<form data-form="offer-shift"><input type="hidden" name="shiftId" value="' + s.id + '">' +
      '<p class="muted">' + fmtDate(s.date) + ' · ' + s.start + '–' + s.end + '</p><div class="field"><label>Coworker</label><select name="to">' +
      others.map(u => '<option value="' + u.id + '">' + esc(fullName(u)) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Note</label><textarea name="note"></textarea></div><button class="btn btn-primary">Send offer</button></form>');
  },
  'claim-shift': el => {
    const s = DB.shifts.find(x => x.id === el.dataset.id);
    DB.swaps.push({ id: uid('sw'), businessId: me().businessId, shiftId: s.id, fromUserId: null, toUserId: me().id, status: 'peer_accepted', note: 'Claimed open shift', createdAt: new Date().toISOString() });
    notifyManagers('swap', fullName(me()) + ' claimed the open shift ' + fmtDate(s.date) + ' ' + s.start + '–' + s.end + '.');
    save(); toast('Claimed — waiting for manager approval.'); render();
  },
  'swap-respond': el => {
    const s = DB.swaps.find(x => x.id === el.dataset.id);
    if (el.dataset.yes === '1') {
      s.status = 'peer_accepted';
      notifyManagers('swap', fullName(userById(s.toUserId)) + ' accepted a swap — awaiting your approval.');
    } else { s.status = 'rejected'; notify(s.fromUserId, 'swap', 'Your swap offer was declined.'); }
    save(); render(); toast('Response saved.');
  },
  'swap-decide': el => {
    const s = DB.swaps.find(x => x.id === el.dataset.id);
    const sh = DB.shifts.find(x => x.id === s.shiftId);
    if (el.dataset.yes === '1' && sh) {
      sh.userId = s.toUserId; sh.status = 'published'; s.status = 'done';
      notify(s.fromUserId, 'swap', 'Swap approved: ' + fmtDate(sh.date) + ' now belongs to ' + fullName(userById(s.toUserId)) + '.');
      notify(s.toUserId, 'swap', 'Swap approved: you now work ' + fmtDate(sh.date) + ' ' + sh.start + '–' + sh.end + '.');
    } else { s.status = 'rejected'; notify(s.fromUserId, 'swap', 'Your swap request was rejected by a manager.'); }
    audit('Swap decision', s.id); save(); render(); toast('Decision saved.');
  },
  'new-open-shift': () => shiftModal({ userId: '', date: todayISO(), status: 'published' }),
  'new-timeoff': () => {
    openModal('Request time off', '<form data-form="new-timeoff">' +
      '<div class="field"><label>Type</label><select name="type">' + ['Vacation', 'Personal', 'Sick', 'Unpaid'].map(x => '<option>' + x + '</option>').join('') + '</select></div>' +
      '<div class="grid2"><div class="field"><label>From</label><input type="date" name="startDate" value="' + todayISO() + '" required></div>' +
      '<div class="field"><label>To</label><input type="date" name="endDate" value="' + todayISO() + '" required></div></div>' +
      '<div class="field"><label>Partial day (optional)</label><input name="partial" placeholder="e.g. 09:00–12:00"></div>' +
      '<div class="field"><label>Explanation (optional)</label><textarea name="note"></textarea></div>' +
      '<button class="btn btn-primary">Submit request</button></form>');
  },
  'decide-off': el => {
    const r = DB.timeOff.find(x => x.id === el.dataset.id);
    r.status = el.dataset.yes === '1' ? 'approved' : 'rejected';
    r.decidedBy = me().id; r.decidedAt = new Date().toISOString();
    notify(r.userId, 'timeoff', 'Your ' + r.type + ' request for ' + fmtDate(r.startDate) + ' was ' + r.status + '.');
    audit('Time off ' + r.status, r.id); save(); render(); toast('Request ' + r.status + '.');
  },
  'new-announcement': () => {
    const b = myBiz();
    openModal('New announcement', '<form data-form="new-ann">' +
      '<div class="field"><label>Send to</label><select name="scope"><option value="all">Everyone</option>' + b.departments.map(d => '<option value="dept:' + d.id + '">Dept: ' + esc(d.name) + '</option>').join('') +
      bizUsers(true).map(u => '<option value="user:' + u.id + '">' + esc(fullName(u)) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Title</label><input name="title" required></div>' +
      '<div class="field"><label>Message</label><textarea name="body" required></textarea></div>' +
      '<button class="btn btn-primary">Send</button></form>');
  },
  'read-ann': el => {
    const a = DB.announcements.find(x => x.id === el.dataset.id);
    a.readBy = a.readBy || []; if (!a.readBy.includes(me().id)) a.readBy.push(me().id);
    save(); render();
  },
  'msg-peer': el => { msgPeer = el.value; render(); },
  'msg-open': el => { msgPeer = el.dataset.id; render(); },
  'read-notif': el => { const n = DB.notifications.find(x => x.id === el.dataset.id); if (n) n.read = true; save(); render(); },
  'read-all': () => { DB.notifications.filter(n => n.userId === me().id).forEach(n => n.read = true); save(); render(); },
  'clear-notifs': () => { DB.notifications = DB.notifications.filter(n => n.userId !== me().id); save(); render(); },
  'new-employee': () => employeeModal(null),
  'edit-employee': el => { const u = userById(el.dataset.id); if (u) employeeModal(u); },
  'deactivate': el => {
    const u = userById(el.dataset.id);
    if (!confirm('Deactivate ' + fullName(u) + '? History is kept.')) return;
    u.active = false; audit('Employee deactivated', fullName(u)); save(); render(); toast('Deactivated.');
  },
  'reactivate': el => { const u = userById(el.dataset.id); u.active = true; audit('Employee reactivated', fullName(u)); save(); render(); toast('Reactivated.'); },
  'del-struct': el => {
    const b = myBiz(), k = el.dataset.kind, id = el.dataset.id;
    const key = k + 's';
    if (b[key].length <= 1) return toast('Keep at least one ' + k + '.', 'warn');
    b[key] = b[key].filter(x => x.id !== id); audit('Deleted ' + k, id); save(); render();
  },
  'del-blackout': el => { const b = myBiz(); b.blackoutDates = b.blackoutDates.filter(d => d !== el.dataset.id); save(); render(); },
  'approve-avail': el => {
    const u = userById(el.dataset.uid);
    u.availability = u.availPending.availability; u.preferredHours = u.availPending.preferredHours; u.availPending = null;
    notify(u.id, 'avail', 'Your availability change was approved.'); audit('Availability approved', fullName(u)); save(); render(); toast('Approved.');
  },
  'reject-avail': el => {
    const u = userById(el.dataset.uid);
    notify(u.id, 'avail', 'Your availability change was rejected.'); u.availPending = null; audit('Availability rejected', fullName(u)); save(); render(); toast('Rejected.');
  },
  'avail-target': el => { availTarget = el.value; render(); },
  'clock-in': () => {
    const t = todayISO(), u = me();
    if (DB.timeEntries.find(e => e.userId === u.id && e.date === t && !e.out)) return toast('Already clocked in.', 'warn');
    const shift = DB.shifts.find(s => s.userId === u.id && s.date === t);
    DB.timeEntries.push({ id: uid('te'), businessId: u.businessId, userId: u.id, date: t, in: nowHHMM(), out: null, breaks: [], approved: false, edits: [] });
    if (shift && toMin(nowHHMM()) > toMin(shift.start) + 5) notifyManagers('late', fullName(u) + ' clocked in late (' + nowHHMM() + ' vs ' + shift.start + ').');
    save(); render(); toast('Clocked in at ' + nowHHMM() + '.');
  },
  'clock-out': () => {
    const e = DB.timeEntries.find(x => x.userId === me().id && x.date === todayISO() && !x.out);
    if (!e) return toast('Not clocked in.', 'warn');
    (e.breaks || []).forEach(b => { if (!b.out) b.out = nowHHMM(); });
    e.out = nowHHMM(); save(); render(); toast('Clocked out. ' + num(entryHours(e)) + 'h recorded.');
  },
  'break-start': () => {
    const e = DB.timeEntries.find(x => x.userId === me().id && x.date === todayISO() && !x.out);
    if (!e) return toast('Clock in first.', 'warn');
    e.breaks = e.breaks || []; e.breaks.push({ in: nowHHMM(), out: null }); save(); render(); toast('Meal break started.');
  },
  'break-end': () => {
    const e = DB.timeEntries.find(x => x.userId === me().id && x.date === todayISO() && !x.out);
    const b = e && (e.breaks || []).find(x => !x.out);
    if (!b) return toast('No open break.', 'warn');
    b.out = nowHHMM(); save(); render(); toast('Break ended.');
  },
  'edit-entry': el => {
    const e = DB.timeEntries.find(x => x.id === el.dataset.id);
    openModal('Correct time record', '<form data-form="edit-entry"><input type="hidden" name="id" value="' + e.id + '">' +
      '<p class="muted">' + esc(fullName(userById(e.userId))) + ' · ' + fmtDate(e.date) + '</p>' +
      '<div class="grid2"><div class="field"><label>Clock in</label><input type="time" name="in" value="' + (e.in || '') + '"></div>' +
      '<div class="field"><label>Clock out</label><input type="time" name="out" value="' + (e.out || '') + '"></div></div>' +
      '<div class="field"><label>Reason for change (required)</label><textarea name="reason" required></textarea></div>' +
      '<button class="btn btn-primary">Save correction</button></form>');
  },
  'approve-entry': el => {
    const e = DB.timeEntries.find(x => x.id === el.dataset.id);
    e.approved = true; audit('Timesheet approved', e.id); save(); render(); toast('Approved.');
  },
  'report-hours': el => {
    const e = DB.timeEntries.find(x => x.id === el.dataset.id);
    openModal('Report incorrect hours', '<form data-form="report-hours"><input type="hidden" name="id" value="' + e.id + '">' +
      '<p class="muted">' + fmtDate(e.date) + ' · ' + (e.in || '?') + '–' + (e.out || '?') + '</p>' +
      '<div class="field"><label>What is wrong?</label><textarea name="note" required></textarea></div>' +
      '<button class="btn btn-primary">Send to manager</button></form>');
  },
  'ts-csv': () => {
    const rows = [['Employee', 'ID', 'Date', 'In', 'Out', 'Hours', 'Approved']];
    DB.timeEntries.filter(e => e.date >= tsFrom && e.date <= tsTo && (me().role === 'employee' ? e.userId === me().id : (tsUser === 'all' || e.userId === tsUser)))
      .forEach(e => rows.push([fullName(userById(e.userId)), userById(e.userId)?.empNo || '', e.date, e.in, e.out || '', num(entryHours(e)), e.approved ? 'yes' : 'no']));
    download('timesheets-' + tsFrom + '.csv', toCSV(rows));
  },
  'ts-print': () => printArea('#ts-print'),
  'pr-csv': () => {
    const rows = [['Employee', 'ID', 'Rate', 'Regular', 'OT', 'Double', 'Gross']];
    bizUsers(true).forEach(u => { const p = payrollFor(u.id, prFrom, prTo); if (p.total) rows.push([fullName(u), u.empNo || '', num(p.rate), num(p.reg), num(p.ot), num(p.dt), num(p.gross)]); });
    download('payroll-' + prFrom + '.csv', toCSV(rows));
  },
  'pr-print': () => printArea('#pr-print'),
  'rep-csv': () => {
    const rows = [['Metric', 'Value']];
    rows.push(['Employees', bizUsers(true).length]);
    rows.push(['Scheduled hours', num(DB.shifts.filter(s => s.date >= repFrom && s.date <= repTo).reduce((x, s) => x + hrsOf(s.start, s.end), 0))]);
    rows.push(['Actual hours', num(DB.timeEntries.filter(e => e.date >= repFrom && e.date <= repTo).reduce((x, e) => x + entryHours(e), 0))]);
    rows.push(['Estimated labor cost', num(bizUsers(true).reduce((x, u) => x + payrollFor(u.id, repFrom, repTo).gross, 0))]);
    download('report-' + repFrom + '.csv', toCSV(rows));
  },
  'rep-print': () => printArea('#rep-print'),
  'cancel-sub': () => { const s = myBiz().subscription; s.status = 'canceled'; s.nextCharge = null; audit('Subscription canceled', ''); save(); render(); toast('Subscription canceled.'); },
  'activate-sub': () => {
    const s = myBiz().subscription; s.status = 'active';
    const d = new Date(); d.setDate(d.getDate() + 30); s.nextCharge = iso(d);
    s.history.push({ date: todayISO(), amount: 19, status: 'paid' });
    audit('Subscription activated', ''); save(); render(); toast('Subscription active — $19/month.');
  },
  'export-all': () => download('staffulator-backup-' + todayISO() + '.json', JSON.stringify(DB, null, 2), 'application/json'),
  'perm-toggle': el => {
    const u = userById(el.dataset.uid);
    u.perms = u.perms || {};
    u.perms[el.dataset.perm] = el.checked;
    audit('Permission changed', fullName(u) + ': ' + el.dataset.perm + '=' + el.checked); save();
  },
  'new-recovery': () => { const u = me(); u.recovery = Math.random().toString(36).slice(2, 10).toUpperCase(); save(); render(); toast('New recovery code.'); }
};

/* ===================== form handlers ===================== */
const forms = {
  login: async fd => {
    const email = fd.get('email').trim().toLowerCase();
    const u = DB.users.find(x => x.email === email);
    if (!u) return toast('No account with that email.', 'bad');
    const h = await hashPw(fd.get('password'), u.salt);
    if (h !== u.password) return toast('Wrong password.', 'bad');
    if (!u.active) return toast('Account is deactivated.', 'bad');
    SESSION = u.id; localStorage.setItem(SES_KEY, u.id);
    go('#/dashboard'); render(); toast('Welcome back, ' + u.firstName + '.');
  },
  signup: async fd => {
    const email = fd.get('email').trim().toLowerCase();
    if (DB.users.some(u => u.email === email)) return toast('That email is already registered.', 'bad');
    const salt = newSalt();
    const bizId = uid('biz');
    const trial = new Date(); trial.setDate(trial.getDate() + 14);
    DB.businesses.push({
      id: bizId, name: fd.get('bizName').trim(), address: '', phone: '', email, logo: '',
      createdAt: new Date().toISOString(),
      departments: [{ id: uid('d'), name: 'General' }],
      positions: [{ id: uid('p'), name: 'Staff' }],
      locations: [{ id: uid('l'), name: 'Main location' }],
      blackoutDates: [],
      settings: { timezone: 'America/New_York', weekStart: 0, payPeriod: 'Bi-weekly', otWarn: 38, mealAfter: 5, mealLength: 30, hours: '9:00–17:00', emailNotifs: true, requireAck: true },
      subscription: { status: 'trial', trialEnds: iso(trial), history: [], nextCharge: null }
    });
    const user = {
      id: uid('u'), businessId: bizId, role: 'owner', email, salt, password: await hashPw(fd.get('password'), salt),
      firstName: fd.get('firstName').trim(), lastName: fd.get('lastName').trim(), active: true, avatar: '',
      availability: [], certifications: [], perms: {}, recovery: Math.random().toString(36).slice(2, 10).toUpperCase(),
      createdAt: new Date().toISOString()
    };
    DB.users.push(user);
    SESSION = user.id; localStorage.setItem(SES_KEY, user.id);
    audit('Business created', user.bizName || ''); save();
    go('#/dashboard'); render(); toast('Account created. 14-day trial started.');
  },
  'save-shift': fd => {
    const id = fd.get('id');
    const repeat = Number(fd.get('repeat')) || 1;
    const base = {
      businessId: me().businessId, userId: fd.get('userId') || null, start: fd.get('start'), end: fd.get('end'),
      positionId: fd.get('positionId'), departmentId: fd.get('departmentId'), locationId: fd.get('locationId'),
      note: fd.get('note').trim(), status: 'draft', ack: false
    };
    if (toMin(base.end) === toMin(base.start)) return toast('End time must differ from start.', 'bad');
    if (id) {
      const s = DB.shifts.find(x => x.id === id);
      Object.assign(s, base, { date: fd.get('date') });
      audit('Shift edited', s.date + ' ' + s.start);
      for (let i = 1; i < repeat; i++) DB.shifts.push({ ...base, id: uid('sh'), date: addDays(fd.get('date'), 7 * i) });
    } else {
      for (let i = 0; i < repeat; i++) DB.shifts.push({ ...base, id: uid('sh'), date: addDays(fd.get('date'), 7 * i) });
      audit('Shift created', fd.get('date') + ' ' + base.start);
    }
    save(); closeModal(); render(); toast('Shift saved.');
  },
  'save-employee': async fd => {
    const id = fd.get('id');
    const certs = fd.get('certs').split('\n').map(l => l.split('|')).filter(p => p[0] && p[0].trim())
      .map(p => ({ name: p[0].trim(), expires: (p[1] || '').trim() }));
    const data = {
      firstName: fd.get('firstName').trim(), lastName: fd.get('lastName').trim(), email: fd.get('email').trim().toLowerCase(),
      phone: fd.get('phone').trim(), empNo: fd.get('empNo').trim(), jobTitle: fd.get('jobTitle').trim(),
      departmentId: fd.get('departmentId'), employmentType: fd.get('employmentType'), hireDate: fd.get('hireDate'),
      payRate: Number(fd.get('payRate')) || 0, dob: fd.get('dob'), anniversary: fd.get('anniversary'),
      role: fd.get('role'), certifications: certs, avatar: fd.get('avatar') || ''
    };
    if (id) {
      const u = userById(id);
      Object.assign(u, data);
      if (data.role !== 'manager') u.perms = {};
      audit('Employee updated', fullName(u));
    } else {
      if (DB.users.some(x => x.email === data.email)) return toast('Email already in use.', 'bad');
      const salt = newSalt();
      const pw = fd.get('password') || 'Welcome123';
      const u = {
        id: uid('u'), businessId: me().businessId, salt, password: await hashPw(pw, salt), active: true,
        availability: [], perms: {}, recovery: Math.random().toString(36).slice(2, 10).toUpperCase(),
        createdAt: new Date().toISOString(), ...data
      };
      DB.users.push(u);
      notify(u.id, 'invite', 'Welcome to ' + myBiz().name + '. Temporary password: ' + pw);
      audit('Employee added', fullName(u));
    }
    save(); closeModal(); render(); toast('Employee saved.');
  },
  'save-avail': fd => {
    const person = userById(fd.get('uid'));
    const availability = DAYS.map((_, i) => ({
      day: i, off: !fd.get('on' + i), from: fd.get('from' + i) || '09:00', to: fd.get('to' + i) || '17:00'
    }));
    const pref = fd.get('pref');
    if (person.id === me().id && me().role === 'employee') {
      person.availPending = { availability, preferredHours: pref, at: new Date().toISOString() };
      notifyManagers('avail', fullName(person) + ' submitted an availability change.');
      toast('Submitted for approval.');
    } else {
      person.availability = availability; person.preferredHours = pref;
      audit('Availability updated', fullName(person)); toast('Availability saved.');
    }
    save(); render();
  },
  'save-biz': fd => {
    const b = myBiz();
    b.name = fd.get('name').trim(); b.address = fd.get('address').trim(); b.phone = fd.get('phone').trim(); b.email = fd.get('email').trim();
    if (fd.get('logo')) b.logo = fd.get('logo');
    b.settings.timezone = fd.get('timezone').trim();
    b.settings.weekStart = Number(fd.get('weekStart'));
    b.settings.payPeriod = fd.get('payPeriod');
    b.settings.otWarn = Number(fd.get('otWarn')) || 38;
    b.settings.mealAfter = Number(fd.get('mealAfter')) || 5;
    b.settings.mealLength = Number(fd.get('mealLength')) || 30;
    b.settings.hours = fd.get('hours');
    b.settings.emailNotifs = !!fd.get('emailNotifs');
    b.settings.requireAck = !!fd.get('requireAck');
    audit('Settings updated', b.name); save(); render(); toast('Settings saved.');
  },
  'add-struct': fd => {
    const b = myBiz(), kind = fd.get('kind');
    const name = fd.get('name').trim();
    if (!name) return;
    const key = kind === 'department-min' ? 'departments' : kind + 's';
    b[key].push({ id: uid(kind[0]), name, minStaff: Number(fd.get('min')) || 0 });
    audit('Added ' + kind, name); save(); render(); toast('Added.');
  },
  'add-blackout': fd => {
    const b = myBiz(), d = fd.get('date');
    if (!d || b.blackoutDates.includes(d)) return;
    b.blackoutDates.push(d); save(); render(); toast('Blackout added.');
  },
  'new-timeoff': fd => {
    const start = fd.get('startDate'), end = fd.get('endDate');
    if (end < start) return toast('End date is before start date.', 'bad');
    const blackout = myBiz().blackoutDates.filter(d => d >= start && d <= end);
    if (blackout.length && me().role === 'employee') toast('Includes blackout date(s): ' + blackout.map(fmtDate).join(', '), 'warn');
    DB.timeOff.push({
      id: uid('to'), businessId: me().businessId, userId: me().id, type: fd.get('type'),
      startDate: start, endDate: end, partial: fd.get('partial').trim(), note: fd.get('note').trim(),
      status: 'pending', createdAt: new Date().toISOString()
    });
    notifyManagers('timeoff', fullName(me()) + ' requested ' + fd.get('type') + ' ' + fmtDate(start) + '–' + fmtDate(end) + '.');
    audit('Time off requested', start); save(); closeModal(); render(); toast('Request submitted.');
  },
  'new-ann': fd => {
    const raw = fd.get('scope');
    const [kind, id] = raw.includes(':') ? raw.split(':') : ['all', ''];
    DB.announcements.push({
      id: uid('an'), businessId: me().businessId, scope: kind, targetId: id, title: fd.get('title').trim(),
      body: fd.get('body').trim(), createdAt: new Date().toISOString(), by: me().id, readBy: []
    });
    audit('Announcement sent', fd.get('title')); save(); closeModal(); render(); toast('Announcement sent.');
  },
  'send-msg': fd => {
    DB.messages.push({ id: uid('m'), businessId: me().businessId, fromUserId: me().id, toUserId: fd.get('to'), body: fd.get('body').trim(), at: new Date().toISOString(), read: false });
    notify(fd.get('to'), 'message', 'New message from ' + fullName(me()) + '.');
    save(); render();
  },
  'offer-shift': fd => {
    const s = DB.shifts.find(x => x.id === fd.get('shiftId'));
    DB.swaps.push({ id: uid('sw'), businessId: me().businessId, shiftId: s.id, fromUserId: me().id, toUserId: fd.get('to'), status: 'offered', note: fd.get('note').trim(), createdAt: new Date().toISOString() });
    notify(fd.get('to'), 'swap', fullName(me()) + ' offered you a shift ' + fmtDate(s.date) + ' ' + s.start + '–' + s.end + '.');
    save(); closeModal(); render(); toast('Offer sent.');
  },
  'edit-entry': fd => {
    const e = DB.timeEntries.find(x => x.id === fd.get('id'));
    const reason = fd.get('reason').trim();
    const before = e.in + '–' + (e.out || '?');
    e.in = fd.get('in'); e.out = fd.get('out') || null;
    e.edits = e.edits || []; e.edits.push({ at: new Date().toISOString(), by: me().id, reason, before });
    e.approved = false;
    audit('Time record corrected', before + ' → ' + e.in + '–' + (e.out || '?') + ' (' + reason + ')');
    save(); closeModal(); render(); toast('Correction saved.');
  },
  'report-hours': fd => {
    const e = DB.timeEntries.find(x => x.id === fd.get('id'));
    notifyManagers('hours', fullName(me()) + ' reported an issue with ' + fmtDate(e.date) + ': ' + fd.get('note').trim());
    audit('Hours reported', e.id); save(); closeModal(); toast('Sent to your manager.');
  },
  'save-card': fd => {
    const s = myBiz().subscription;
    s.cardName = fd.get('cardName'); s.cardNum = '•••• ' + (fd.get('cardNum').replace(/\D/g, '').slice(-4) || '');
    s.cardExp = fd.get('cardExp'); s.cardCvc = fd.get('cardCvc');
    audit('Card updated', s.cardNum); save(); render(); toast('Card saved.');
  },
  'save-me': fd => {
    const u = me();
    u.firstName = fd.get('firstName').trim(); u.lastName = fd.get('lastName').trim();
    u.email = fd.get('email').trim().toLowerCase(); u.phone = fd.get('phone').trim();
    save(); render(); toast('Profile saved.');
  },
  'change-pw': async fd => {
    const u = me();
    if (await hashPw(fd.get('current'), u.salt) !== u.password) return toast('Current password is wrong.', 'bad');
    u.salt = newSalt(); u.password = await hashPw(fd.get('next'), u.salt);
    save(); toast('Password updated.');
  }
};

/* ===================== global listeners ===================== */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t || t.tagName === 'SELECT' || t.tagName === 'INPUT') return;
  const act = t.dataset.act;
  if (actions[act]) { e.preventDefault(); actions[act](t); }
});
document.addEventListener('change', async e => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act;
  if (act === 'photo-pick' || act === 'logo-pick') {
    const file = t.files[0]; if (!file) return;
    const data = await fileToDataURL(file);
    const hidden = t.parentElement.querySelector('input[type=hidden]');
    if (hidden) hidden.value = data;
    else toast('Logo will save with settings.');
    t.insertAdjacentHTML('afterend', '<img src="' + data + '" style="height:44px;margin-top:.4rem;border-radius:8px" alt="">');
  } else if (act === 'import-all') {
    const file = t.files[0]; if (!file) return;
    const text = await file.text();
    try {
      const parsed = JSON.parse(text);
      if (!parsed.businesses) throw 0;
      DB = parsed; save(); toast('Backup imported.'); render();
    } catch (err) { toast('Invalid backup file.', 'bad'); }
  } else if (act === 'filter-loc') { schedLoc = t.value; render(); }
  else if (act === 'filter-dept') { schedDept = t.value; render(); }
  else if (act === 'ts-from') { tsFrom = t.value; render(); }
  else if (act === 'ts-to') { tsTo = t.value; render(); }
  else if (act === 'ts-user') { tsUser = t.value; render(); }
  else if (act === 'pr-from') { prFrom = t.value; render(); }
  else if (act === 'pr-to') { prTo = t.value; render(); }
  else if (act === 'rep-from') { repFrom = t.value; render(); }
  else if (act === 'rep-to') { repTo = t.value; render(); }
  else if (act === 'msg-peer') { msgPeer = t.value; render(); }
  else if (act === 'avail-target') { availTarget = t.value; render(); }
  else if (act === 'perm-toggle') { actions['perm-toggle'](t); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const fn = forms[f.dataset.form];
  if (fn) fn(new FormData(f));
});
document.addEventListener('dragstart', e => {
  const chip = e.target.closest('.chip');
  if (chip) e.dataTransfer.setData('text/plain', chip.dataset.id);
});
document.addEventListener('dragover', e => {
  const zone = e.target.closest('.dropzone');
  if (zone) { e.preventDefault(); zone.classList.add('over'); }
});
document.addEventListener('dragleave', e => { e.target.closest('.dropzone')?.classList.remove('over'); });
document.addEventListener('drop', e => {
  const zone = e.target.closest('.dropzone');
  if (!zone) return;
  e.preventDefault(); zone.classList.remove('over');
  const id = e.dataTransfer.getData('text/plain');
  const s = DB.shifts.find(x => x.id === id);
  if (!s) return;
  s.userId = zone.dataset.uid; s.date = zone.dataset.date; s.status = 'draft'; s.ack = false;
  audit('Shift moved', s.date + ' ' + s.start); save(); render(); toast('Shift moved to ' + fullName(userById(s.userId)) + ' on ' + fmtDate(s.date) + '.');
});

function fileToDataURL(file) {
  return new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
}

/* ===================== demo data ===================== */
function seedDemo() {
  if (DB.users.some(u => u.email === 'owner@demo.test')) { toast('Demo already loaded — log in as owner@demo.test / demo1234.'); return; }
  const bizId = uid('biz');
  const t = todayISO(), ws = startOfWeek(t, 0);
  const trial = new Date(); trial.setDate(trial.getDate() + 14);
  const depts = [{ id: uid('d'), name: 'Front of House', minStaff: 2 }, { id: uid('d'), name: 'Kitchen', minStaff: 2 }, { id: uid('d'), name: 'Bar', minStaff: 1 }];
  const pos = [{ id: uid('p'), name: 'Server' }, { id: uid('p'), name: 'Cook' }, { id: uid('p'), name: 'Bartender' }, { id: uid('p'), name: 'Host' }];
  const loc = [{ id: uid('l'), name: 'Harbor Street' }, { id: uid('l'), name: 'Riverside' }];
  DB.businesses.push({
    id: bizId, name: 'Harbor Street Diner', address: '128 Harbor St', phone: '555-0142', email: 'owner@demo.test', logo: '',
    createdAt: new Date().toISOString(), departments: depts, positions: pos, locations: loc, blackoutDates: [addDays(t, 40)],
    settings: { timezone: 'America/New_York', weekStart: 0, payPeriod: 'Bi-weekly', otWarn: 38, mealAfter: 5, mealLength: 30, hours: '07:00–23:00', emailNotifs: true, requireAck: true },
    subscription: { status: 'trial', trialEnds: iso(trial), history: [], nextCharge: null }
  });
  const mk = async (first, last, email, role, dept, posIdx, rate, pw) => {
    const salt = newSalt();
    const u = { id: uid('u'), businessId: bizId, role, email, salt, password: await hashPw(pw || 'demo1234', salt), firstName: first, lastName: last,
      active: true, avatar: '', availability: [...Array(7)].map((_, i) => ({ day: i, off: i === 0, from: '08:00', to: '22:00' })),
      perms: role === 'manager' ? { manageEmployees: true, editSchedule: true, approveTimeOff: true, approveTimesheets: true, sendAnnouncements: true } : {},
      recovery: Math.random().toString(36).slice(2, 10).toUpperCase(), createdAt: new Date().toISOString(),
      departmentId: dept, jobTitle: pos[posIdx].name, employmentType: 'Part-time', hireDate: addDays(t, -180), payRate: rate, empNo: 'E-' + Math.floor(1000 + Math.random() * 9000) };
    DB.users.push(u);
    return u;
  };
  const owner = await mk('Dana', 'Reyes', 'owner@demo.test', 'owner', depts[0].id, 0, 0, 'demo1234');
  const mgr = await mk('Sam', 'Okafor', 'manager@demo.test', 'manager', depts[0].id, 3, 21);
  const staff = [];
  staff.push(await mk('Luis', 'Ortega', 'luis@demo.test', 'employee', depts[1].id, 1, 19));
  staff.push(await mk('Priya', 'Nair', 'priya@demo.test', 'employee', depts[0].id, 0, 16));
  staff.push(await mk('Marcus', 'Bell', 'marcus@demo.test', 'employee', depts[2].id, 2, 18));
  staff.push(await mk('Ava', 'Kim', 'ava@demo.test', 'employee', depts[0].id, 0, 16));
  staff.push(await mk('Tobias', 'Fenn', 'tobias@demo.test', 'employee', depts[1].id, 1, 20));
  staff.push(await mk('Rosa', 'Diaz', 'rosa@demo.test', 'employee', depts[2].id, 2, 17));
  const all = [owner, mgr, ...staff];
  for (let d = 0; d < 14; d++) {
    const date = addDays(ws, d);
    [0, 1, 2].forEach(k => {
      const u = all[(d + k) % all.length];
      const start = ['08:00', '12:00', '16:00'][k];
      const end = ['16:00', '20:00', '23:00'][k];
      DB.shifts.push({ id: uid('sh'), businessId: bizId, userId: u.id, date, start, end, positionId: pos[k].id, departmentId: depts[k].id, locationId: loc[k % 2].id, note: '', status: d < 7 ? 'published' : 'draft', ack: false });
    });
  }
  DB.shifts.push({ id: uid('sh'), businessId: bizId, userId: null, date: addDays(t, 2), start: '17:00', end: '22:00', positionId: pos[0].id, departmentId: depts[0].id, locationId: loc[0].id, note: 'Cover needed', status: 'published', ack: false });
  for (let d = -7; d < 0; d++) {
    const date = addDays(t, d);
    all.slice(1).forEach((u, i) => {
      if ((d + i) % 2) return;
      DB.timeEntries.push({ id: uid('te'), businessId: bizId, userId: u.id, date, in: '09:00', out: '17:00', breaks: [{ in: '12:30', out: '13:00' }], approved: d < -2, edits: [] });
    });
  }
  DB.timeOff.push({ id: uid('to'), businessId: bizId, userId: staff[1].id, type: 'Vacation', startDate: addDays(t, 10), endDate: addDays(t, 12), partial: '', note: 'Family trip', status: 'pending', createdAt: new Date().toISOString() });
  DB.announcements.push({ id: uid('an'), businessId: bizId, scope: 'all', targetId: '', title: 'New POS rollout Friday', body: 'Training at 9am in the back office. All shifts covered.', createdAt: new Date().toISOString(), by: owner.id, readBy: [] });
  DB.messages.push({ id: uid('m'), businessId: bizId, fromUserId: mgr.id, toUserId: owner.id, body: 'Schedule for next week is drafted, ready for your review.', at: new Date().toISOString(), read: false });
  audit('Demo data loaded', ''); save();
  toast('Demo loaded. Log in as owner@demo.test / demo1234.');
  render();
}

/* ===================== boot ===================== */
function boot() {
  loadDB();
  document.documentElement.dataset.theme = localStorage.getItem('staffulator_theme') || 'light';
  if (!location.hash) location.hash = me() ? '#/dashboard' : '#/login';
  window.addEventListener('hashchange', render);
  render();
  setInterval(() => { const c = $('#liveclock'); if (c) c.textContent = nowHHMM(); }, 15000);
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
boot();
