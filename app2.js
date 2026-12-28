'use strict';
window.__suBooted = true;
/* Staff-U-Lator — local-first workforce management.
   All data lives in this browser. Export a backup from Settings. */

/* ===================== helpers ===================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const todayISO = () => iso(new Date());
const nowHHMM = () => pad(new Date().getHours()) + ':' + pad(new Date().getMinutes());
const parseISO = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
const fmtDate = s => s ? parseISO(s).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : '—';
const fmtLong = s => s ? parseISO(s).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : '—';
const startOfWeek = (s, ws) => { const d = parseISO(s); d.setDate(d.getDate() - ((d.getDay() - (ws || 0) + 7) % 7)); return iso(d); };
const toMin = t => { const [a, b] = String(t || '0:0').split(':').map(Number); return (a || 0) * 60 + (b || 0); };
const spanMin = (a, b) => { let m = toMin(b) - toMin(a); if (m < 0) m += 1440; return m; };
const hrsOf = (a, b) => spanMin(a, b) / 60;
const money = n => '$' + (Number(n) || 0).toFixed(2);
const num = n => (Number(n) || 0).toFixed(2);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const initials = u => (((u && u.firstName) || '?')[0] + ((u && u.lastName) || '')[0]).toUpperCase();
const fullName = u => u ? (((u.firstName || '') + ' ' + (u.lastName || '')).trim() || u.email) : 'Open shift';
const uid = p => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const timeAgo = ts => {
  const d = Math.floor((Date.now() - Number(ts)) / 1000);
  if (!isFinite(d)) return '';
  if (d < 60) return 'just now';
  if (d < 3600) return Math.floor(d / 60) + 'm ago';
  if (d < 86400) return Math.floor(d / 3600) + 'h ago';
  return Math.floor(d / 86400) + 'd ago';
};

function fmtTime(t) {
  const parts = String(t || '').split(':');
  const h0 = Number(parts[0]), m = Number(parts[1]);
  if (isNaN(h0)) return t || '—';
  if (settings().timeFormat === '24') return pad(h0) + ':' + pad(m || 0);
  const h = h0 % 12 || 12;
  return h + ':' + pad(m || 0) + ' ' + (h0 < 12 ? 'AM' : 'PM');
}

/* ===================== storage ===================== */
const KEY = 'staffulator_db_v1';
let DB = null;

function loadDB() {
  try { DB = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { DB = null; }
  if (DB) {
    DB.users = DB.users || []; DB.shifts = DB.shifts || []; DB.punches = DB.punches || [];
    DB.timeoff = DB.timeoff || []; DB.announce = DB.announce || []; DB.activity = DB.activity || [];
  }
  return DB;
}
function saveDB() {
  try { localStorage.setItem(KEY, JSON.stringify(DB)); }
  catch (e) { toast('Storage is full. Download a backup, then delete old records.', 'bad'); }
}
function settings() {
  return (DB && DB.settings) || { biz: 'My business', weekStart: 1, timeFormat: '12', otDaily: 8, otDouble: 12, autoLock: 15, logo: '' };
}
function log(text) {
  if (!DB) return;
  DB.activity.unshift({ id: uid('a'), at: Date.now(), text });
  DB.activity = DB.activity.slice(0, 200);
  saveDB();
}
function blankDB(biz) {
  return {
    settings: { biz: biz || 'My business', weekStart: 1, timeFormat: '12', otDaily: 8, otDouble: 12, autoLock: 15, logo: '' },
    users: [], shifts: [], punches: [], timeoff: [], announce: [], activity: []
  };
}

/* ===================== demo ===================== */
async function loadDemo() {
  if (DB && !confirm('Load the demo business? Anything in this browser now is replaced.')) return;
  const wk = startOfWeek(todayISO(), 1);
  const mk = async (first, last, email, role, rate, perms) => {
    const u = { id: uid('u'), firstName: first, lastName: last, email, role, rate, perms: perms || {} };
    await setPassword(u, 'demo1234');
    return u;
  };
  const owner = await mk('Alex', 'Rivera', 'owner@demo.test', 'owner', 0);
  const mgr = await mk('Priya', 'Shah', 'manager@demo.test', 'manager', 21, { employees: true, schedule: true, timeoff: true, timesheets: true, announce: true });
  const m1 = await mk('Marcus', 'Bell', 'marcus@demo.test', 'employee', 17);
  const m2 = await mk('Dana', 'Kim', 'dana@demo.test', 'employee', 16.5);
  const m3 = await mk('Luis', 'Ortiz', 'luis@demo.test', 'employee', 16);

  const shifts = [];
  const add = (empId, day, start, end, pos) => shifts.push({
    id: uid('s'), empId, date: addDays(wk, day), start, end, pos, note: '', status: 'published'
  });
  add(m1.id, 0, '09:00', '17:00', 'Line cook');
  add(m2.id, 0, '11:00', '19:00', 'Server');
  add(m3.id, 1, '08:00', '14:00', 'Prep');
  add(m1.id, 1, '16:00', '22:00', 'Line cook');
  add(null, 2, '10:00', '18:00', 'Server');
  add(m2.id, 3, '12:00', '20:00', 'Server');
  add(null, 4, '17:00', '23:00', 'Bar');
  add(m3.id, 4, '17:00', '23:00', 'Bar');
  add(m1.id, 5, '10:00', '18:00', 'Line cook');
  add(m2.id, 6, '10:00', '16:00', 'Server');

  DB = {
    settings: { biz: 'Bluebird Diner (demo)', weekStart: 1, timeFormat: '12', otDaily: 8, otDouble: 12, autoLock: 15, logo: '', demo: true },
    users: [owner, mgr, m1, m2, m3],
    shifts,
    punches: [
      { id: uid('p'), empId: m1.id, date: addDays(todayISO(), -1), in: '09:02', out: '17:05', breaks: [], status: 'approved' },
      { id: uid('p'), empId: m2.id, date: todayISO(), in: '11:00', out: '', breaks: [], status: 'pending' }
    ],
    timeoff: [{ id: uid('t'), empId: m3.id, from: addDays(todayISO(), 8), to: addDays(todayISO(), 10), type: 'Vacation', status: 'pending' }],
    announce: [{ id: uid('n'), at: Date.now() - 3600e3, by: 'Priya Shah', text: 'Stock take Saturday at 4pm. Two people needed.' }],
    activity: []
  };
  saveDB();
  startSession(owner.id);
  idleAt = Date.now();
  location.hash = '#/dashboard';
  render();
  toast('Demo loaded. You are logged in as the owner.');
}

/* ===================== passwords ===================== */
const enc = new TextEncoder();
const salt = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
async function hash(pw, s) {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(s + '|' + pw));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function setPassword(user, pw) {
  user.salt = salt();
  user.hash = await hash(pw, user.salt);
}

/* ===================== session ===================== */
const SESS = 'su_session';
function currentUser() {
  try {
    const s = JSON.parse(sessionStorage.getItem(SESS));
    if (!s || !DB) return null;
    if (Date.now() - s.at > 72 * 3600e3) { sessionStorage.removeItem(SESS); return null; }
    return DB.users.find(x => x.id === s.id && !x.disabled) || null;
  } catch (e) { return null; }
}
const startSession = id => sessionStorage.setItem(SESS, JSON.stringify({ id, at: Date.now() }));
const endSession = () => sessionStorage.removeItem(SESS);

let idleAt = Date.now();
['click', 'keydown', 'touchstart', 'mousemove'].forEach(ev =>
  document.addEventListener(ev, () => { idleAt = Date.now(); }, { passive: true }));
setInterval(() => {
  const u = currentUser();
  if (!u) return;
  if (Date.now() - idleAt > (Number(settings().autoLock) || 15) * 60000) {
    endSession();
    toast('Locked after inactivity.');
    render();
  }
}, 30000);

/* ===================== permissions ===================== */
const PERMS = ['employees', 'schedule', 'timeoff', 'timesheets', 'payrates', 'settings', 'announce'];
function can(u, what) {
  if (!u) return false;
  if (u.role === 'owner') return true;
  if (u.role === 'manager') return !!(u.perms || {})[what];
  return false;
}

/* ===================== ui bits ===================== */
function toast(msg, kind) {
  const t = document.createElement('div');
  t.className = 'toast' + (kind ? ' ' + kind : '');
  t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => t.remove(), 3400);
}
function modal(title, body, mount, wide) {
  const root = $('#modal-root');
  root.innerHTML = '<div class="modal-backdrop"><div class="modal' + (wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' +
    '<div class="modal-head"><h2>' + esc(title) + '</h2><button class="icon-btn" id="mx" aria-label="Close">✕</button></div>' +
    '<div class="modal-body">' + body + '</div></div></div>';
  const close = () => { root.innerHTML = ''; };
  $('#mx').onclick = close;
  $('.modal-backdrop').addEventListener('click', e => { if (e.target.classList.contains('modal-backdrop')) close(); });
  if (mount) mount(root, close);
  return close;
}
const avatar = u => '<span class="avatar">' + esc(initials(u)) + '</span>';
const route = () => location.hash.replace(/^#\/?/, '').split('/');
const logo = () => (settings().logo || 'mark.png');

/* ===================== views ===================== */
const VIEWS = {};

VIEWS.dashboard = {
  render(el, u) {
    const t = todayISO();
    const mine = DB.shifts.filter(s => s.date === t && s.empId === u.id).sort((a, b) => toMin(a.start) - toMin(b.start));
    const openToday = DB.shifts.filter(s => s.date === t && !s.empId && s.status === 'published');
    const clockedIn = DB.punches.filter(p => p.date === t && p.in && !p.out);
    const pending = DB.punches.filter(p => p.status === 'pending');
    const unfilled = DB.shifts.filter(s => s.date >= t && !s.empId && s.status === 'published');

    const mineList = mine.length
      ? '<ul class="list">' + mine.map(s => '<li><span><b>' + esc(fmtTime(s.start)) + ' – ' + esc(fmtTime(s.end)) + '</b><br><small class="muted">' + esc(s.pos || '') + ' ' + esc(s.note || '') + '</small></span><span class="pill ' + esc(s.status) + '">' + esc(s.status) + '</span></li>').join('') + '</ul>'
      : '<p class="muted">No shifts for you today.</p>';

    const openList = openToday.length
      ? '<div class="card" style="margin-top:1rem"><h3>Open shifts today</h3><ul class="list">' +
        openToday.map(s => '<li><span><b>' + esc(fmtTime(s.start)) + ' – ' + esc(fmtTime(s.end)) + '</b></span><button class="btn btn-sm btn-primary" data-claim="' + s.id + '">Claim</button></li>').join('') +
        '</ul></div>'
      : '';

    const news = DB.announce.length
      ? '<div class="card" style="margin-top:1rem"><h3>Announcements</h3><ul class="list">' +
        DB.announce.slice(0, 4).map(a => '<li><span>' + esc(a.text) + '<br><small class="muted">' + esc(timeAgo(a.at)) + '</small></span></li>').join('') +
        '</ul></div>'
      : '';

    const demoNote = settings().demo
      ? '<div class="banner warn">This is the demo business. Erase it in Settings when you are ready to start your own.</div>'
      : '';

    el.innerHTML = demoNote +
      '<div class="banner info">Today is ' + esc(fmtLong(t)) + '. Welcome back, ' + esc(u.firstName || u.email) + '.</div>' +
      '<div class="grid3">' +
        '<div class="stat"><div class="k">On the clock now</div><div class="v">' + clockedIn.length + '</div></div>' +
        '<div class="stat"><div class="k">Unfilled shifts ahead</div><div class="v' + (unfilled.length ? ' warn' : '') + '">' + unfilled.length + '</div></div>' +
        '<div class="stat"><div class="k">Hours awaiting approval</div><div class="v' + (pending.length ? ' warn' : '') + '">' + pending.length + '</div></div>' +
      '</div>' +
      '<div class="card" style="margin-top:1rem"><h3>My shifts today</h3>' + mineList + '</div>' +
      openList + news;

    $$('[data-claim]', el).forEach(b => b.onclick = () => {
      const s = DB.shifts.find(x => x.id === b.dataset.claim);
      if (!s) return;
      s.empId = u.id;
      log(fullName(u) + ' claimed an open shift on ' + s.date);
      saveDB(); toast('Shift claimed.'); render();
    });
  }
};

VIEWS.schedule = {
  guard: u => can(u, 'schedule'),
  render(el, u) {
    const parts = route();
    const anchor = startOfWeek(parts[1] || todayISO(), settings().weekStart);
    const days = [...Array(7)].map((_, i) => addDays(anchor, i));
    const emps = DB.users.filter(x => !x.disabled).sort((a, b) => fullName(a).localeCompare(fullName(b)));
    const weekShifts = DB.shifts.filter(s => days.includes(s.date));
    const drafts = weekShifts.filter(s => s.status === 'draft').length;

    const rows = emps.map(e => {
      const cells = days.map(d => {
        const list = DB.shifts.filter(s => s.date === d && s.empId === e.id);
        return '<td class="dropzone" data-date="' + d + '" data-emp="' + e.id + '">' +
          list.map(s => chipHTML(s, e.id)).join('') +
          '<button class="celladd" data-add="' + d + '" data-emp="' + e.id + '" aria-label="Add shift">+</button></td>';
      }).join('');
      return '<tr><td><div class="row">' + avatar(e) + '<span>' + esc(fullName(e)) + '</span></div></td>' + cells + '</tr>';
    }).join('');

    const openCells = days.map(d => {
      const list = DB.shifts.filter(s => s.date === d && !s.empId);
      return '<td class="dropzone" data-date="' + d + '" data-emp="">' +
        list.map(s => chipHTML(s, '')).join('') +
        '<button class="celladd" data-add="' + d + '" data-emp="" aria-label="Add open shift">+</button></td>';
    }).join('');

    el.innerHTML =
      '<div class="spread"><div class="row">' +
        '<button class="btn btn-sm" id="prev">‹ Prev</button>' +
        '<strong>' + esc(fmtDate(days[0])) + ' – ' + esc(fmtDate(days[6])) + '</strong>' +
        '<button class="btn btn-sm" id="next">Next ›</button>' +
        '<button class="btn btn-sm" id="today">This week</button>' +
      '</div><div class="row">' +
        '<button class="btn btn-sm" id="copy">Copy last week</button>' +
        '<button class="btn btn-sm btn-primary" id="publish">Publish week</button>' +
      '</div></div>' +
      (drafts ? '<div class="banner warn" style="margin-top:.75rem">' + drafts + ' draft shift(s) not visible to staff yet.</div>' : '') +
      '<div class="schedwrap" style="margin-top:.75rem"><table class="sched"><thead><tr><th>Employee</th>' +
      days.map(d => '<th' + (d === todayISO() ? ' class="today"' : '') + '>' + esc(fmtDate(d)) + '</th>').join('') +
      '</tr></thead><tbody>' + rows +
      '<tr><td><b>Open shifts</b></td>' + openCells + '</tr></tbody></table></div>';

    const go = d => { location.hash = '#/schedule/' + d; };
    $('#prev').onclick = () => go(addDays(anchor, -7));
    $('#next').onclick = () => go(addDays(anchor, 7));
    $('#today').onclick = () => go(startOfWeek(todayISO(), settings().weekStart));
    $('#copy').onclick = () => {
      const prev = days.map(d => addDays(d, -7));
      const src = DB.shifts.filter(s => prev.includes(s.date));
      if (!src.length) return toast('Last week is empty.', 'warn');
      src.forEach(s => DB.shifts.push(Object.assign({}, s, {
        id: uid('s'), date: days[prev.indexOf(s.date)], status: 'draft'
      })));
      saveDB(); log('Copied last week into ' + anchor); toast('Copied as drafts.'); render();
    };
    $('#publish').onclick = () => {
      const n = weekShifts.filter(s => s.status === 'draft');
      if (!n.length) return toast('Nothing to publish.', 'warn');
      n.forEach(s => s.status = 'published');
      saveDB(); log('Published week of ' + anchor); toast(n.length + ' shift(s) published.'); render();
    };

    $$('[data-add]', el).forEach(b => b.onclick = () => shiftModal(null, b.dataset.date, b.dataset.emp));
    $$('[data-shift]', el).forEach(b => b.onclick = e => {
      if (e.target.closest('[draggable]')) return;
      shiftModal(b.dataset.shift);
    });
    $$('.chip', el).forEach(c => {
      c.draggable = true;
      c.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain', c.dataset.shift));
    });
    $$('.dropzone', el).forEach(z => {
      z.addEventListener('dragover', e => { e.preventDefault(); z.classList.add('over'); });
      z.addEventListener('dragleave', () => z.classList.remove('over'));
      z.addEventListener('drop', e => {
        e.preventDefault(); z.classList.remove('over');
        const s = DB.shifts.find(x => x.id === e.dataTransfer.getData('text/plain'));
        if (!s) return;
        s.date = z.dataset.date; s.empId = z.dataset.emp || null;
        saveDB(); toast('Shift moved.'); render();
      });
    });

    function chipHTML(s, empId) {
      const clash = empId && DB.shifts.some(o => o.id !== s.id && o.empId === empId && o.date === s.date &&
        toMin(o.start) < toMin(s.end) && toMin(s.start) < toMin(o.end));
      return '<button class="chip ' + (s.empId ? esc(s.status) : 'open') + (clash ? ' conflict' : '') +
        '" data-shift="' + s.id + '"><span class="t">' + esc(fmtTime(s.start)) + '–' + esc(fmtTime(s.end)) +
        '</span>' + esc(s.pos || '') + '</button>';
    }

    function shiftModal(id, date, empId) {
      const s = id ? DB.shifts.find(x => x.id === id) : null;
      const opts = '<option value="">Open shift</option>' + emps.map(e =>
        '<option value="' + e.id + '"' + ((s ? s.empId : empId) === e.id ? ' selected' : '') + '>' + esc(fullName(e)) + '</option>').join('');
      modal(s ? 'Edit shift' : 'Add shift',
        '<div class="field"><label>Employee</label><select id="f-emp">' + opts + '</select></div>' +
        '<div class="field"><label>Date</label><input type="date" id="f-date" value="' + esc(s ? s.date : date) + '"></div>' +
        '<div class="row"><div class="field" style="flex:1"><label>Start</label><input type="time" id="f-start" value="' + esc(s ? s.start : '09:00') + '"></div>' +
        '<div class="field" style="flex:1"><label>End</label><input type="time" id="f-end" value="' + esc(s ? s.end : '17:00') + '"></div></div>' +
        '<div class="field"><label>Position</label><input id="f-pos" value="' + esc(s ? s.pos : '') + '"></div>' +
        '<div class="field"><label>Note</label><input id="f-note" value="' + esc(s ? s.note : '') + '"></div>' +
        '<div class="row"><button class="btn btn-primary" id="f-save">Save</button>' +
        (s ? '<button class="btn btn-danger" id="f-del">Delete</button>' : '') + '</div>',
        (root, close) => {
          $('#f-save').onclick = () => {
            const emp = $('#f-emp').value || null;
            const rec = s || { id: uid('s'), status: 'draft' };
            rec.empId = emp;
            rec.date = $('#f-date').value;
            rec.start = $('#f-start').value;
            rec.end = $('#f-end').value;
            rec.pos = $('#f-pos').value.trim();
            rec.note = $('#f-note').value.trim();
            if (!rec.date || !rec.start || !rec.end) return toast('Date and times are required.', 'warn');
            if (!s) DB.shifts.push(rec);
            saveDB(); close(); toast('Shift saved.'); render();
          };
          if (s) $('#f-del').onclick = () => {
            DB.shifts = DB.shifts.filter(x => x.id !== s.id);
            saveDB(); close(); toast('Shift deleted.'); render();
          };
        });
    }
  }
};

VIEWS.employees = {
  guard: u => can(u, 'employees'),
  render(el, u) {
    const list = DB.users.length
      ? DB.users.map(x => '<tr><td><div class="row">' + avatar(x) + '<span>' + esc(fullName(x)) + '</span></div></td>' +
        '<td><span class="pill ' + (x.role === 'owner' ? 'published' : 'draft') + '">' + esc(x.role) + '</span></td>' +
        '<td>' + (can(u, 'payrates') ? esc(money(x.rate)) : '—') + '</td><td>' + esc(x.email) + '</td>' +
        '<td><button class="btn btn-sm" data-edit="' + x.id + '">Edit</button></td></tr>').join('')
      : '<tr><td colspan="5" class="empty">No employees yet.</td></tr>';

    el.innerHTML = '<div class="spread"><h2>Employees</h2><button class="btn btn-primary" id="add">Add employee</button></div>' +
      '<div class="tablewrap" style="margin-top:.75rem"><table><thead><tr><th>Name</th><th>Role</th><th>Rate</th><th>Email</th><th></th></tr></thead><tbody>' +
      list + '</tbody></table></div>';

    $('#add').onclick = () => edit(null);
    $$('[data-edit]', el).forEach(b => b.onclick = () => edit(b.dataset.edit));

    function edit(id) {
      const x = id ? DB.users.find(v => v.id === id) : null;
      modal(x ? 'Edit employee' : 'Add employee',
        '<div class="row"><div class="field" style="flex:1"><label>First name</label><input id="f1" value="' + esc(x ? x.firstName : '') + '"></div>' +
        '<div class="field" style="flex:1"><label>Last name</label><input id="f2" value="' + esc(x ? x.lastName : '') + '"></div></div>' +
        '<div class="field"><label>Email (used to log in)</label><input id="f3" type="email" value="' + esc(x ? x.email : '') + '"></div>' +
        '<div class="row"><div class="field" style="flex:1"><label>Pay rate</label><input id="f4" type="number" step="0.01" value="' + esc(x ? x.rate : '') + '"></div>' +
        '<div class="field" style="flex:1"><label>Role</label><select id="f5"><option value="employee"' + (x && x.role === 'employee' ? ' selected' : '') + '>Employee</option>' +
        '<option value="manager"' + (x && x.role === 'manager' ? ' selected' : '') + '>Manager</option>' +
        '<option value="owner"' + (x && x.role === 'owner' ? ' selected' : '') + '>Owner</option></select></div></div>' +
        '<fieldset><legend>Manager permissions</legend>' + PERMS.map(p =>
          '<label class="check"><input type="checkbox" data-perm="' + p + '"' + (x && (x.perms || {})[p] ? ' checked' : '') + '> ' + p + '</label>').join('') + '</fieldset>' +
        '<div class="field"><label>' + (x ? 'New password (blank = keep)' : 'Temporary password') + '</label><input id="f6" type="text"></div>' +
        '<div class="row"><button class="btn btn-primary" id="save">Save</button>' +
        (x && x.role !== 'owner' ? '<button class="btn btn-danger" id="del">Delete</button>' : '') + '</div>',
        (root, close) => {
          $('#save').onclick = async () => {
            const email = $('#f3').value.trim().toLowerCase();
            const pw = $('#f6').value;
            if (!$('#f1').value.trim() || !email) return toast('Name and email are required.', 'warn');
            if (!x && pw.length < 8) return toast('Password must be at least 8 characters.', 'warn');
            const rec = x || { id: uid('u'), perms: {} };
            rec.firstName = $('#f1').value.trim();
            rec.lastName = $('#f2').value.trim();
            rec.email = email;
            rec.rate = Number($('#f4').value) || 0;
            rec.role = $('#f5').value;
            rec.perms = {};
            $$('[data-perm]', root).forEach(c => { if (c.checked) rec.perms[c.dataset.perm] = true; });
            if (pw) { if (pw.length < 8) return toast('Password must be at least 8 characters.', 'warn'); await setPassword(rec, pw); }
            if (!x) { DB.users.push(rec); log('Added employee ' + fullName(rec)); }
            saveDB(); close(); toast('Saved.'); render();
          };
          if (x) $('#del').onclick = () => {
            DB.users = DB.users.filter(v => v.id !== x.id);
            DB.shifts.forEach(s => { if (s.empId === x.id) s.empId = null; });
            saveDB(); close(); toast('Employee deleted.'); render();
          };
        });
    }
  }
};

VIEWS.timeclock = {
  render(el, u) {
    const t = todayISO();
    const p = DB.punches.find(x => x.empId === u.id && x.date === t && !x.out);
    const done = DB.punches.filter(x => x.empId === u.id && x.date === t && x.out);

    const past = done.length
      ? '<div class="card" style="margin-top:1rem"><h3>Finished today</h3><ul class="list">' +
        done.map(x => '<li>' + esc(fmtTime(x.in)) + ' – ' + esc(fmtTime(x.out)) + ' · ' + num(hrsOf(x.in, x.out)) + ' h</li>').join('') +
        '</ul></div>'
      : '';

    const controls = p
      ? '<p>Clocked in since ' + esc(fmtTime(p.in)) + '</p><div class="row" style="justify-content:center">' +
        '<button class="btn" id="brk">' + (p.breakStart ? 'End break' : 'Start break') + '</button>' +
        '<button class="btn btn-danger" id="out">Clock out</button></div>'
      : '<button class="btn btn-primary" id="in">Clock in</button>';

    el.innerHTML = '<div class="card center"><h2>Time clock</h2><p class="muted">' + esc(fmtLong(t)) + '</p>' +
      '<div class="bigclock" id="clk">' + (p ? esc(p.in) : '—') + '</div>' + controls + '</div>' + past;

    const tick = setInterval(() => {
      const c = $('#clk');
      if (!c || !p) return;
      const secs = Math.floor((Date.now() - toMin(p.in) * 60000 - new Date().setHours(0, 0, 0, 0)) / 1000);
      c.textContent = pad(Math.floor(secs / 3600)) + ':' + pad(Math.floor(secs / 60) % 60) + ':' + pad(secs % 60);
    }, 1000);

    if ($('#in')) $('#in').onclick = () => {
      DB.punches.push({ id: uid('p'), empId: u.id, date: t, in: nowHHMM(), out: '', breaks: [], status: 'pending' });
      saveDB(); log(fullName(u) + ' clocked in'); render();
    };
    if ($('#out')) $('#out').onclick = () => {
      p.out = nowHHMM(); p.breakStart = null;
      saveDB(); log(fullName(u) + ' clocked out'); render();
    };
    if ($('#brk')) $('#brk').onclick = () => {
      if (p.breakStart) {
        const mins = spanMin(p.breakStart, nowHHMM());
        p.breaks.push({ in: p.breakStart, out: nowHHMM() });
        p.breakStart = null;
        toast('Break: ' + mins + ' min.');
      } else { p.breakStart = nowHHMM(); }
      saveDB(); render();
    };
    window.addEventListener('hashchange', () => clearInterval(tick), { once: true });
  }
};

VIEWS.timesheets = {
  guard: u => can(u, 'timesheets'),
  render(el, u) {
    const anchor = startOfWeek(route()[1] || todayISO(), settings().weekStart);
    const days = [...Array(7)].map((_, i) => addDays(anchor, i));
    const rows = DB.punches.filter(p => days.includes(p.date)).sort((a, b) => a.date.localeCompare(b.date));
    const total = rows.reduce((n, p) => n + (p.out ? hrsOf(p.in, p.out) : 0), 0);

    const body = rows.length
      ? rows.map(p => {
          const e = DB.users.find(x => x.id === p.empId);
          return '<tr><td>' + esc(fullName(e)) + '</td><td>' + esc(fmtDate(p.date)) + '</td><td>' + esc(fmtTime(p.in)) +
            '</td><td>' + (p.out ? esc(fmtTime(p.out)) : '—') + '</td><td>' + (p.out ? num(hrsOf(p.in, p.out)) : '—') +
            '</td><td><span class="pill ' + esc(p.status) + '">' + esc(p.status) + '</span></td>' +
            '<td><button class="btn btn-sm" data-ap="' + p.id + '">' + (p.status === 'approved' ? 'Undo' : 'Approve') + '</button></td></tr>';
        }).join('')
      : '<tr><td colspan="7" class="empty">No entries this week.</td></tr>';

    el.innerHTML = '<div class="spread"><h2>Timesheets</h2><div class="row">' +
      '<button class="btn btn-sm" id="prev">‹</button><strong>' + esc(fmtDate(days[0])) + ' – ' + esc(fmtDate(days[6])) + '</strong>' +
      '<button class="btn btn-sm" id="next">›</button>' +
      '<button class="btn btn-sm btn-primary" id="all">Approve all</button></div></div>' +
      '<div class="tablewrap" style="margin-top:.75rem"><table><thead><tr><th>Employee</th><th>Date</th><th>In</th><th>Out</th><th>Hours</th><th>Status</th><th></th></tr></thead><tbody>' +
      body + '</tbody></table></div><p class="muted" style="margin-top:.5rem">Total ' + num(total) + ' hours.</p>';

    $('#prev').onclick = () => location.hash = '#/timesheets/' + addDays(anchor, -7);
    $('#next').onclick = () => location.hash = '#/timesheets/' + addDays(anchor, 7);
    $('#all').onclick = () => {
      rows.forEach(p => { if (p.out) p.status = 'approved'; });
      saveDB(); log('Approved all timesheets for ' + anchor); toast('Approved.'); render();
    };
    $$('[data-ap]', el).forEach(b => b.onclick = () => {
      const p = DB.punches.find(x => x.id === b.dataset.ap);
      p.status = p.status === 'approved' ? 'pending' : 'approved';
      saveDB(); render();
    });
  }
};

VIEWS.timeoff = {
  render(el, u) {
    const mine = DB.timeoff.filter(r => r.empId === u.id);
    const waiting = can(u, 'timeoff') ? DB.timeoff.filter(r => r.status === 'pending') : [];

    const mineList = mine.length
      ? '<ul class="list">' + mine.map(r => '<li><span>' + esc(fmtDate(r.from)) + ' – ' + esc(fmtDate(r.to)) +
        '<br><small class="muted">' + esc(r.type) + '</small></span><span class="pill ' +
        (r.status === 'approved' ? 'published' : r.status === 'denied' ? 'bad' : 'pending') + '">' + esc(r.status) + '</span></li>').join('') + '</ul>'
      : '<p class="muted">Nothing requested.</p>';

    const waitList = waiting.length
      ? '<div class="card" style="margin-top:1rem"><h3>All requests</h3><ul class="list">' +
        waiting.map(r => {
          const e = DB.users.find(x => x.id === r.empId);
          return '<li><span><b>' + esc(fullName(e)) + '</b><br>' + esc(fmtDate(r.from)) + ' – ' + esc(fmtDate(r.to)) +
            ' · ' + esc(r.type) + '</span><span class="row">' +
            '<button class="btn btn-sm" data-yes="' + r.id + '">Approve</button>' +
            '<button class="btn btn-sm" data-no="' + r.id + '">Deny</button></span></li>';
        }).join('') + '</ul></div>'
      : '';

    el.innerHTML = '<div class="spread"><h2>Time off</h2><button class="btn btn-primary" id="req">Request time off</button></div>' +
      '<div class="card" style="margin-top:.75rem"><h3>My requests</h3>' + mineList + '</div>' + waitList;

    $('#req').onclick = () => modal('Request time off',
      '<div class="row"><div class="field" style="flex:1"><label>From</label><input type="date" id="r1" value="' + todayISO() + '"></div>' +
      '<div class="field" style="flex:1"><label>To</label><input type="date" id="r2" value="' + todayISO() + '"></div></div>' +
      '<div class="field"><label>Type</label><select id="r3"><option>Vacation</option><option>Sick</option><option>Personal</option></select></div>' +
      '<button class="btn btn-primary" id="r4">Submit</button>',
      (root, close) => {
        $('#r4').onclick = () => {
          DB.timeoff.push({ id: uid('t'), empId: u.id, from: $('#r1').value, to: $('#r2').value, type: $('#r3').value, status: 'pending' });
          saveDB(); log(fullName(u) + ' requested time off'); close(); toast('Request sent.'); render();
        };
      });
    $$('[data-yes]', el).forEach(b => b.onclick = () => set(b.dataset.yes, 'approved'));
    $$('[data-no]', el).forEach(b => b.onclick = () => set(b.dataset.no, 'denied'));
    function set(id, s) {
      const r = DB.timeoff.find(x => x.id === id);
      if (!r) return;
      r.status = s; saveDB(); toast('Request ' + s + '.'); render();
    }
  }
};

VIEWS.announce = {
  render(el, u) {
    const list = DB.announce.length
      ? DB.announce.map(a => '<li><span>' + esc(a.text) + '<br><small class="muted">' + esc(a.by) + ' · ' + esc(timeAgo(a.at)) + '</small></span></li>').join('')
      : '<li class="muted">Nothing posted yet.</li>';

    el.innerHTML = '<h2>Announcements</h2>' +
      (can(u, 'announce') ? '<div class="card"><textarea id="txt" placeholder="Message the whole team"></textarea><button class="btn btn-primary" id="post" style="margin-top:.5rem">Post to everyone</button></div>' : '') +
      '<div class="card" style="margin-top:1rem"><ul class="list">' + list + '</ul></div>';

    if ($('#post')) $('#post').onclick = () => {
      const v = $('#txt').value.trim();
      if (!v) return;
      DB.announce.unshift({ id: uid('n'), at: Date.now(), by: fullName(u), text: v });
      saveDB(); log('Announcement posted'); toast('Posted.'); render();
    };
  }
};

VIEWS.settings = {
  guard: u => can(u, 'settings'),
  render(el, u) {
    const s = settings();
    const weekOpts = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      .map((d, i) => '<option value="' + i + '"' + (s.weekStart === i ? ' selected' : '') + '>' + d + '</option>').join('');

    el.innerHTML = '<h2>Settings</h2><div class="card">' +
      '<div class="field"><label>Business name</label><input id="s1" value="' + esc(s.biz) + '"></div>' +
      '<div class="field"><label>Logo</label><div class="row"><img src="' + esc(logo()) + '" alt="" style="width:56px;height:56px;border-radius:12px;object-fit:cover">' +
      '<input type="file" id="s2" accept="image/*" style="max-width:220px"></div></div>' +
      '<div class="row"><div class="field" style="flex:1"><label>Week starts</label><select id="s3">' + weekOpts + '</select></div>' +
      '<div class="field" style="flex:1"><label>Clock format</label><select id="s4">' +
      '<option value="12"' + (s.timeFormat === '12' ? ' selected' : '') + '>1:32 PM</option>' +
      '<option value="24"' + (s.timeFormat === '24' ? ' selected' : '') + '>13:32</option></select></div></div>' +
      '<div class="row"><div class="field" style="flex:1"><label>Daily overtime after (h)</label><input id="s5" type="number" value="' + esc(s.otDaily) + '"></div>' +
      '<div class="field" style="flex:1"><label>Double time after (h)</label><input id="s6" type="number" value="' + esc(s.otDouble) + '"></div>' +
      '<div class="field" style="flex:1"><label>Auto-lock (min)</label><input id="s7" type="number" value="' + esc(s.autoLock) + '"></div></div>' +
      '<button class="btn btn-primary" id="save">Save settings</button></div>' +
      '<div class="card" style="margin-top:1rem"><h3>Backup</h3><p class="muted">Everything lives in this browser. Download a backup weekly.</p>' +
      '<div class="row"><button class="btn" id="dl">Download backup</button><input type="file" id="up" accept=".json" style="max-width:220px"></div></div>' +
      '<div class="card" style="margin-top:1rem"><h3>Demo</h3><p class="muted">Load a sample diner to look around. It replaces what is in this browser.</p>' +
      '<button class="btn" id="demo">Load demo business</button></div>' +
      '<div class="card" style="margin-top:1rem"><h3>Danger zone</h3><button class="btn btn-danger" id="erase">Erase all business data</button></div>';

    $('#save').onclick = () => {
      DB.settings.biz = $('#s1').value.trim() || 'My business';
      DB.settings.weekStart = Number($('#s3').value);
      DB.settings.timeFormat = $('#s4').value;
      DB.settings.otDaily = Number($('#s5').value) || 8;
      DB.settings.otDouble = Number($('#s6').value) || 12;
      DB.settings.autoLock = Number($('#s7').value) || 15;
      saveDB(); toast('Settings saved.'); render();
    };
    $('#s2').onchange = e => {
      const f = e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => { DB.settings.logo = r.result; saveDB(); toast('Logo updated.'); render(); };
      r.readAsDataURL(f);
    };
    $('#dl').onclick = () => {
      const blob = new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'staff-u-lator-backup-' + todayISO() + '.json';
      a.click(); URL.revokeObjectURL(a.href);
    };
    $('#up').onchange = e => {
      const f = e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const d = JSON.parse(r.result);
          if (!d.users) throw 0;
          DB = d; saveDB(); toast('Backup restored.'); render();
        } catch (err) { toast('That file is not a backup.', 'bad'); }
      };
      r.readAsText(f);
    };
    $('#demo').onclick = loadDemo;
    $('#erase').onclick = () => {
      if (!confirm('Delete all employees, shifts, hours and messages? Your login survives.')) return;
      const keep = DB.users.filter(x => x.role === 'owner');
      DB = blankDB(settings().biz);
      DB.users = keep;
      saveDB(); toast('Business data erased.'); location.hash = '#/dashboard'; render();
    };
  }
};

VIEWS.me = {
  render(el, u) {
    el.innerHTML = '<h2>My account</h2><div class="card"><div class="row">' + avatar(u) +
      '<div><b>' + esc(fullName(u)) + '</b><br><small class="muted">' + esc(u.email) + ' · ' + esc(u.role) + '</small></div></div>' +
      '<div class="row" style="margin-top:1rem"><button class="btn" id="theme">Toggle dark mode</button>' +
      '<button class="btn" id="out">Log out</button></div></div>';
    $('#theme').onclick = () => {
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      document.documentElement.setAttribute('data-theme', dark ? 'light' : 'dark');
      localStorage.setItem('staffulator_theme', dark ? 'light' : 'dark');
    };
    $('#out').onclick = () => { endSession(); render(); };
  }
};

/* ===================== auth screens ===================== */
function renderWelcome(app) {
  app.innerHTML = '<div class="auth"><div class="card"><img class="bigmark" src="icon-1024.png" alt="">' +
    '<h1>Staff-U-Lator</h1><p class="muted">Set up your business on this device. Nothing leaves it.</p>' +
    '<div class="field"><label>Business name</label><input id="w1" placeholder="Bluebird Cafe"></div>' +
    '<div class="field"><label>Your name</label><input id="w2" placeholder="Sam Rivera"></div>' +
    '<div class="field"><label>Email</label><input id="w3" type="email" placeholder="you@example.com"></div>' +
    '<div class="field"><label>Password (8+ characters)</label><input id="w4" type="password"></div>' +
    '<button class="btn btn-primary" id="go" style="width:100%">Create business</button>' +
    '<button class="btn" id="demo" style="width:100%;margin-top:.5rem">Load demo business</button>' +
    '<p class="muted" style="margin-top:.75rem;font-size:.8rem">The demo is a sample diner you can poke at before committing.</p></div></div>';
  $('#go').onclick = async () => {
    const biz = $('#w1').value.trim(), name = $('#w2').value.trim(), email = $('#w3').value.trim().toLowerCase(), pw = $('#w4').value;
    if (!biz || !name || !email) return toast('Fill in every field.', 'warn');
    if (pw.length < 8) return toast('Password must be at least 8 characters.', 'warn');
    DB = blankDB(biz);
    const owner = { id: uid('u'), firstName: name, lastName: '', email, role: 'owner', rate: 0, perms: {} };
    await setPassword(owner, pw);
    DB.users.push(owner);
    saveDB(); log('Business created');
    startSession(owner.id);
    location.hash = '#/dashboard';
    render();
  };
  $('#demo').onclick = loadDemo;
}

function renderLogin(app) {
  app.innerHTML = '<div class="auth"><div class="card"><img class="bigmark" src="icon-1024.png" alt="">' +
    '<h1>' + esc(settings().biz) + '</h1><p class="muted">Log in to continue.</p>' +
    '<div class="field"><label>Email</label><input id="l1" type="email" autocomplete="username"></div>' +
    '<div class="field"><label>Password</label><input id="l2" type="password" autocomplete="current-password"></div>' +
    '<button class="btn btn-primary" id="go" style="width:100%">Log in</button>' +
    '<button class="btn" id="demo" style="width:100%;margin-top:.5rem">Load demo business</button></div></div>';
  const submit = async () => {
    const email = $('#l1').value.trim().toLowerCase(), pw = $('#l2').value;
    const u = DB.users.find(x => x.email === email && !x.disabled);
    if (!u) return toast('No account with that email.', 'bad');
    const h = await hash(pw, u.salt || '');
    if (h !== u.hash) return toast('Wrong password.', 'bad');
    startSession(u.id); idleAt = Date.now();
    location.hash = '#/dashboard'; render();
  };
  $('#go').onclick = submit;
  $('#l2').onkeydown = e => { if (e.key === 'Enter') submit(); };
  $('#demo').onclick = loadDemo;
}

/* ===================== shell ===================== */
const NAV = [
  ['dashboard', 'Dashboard', '▦'],
  ['schedule', 'Schedule', '▤'],
  ['employees', 'Employees', '☰'],
  ['timeclock', 'Time clock', '◷'],
  ['timesheets', 'Timesheets', '▥'],
  ['timeoff', 'Time off', '✈'],
  ['announce', 'Announcements', '✉'],
  ['settings', 'Settings', '⚙'],
  ['me', 'My account', '☺']
];

function render() {
  const app = $('#app');
  if (!DB) { renderWelcome(app); return; }
  const u = currentUser();
  if (!u) { renderLogin(app); return; }

  const r = route()[0] || 'dashboard';
  const pending = can(u, 'timesheets') ? DB.punches.filter(p => p.status === 'pending').length : 0;
  const links = NAV.map(([id, label, ic]) => '<a class="navlink' + (r === id ? ' active' : '') + '" href="#/' + id + '">' +
    '<span class="ic">' + ic + '</span>' + esc(label) +
    (id === 'timesheets' && pending ? '<span class="badge">' + pending + '</span>' : '') + '</a>').join('');

  app.innerHTML = '<div class="shell"><nav class="sidebar" id="sb">' +
    '<div class="brand"><img class="mark" src="' + esc(logo()) + '" alt=""><span>' + esc(settings().biz) + '</span></div>' +
    links +
    '</nav><div class="main"><div class="topbar"><button class="btn btn-sm hamburger" id="hbg" aria-label="Menu">☰</button>' +
    '<span class="bizname">' + esc(settings().biz) + '</span><span style="flex:1"></span>' + avatar(u) + '</div>' +
    '<div class="content" id="content"></div></div></div>';

  $('#hbg').onclick = () => $('#sb').classList.toggle('open');
  $$('.navlink').forEach(a => a.onclick = () => $('#sb').classList.remove('open'));

  const view = VIEWS[r] || VIEWS.dashboard;
  const el = $('#content');
  if (view.guard && !view.guard(u)) {
    el.innerHTML = '<div class="card"><p>You do not have access to that page.</p></div>';
    return;
  }
  view.render(el, u);
}

/* ===================== boot ===================== */
loadDB();
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
render();
