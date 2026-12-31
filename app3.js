'use strict';
window.__suBooted = true;

const sb = window.supabase.createClient(window.SUPA_URL, window.SUPA_ANON, {
  auth: { persistSession: true, autoRefreshToken: true }
});

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const todayISO = () => iso(new Date());
const nowHHMM = () => pad(new Date().getHours()) + ':' + pad(new Date().getMinutes());
const parseISO = s => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (s, n) => {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
const fmtDate = s => s ? parseISO(s).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : '—';
const fmtLong = s => s ? parseISO(s).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) : '—';
const startOfWeek = (s, ws) => {
  const d = parseISO(s);
  d.setDate(d.getDate() - ((d.getDay() - (ws || 0) + 7) % 7));
  return iso(d);
};
const toMin = t => {
  const [a, b] = String(t || '0:0').split(':').map(Number);
  return (a || 0) * 60 + (b || 0);
};
const spanMin = (a, b) => {
  let m = toMin(b) - toMin(a);
  if (m < 0) m += 1440;
  return m;
};
const breakMin = breaks => (breaks || []).reduce((acc, br) => {
  if (br && br.in && br.out) return acc + spanMin(br.in, br.out);
  return acc;
}, 0);
const hrsOf = (a, b, breaks) => Math.max(0, spanMin(a, b) - breakMin(breaks)) / 60;
const money = n => '$' + (Number(n) || 0).toFixed(2);
const num = n => (Number(n) || 0).toFixed(2);
const initials = u => (((u && u.first_name) || '?')[0] + ((u && u.last_name) || '')[0]).toUpperCase();
const fullName = u => u ? (((u.first_name || '') + ' ' + (u.last_name || '')).trim() || u.email) : 'Open shift';
const route = () => location.hash.replace(/^#\/?/, '').split('/');

function fmtTime(t) {
  const p = String(t || '').split(':');
  const h0 = Number(p[0]), m = Number(p[1]);
  if (isNaN(h0)) return t || '—';
  if (BIZ && BIZ.time_format === '24') return pad(h0) + ':' + pad(m || 0);
  const h = h0 % 12 || 12;
  return h + ':' + pad(m || 0) + ' ' + (h0 < 12 ? 'AM' : 'PM');
}

let ME = null, BIZ = null, TEAM = [], DEMO = null, idleAt = Date.now();
const PERMS = ['employees', 'schedule', 'timeoff', 'timesheets', 'payrates', 'settings', 'announce'];
const can = what => {
  if (!ME) return false;
  if (ME.role === 'owner') return true;
  if (ME.role === 'manager') return !!(ME.perms || {})[what];
  return false;
};
const planOk = () => BIZ && (BIZ.sub_status === 'active' || BIZ.sub_status === 'trialing' || BIZ.plan === 'comp');

function toast(msg, kind) {
  const t = document.createElement('div');
  t.className = 'toast' + (kind ? ' ' + kind : '');
  t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => t.remove(), 3600);
}

function modal(title, body, mount, wide) {
  const root = $('#modal-root');
  root.innerHTML =
    '<div class="modal-backdrop"><div class="modal' + (wide ? ' wide' : '') + '">' +
    '<div class="modal-head"><h2>' + esc(title) + '</h2><button class="icon-btn" id="mx">✕</button></div>' +
    '<div class="modal-body">' + body + '</div></div></div>';
  const close = () => { root.innerHTML = ''; };
  $('#mx').onclick = close;
  $('.modal-backdrop').addEventListener('click', e => {
    if (e.target.classList.contains('modal-backdrop')) close();
  });
  if (mount) mount(root, close);
  return close;
}

const avatar = u => '<div class="avatar">' + esc(initials(u)) + '</div>';
const logo = () => (BIZ && BIZ.logo_url) || 'icon-1024.png';

/* ---------- demo sandbox ---------- */
function startDemo() {
  const t = todayISO();
  const wk = startOfWeek(t, 0);
  ME = {
    id: 'demo-owner',
    business_id: 'demo-biz',
    first_name: 'Sam',
    last_name: 'Rivera',
    email: 'sam@bluebirdcafe.demo',
    role: 'owner',
    rate: 28,
    active: true,
    perms: {}
  };
  BIZ = {
    id: 'demo-biz',
    name: 'Bluebird Cafe (Live Demo)',
    week_start: 0,
    time_format: '12',
    ot_daily: 8,
    ot_double: 12,
    employee_limit: 25,
    sub_status: 'active',
    plan: 'pro',
    auto_lock: 60
  };
  TEAM = [
    ME,
    { id: 'demo-2', business_id: 'demo-biz', first_name: 'Maya', last_name: 'Chen', email: 'maya@bluebirdcafe.demo', role: 'manager', rate: 23.5, active: true, perms: { schedule: true, timesheets: true, timeoff: true } },
    { id: 'demo-3', business_id: 'demo-biz', first_name: 'Jordan', last_name: 'Taylor', email: 'jordan@bluebirdcafe.demo', role: 'employee', rate: 18.5, active: true, perms: {} },
    { id: 'demo-4', business_id: 'demo-biz', first_name: 'Alex', last_name: 'Brooks', email: 'alex@bluebirdcafe.demo', role: 'employee', rate: 17.75, active: true, perms: {} }
  ];
  DEMO = {
    shifts: [
      { id: 's1', profile_id: 'demo-owner', date: t, start_time: '07:00', end_time: '15:00', note: 'Opening & Prep', status: 'published' },
      { id: 's2', profile_id: 'demo-2', date: t, start_time: '09:00', end_time: '17:00', note: 'Floor Lead', status: 'published' },
      { id: 's3', profile_id: 'demo-3', date: addDays(wk, 2), start_time: '11:00', end_time: '19:00', note: 'Barista', status: 'published' },
      { id: 's4', profile_id: 'demo-4', date: addDays(wk, 4), start_time: '08:00', end_time: '16:00', note: 'Counter', status: 'draft' },
      { id: 's5', profile_id: null, date: t, start_time: '14:00', end_time: '20:00', note: 'Evening Rush (Claimable)', status: 'published' }
    ],
    punches: [
      { id: 'p1', profile_id: 'demo-2', profiles: { first_name: 'Maya', last_name: 'Chen' }, date: addDays(wk, 1), clock_in: '08:58', clock_out: '17:04', breaks: [], status: 'approved' },
      { id: 'p2', profile_id: 'demo-3', profiles: { first_name: 'Jordan', last_name: 'Taylor' }, date: addDays(wk, 2), clock_in: '11:00', clock_out: '19:15', breaks: [], status: 'pending' }
    ],
    time_off: [
      { id: 'to1', profile_id: 'demo-4', profiles: { first_name: 'Alex', last_name: 'Brooks' }, from_date: addDays(t, 10), to_date: addDays(t, 12), kind: 'Vacation', status: 'pending' }
    ],
    announcements: [
      { id: 'a1', body: 'Welcome to the Bluebird Cafe interactive demo! Try claiming an open shift, dragging shifts on the schedule, or clocking in.', by_name: 'Sam Rivera', created_at: new Date().toISOString() },
      { id: 'a2', body: 'New espresso roast arrives Friday morning — quick 10-minute tasting at 8:30 AM.', by_name: 'Maya Chen', created_at: new Date().toISOString() }
    ]
  };
  if (window.SL && window.SL.set) window.SL.set(BIZ, ME);
  location.hash = '#/dashboard';
  render();
  toast('Interactive demo loaded! Explore freely.');
}

function exitDemo() {
  DEMO = null;
  ME = null;
  BIZ = null;
  TEAM = [];
  if (window.SL && window.SL.set) window.SL.set(null, null);
  renderAuth('login');
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
  ]);
}

async function loadContext() {
  if (DEMO) return true;
  try {
    const res = await withTimeout(sb.auth.getSession(), 3500);
    const session = res && res.data ? res.data.session : null;
    if (!session) {
      ME = BIZ = null;
      if (window.SL && window.SL.set) window.SL.set(null, null);
      render();
      return false;
    }
    const { data: p } = await withTimeout(sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle(), 4000);
    ME = p || null;
    if (window.SL && window.SL.set) window.SL.set(null, ME);
    if (!ME || !ME.business_id) {
      renderOnboard();
      return false;
    }
    const { data: b } = await withTimeout(sb.from('businesses').select('*').eq('id', ME.business_id).maybeSingle(), 4000);
    BIZ = b || null;
    if (window.SL && window.SL.set) window.SL.set(BIZ, ME);
    const { data: team } = await withTimeout(sb.from('profiles').select('*').eq('business_id', ME.business_id).eq('active', true).order('first_name'), 4000);
    TEAM = team || [];
    return true;
  } catch (e) {
    ME = BIZ = null;
    if (window.SL && window.SL.set) window.SL.set(null, null);
    renderAuth('login');
    return false;
  }
}

/* ---------- auth screens ---------- */
function renderAuth(mode) {
  const m = mode || 'login';
  const demoBlock =
    '<div style="margin-top:1rem;padding-top:1rem;border-top:1px solid rgba(128,128,128,.2)">' +
    '<button class="btn" id="demo" style="width:100%">Try live demo (no login required)</button>' +
    '<p class="muted" style="margin-top:.45rem;font-size:.8rem">Explore a sample cafe with shifts, time clock &amp; team data.</p>' +
    '</div>';

  $('#app').innerHTML =
    '<div class="auth"><div class="card">' +
    '<img class="bigmark" src="icon-1024.png" alt="Staff-U-Lator">' +
    '<h1>STAFF-U-LATOR</h1><p class="muted">' +
    (m === 'signup' ? 'Two minutes to set up. No card needed.' : m === 'login' ? 'Log in to continue.' : 'We will email you a reset link.') +
    '</p>' +
    (m === 'signup'
      ? '<div class="field"><label>Business name</label><input id="w1" placeholder="Bluebird Cafe"></div>' +
        '<div class="field"><label>Your name</label><input id="w2" placeholder="Sam Rivera"></div>' +
        '<div class="field"><label>Email</label><input id="w3" type="email" placeholder="you@example.com"></div>' +
        '<div class="field"><label>Password (8+ characters)</label><input id="w4" type="password"></div>' +
        '<button class="btn btn-primary" id="go" style="width:100%">Create business</button>' +
        '<p class="muted" style="margin-top:.75rem;font-size:.85rem">Already have an account? <a href="#" id="toLogin">Log in</a></p>' +
        demoBlock
      : m === 'login'
      ? '<div class="field"><label>Email</label><input id="l1" type="email"></div>' +
        '<div class="field"><label>Password</label><input id="l2" type="password"></div>' +
        '<button class="btn btn-primary" id="go" style="width:100%">Log in</button>' +
        '<p class="muted" style="margin-top:.75rem;font-size:.85rem"><a href="#" id="toForgot">Forgot your password?</a></p>' +
        '<p class="muted" style="font-size:.85rem">New here? <a href="#" id="toSignup">Create a business</a></p>' +
        demoBlock
      : '<div class="field"><label>Email</label><input id="l1" type="email"></div>' +
        '<button class="btn btn-primary" id="go" style="width:100%">Send reset link</button>' +
        '<p class="muted" style="margin-top:.75rem;font-size:.85rem"><a href="#" id="toLogin">Back to log in</a></p>') +
    '</div></div>';

  if ($('#toLogin')) $('#toLogin').onclick = e => { e.preventDefault(); renderAuth('login'); };
  if ($('#toSignup')) $('#toSignup').onclick = e => { e.preventDefault(); renderAuth('signup'); };
  if ($('#toForgot')) $('#toForgot').onclick = e => { e.preventDefault(); renderAuth('forgot'); };
  if ($('#demo')) $('#demo').onclick = () => startDemo();

  if (m === 'signup') {
    $('#go').onclick = async () => {
      const biz = $('#w1').value.trim(), name = $('#w2').value.trim(), email = $('#w3').value.trim().toLowerCase(), pw = $('#w4').value;
      if (!biz || !name || !email) return toast('Fill in every field.', 'warn');
      if (pw.length < 8) return toast('Password must be at least 8 characters.', 'warn');
      const parts = name.split(' ');
      const { error } = await sb.auth.signUp({
        email,
        password: pw,
        options: { data: { first_name: parts[0], last_name: parts.slice(1).join(' ') } }
      });
      if (error) return toast(error.message, 'bad');
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return toast('Check your email to confirm, then log in.', 'warn');
      const { error: e2 } = await sb.rpc('create_business', { biz_name: biz });
      if (e2) return toast(e2.message, 'bad');
      await loadContext();
      location.hash = '#/dashboard';
      render();
    };
  }
  if (m === 'login') {
    const submit = async () => {
      const email = $('#l1').value.trim().toLowerCase(), pw = $('#l2').value;
      const { error } = await sb.auth.signInWithPassword({ email, password: pw });
      if (error) return toast(error.message, 'bad');
      await loadContext();
      location.hash = '#/dashboard';
      render();
    };
    $('#go').onclick = submit;
    $('#l2').onkeydown = e => { if (e.key === 'Enter') submit(); };
  }
  if (m === 'forgot') {
    $('#go').onclick = async () => {
      const email = $('#l1').value.trim().toLowerCase();
      if (!email) return toast('Enter your email.', 'warn');
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      toast(error ? error.message : 'Reset link sent. Check your inbox.', error ? 'bad' : '');
    };
  }
}

function renderOnboard() {
  $('#app').innerHTML =
    '<div class="auth"><div class="card"><img class="bigmark" src="icon-1024.png" alt="">' +
    '<h1>Name your business</h1><p class="muted">One last step.</p>' +
    '<div class="field"><label>Business name</label><input id="b1" placeholder="Bluebird Cafe"></div>' +
    '<button class="btn btn-primary" id="go" style="width:100%">Create business</button>' +
    '<p class="muted" style="font-size:.85rem;margin-top:.75rem"><a href="#" id="out">Sign out</a></p></div></div>';
  $('#out').onclick = async e => { e.preventDefault(); await sb.auth.signOut(); render(); };
  $('#go').onclick = async () => {
    const n = $('#b1').value.trim();
    if (!n) return toast('Enter a name.', 'warn');
    const { error } = await sb.rpc('create_business', { biz_name: n });
    if (error) return toast(error.message, 'bad');
    await loadContext();
    location.hash = '#/dashboard';
    render();
  };
}

function renderReset() {
  $('#app').innerHTML =
    '<div class="auth"><div class="card"><h1>New password</h1>' +
    '<div class="field"><label>Password (8+)</label><input id="p1" type="password"></div>' +
    '<button class="btn btn-primary" id="go" style="width:100%">Save password</button></div></div>';
  $('#go').onclick = async () => {
    const pw = $('#p1').value;
    if (pw.length < 8) return toast('At least 8 characters.', 'warn');
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) return toast(error.message, 'bad');
    toast('Password saved.');
    await loadContext();
    render();
  };
}

/* ---------- views ---------- */
const VIEWS = {};

VIEWS.dashboard = {
  render(el) {
    const t = todayISO();
    (async () => {
      let mine, open, ann;
      if (DEMO) {
        mine = DEMO.shifts.filter(s => s.date === t && s.profile_id === ME.id);
        open = DEMO.shifts.filter(s => s.date === t && !s.profile_id && s.status === 'published');
        ann = DEMO.announcements.slice(0, 4);
      } else {
        mine = (await sb.from('shifts').select('*').eq('date', t).eq('profile_id', ME.id).order('start_time')).data;
        open = (await sb.from('shifts').select('*').eq('date', t).is('profile_id', null).eq('status', 'published')).data;
        ann = (await sb.from('announcements').select('*').order('created_at', { ascending: false }).limit(4)).data;
      }
      el.innerHTML =
        '<h2>Good to see you, ' + esc(ME.first_name || 'there') + '</h2><p class="muted">' + esc(fmtLong(t)) + '</p>' +
        '<div class="grid2"><div class="card"><h3>My shifts today</h3>' +
        ((mine || []).length
          ? '<ul class="list">' + mine.map(s => '<li><strong>' + esc(fmtTime(s.start_time)) + ' – ' + esc(fmtTime(s.end_time)) + '</strong>' + (s.note ? ' · ' + esc(s.note) : '') + ' <span class="pill ' + s.status + '">' + esc(s.status) + '</span></li>').join('') + '</ul>'
          : '<p class="muted">Nothing today.</p>') +
        '</div><div class="card"><h3>Open shifts</h3>' +
        ((open || []).length
          ? '<ul class="list">' + open.map(s => '<li><div><strong>' + esc(fmtTime(s.start_time)) + ' – ' + esc(fmtTime(s.end_time)) + '</strong>' + (s.note ? '<br><small>' + esc(s.note) + '</small>' : '') + '</div><button class="btn btn-sm" data-claim="' + s.id + '">Claim</button></li>').join('') + '</ul>'
          : '<p class="muted">None today.</p>') +
        '</div></div>' +
        ((ann || []).length
          ? '<div class="card" style="margin-top:1rem"><h3>Announcements</h3><ul class="list">' + ann.map(a => '<li><div>' + esc(a.body) + (a.by_name ? '<br><small class="muted">' + esc(a.by_name) + '</small>' : '') + '</div></li>').join('') + '</ul></div>'
          : '');

      $$('[data-claim]', el).forEach(b => b.onclick = async () => {
        if (DEMO) {
          const s = DEMO.shifts.find(x => x.id === b.dataset.claim);
          if (s) s.profile_id = ME.id;
          toast('Shift claimed.');
          render();
          return;
        }
        const { error } = await sb.from('shifts').update({ profile_id: ME.id }).eq('id', b.dataset.claim);
        if (error) return toast(error.message, 'bad');
        toast('Shift claimed.');
        render();
      });
    })();
  }
};

VIEWS.schedule = {
  guard: () => can('schedule'),
  render(el) {
    const anchor = startOfWeek(route()[1] || todayISO(), BIZ.week_start);
    const days = [...Array(7)].map((_, i) => addDays(anchor, i));
    (async () => {
      let all;
      if (DEMO) {
        all = DEMO.shifts.filter(s => s.date >= days[0] && s.date <= days[6]);
      } else {
        const { data: shifts } = await sb.from('shifts').select('*').gte('date', days[0]).lte('date', days[6]);
        all = shifts || [];
      }
      const drafts = all.filter(s => s.status === 'draft').length;
      const chip = (s, empId) => {
        const clash = empId && all.some(o => o.id !== s.id && o.profile_id === empId && o.date === s.date && toMin(o.start_time) < toMin(s.end_time) && toMin(s.start_time) < toMin(o.end_time));
        return '<button class="chip ' + s.status + (clash ? ' conflict' : '') + '" data-shift="' + s.id + '" draggable="true"><span class="t">' + esc(fmtTime(s.start_time)) + '–' + esc(fmtTime(s.end_time)) + '</span>' + esc(s.note || '') + '</button>';
      };
      const rows = TEAM.map(e => '<tr><td>' + avatar(e) + ' ' + esc(fullName(e)) + '</td>' + days.map(d => '<td class="dropzone" data-date="' + d + '" data-emp="' + e.id + '">' + all.filter(s => s.date === d && s.profile_id === e.id).map(s => chip(s, e.id)).join('') + '<button class="celladd" data-add data-date="' + d + '" data-emp="' + e.id + '">+</button></td>').join('') + '</tr>').join('');
      const openRow = '<tr><td><strong>Open shifts</strong></td>' + days.map(d => '<td class="dropzone" data-date="' + d + '" data-emp="">' + all.filter(s => s.date === d && !s.profile_id).map(s => chip(s, null)).join('') + '<button class="celladd" data-add data-date="' + d + '" data-emp="">+</button></td>').join('') + '</tr>';

      el.innerHTML =
        '<div class="spread"><h2>Schedule</h2><div class="row">' +
        '<button class="btn btn-sm" id="prev">←</button><strong>' + esc(fmtDate(days[0])) + ' – ' + esc(fmtDate(days[6])) + '</strong>' +
        '<button class="btn btn-sm" id="next">→</button><button class="btn btn-sm" id="today">Today</button>' +
        '<button class="btn btn-sm" id="copy">Copy last week</button><button class="btn btn-sm btn-primary" id="publish">Publish week</button></div></div>' +
        (drafts ? '<p class="banner warn">' + drafts + ' draft shift(s) not visible to staff yet.</p>' : '') +
        '<div class="schedwrap"><table class="sched"><thead><tr><th>Employee</th>' + days.map(d => '<th>' + esc(fmtDate(d)) + '</th>').join('') + '</tr></thead><tbody>' + rows + openRow + '</tbody></table></div>';

      const go = d => { location.hash = '#/schedule/' + d; };
      $('#prev').onclick = () => go(addDays(anchor, -7));
      $('#next').onclick = () => go(addDays(anchor, 7));
      $('#today').onclick = () => go(startOfWeek(todayISO(), BIZ.week_start));
      $('#copy').onclick = async () => {
        if (!all.length) return toast('This week is empty.', 'warn');
        if (DEMO) {
          all.forEach((s, idx) => DEMO.shifts.push({ ...s, id: 's' + Date.now() + idx, date: addDays(s.date, 7), status: 'draft' }));
          toast('Copied to next week.');
          go(addDays(anchor, 7));
          return;
        }
        const src = all.map(s => ({ ...s, id: undefined, date: addDays(s.date, 7), status: 'draft' }));
        const { error } = await sb.from('shifts').insert(src);
        if (error) return toast(error.message, 'bad');
        toast('Copied to next week.');
        go(addDays(anchor, 7));
      };
      $('#publish').onclick = async () => {
        const ids = all.filter(s => s.status === 'draft').map(s => s.id);
        if (!ids.length) return toast('Nothing to publish.', 'warn');
        if (DEMO) {
          DEMO.shifts.forEach(s => { if (ids.includes(s.id)) s.status = 'published'; });
          toast(ids.length + ' shift(s) published.');
          render();
          return;
        }
        const { error } = await sb.from('shifts').update({ status: 'published' }).in('id', ids);
        if (error) return toast(error.message, 'bad');
        toast(ids.length + ' shift(s) published.');
        render();
      };

      $$('[data-add]', el).forEach(b => b.onclick = () => shiftModal(null, b.dataset.date, b.dataset.emp));
      $$('[data-shift]', el).forEach(b => b.onclick = () => shiftModal(b.dataset.shift));
      $$('.chip', el).forEach(c => c.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain', c.dataset.shift)));
      $$('.dropzone', el).forEach(z => {
        z.addEventListener('dragover', e => { e.preventDefault(); z.classList.add('over'); });
        z.addEventListener('dragleave', () => z.classList.remove('over'));
        z.addEventListener('drop', async e => {
          e.preventDefault();
          z.classList.remove('over');
          const id = e.dataTransfer.getData('text/plain');
          if (DEMO) {
            const s = DEMO.shifts.find(x => x.id === id);
            if (s) { s.date = z.dataset.date; s.profile_id = z.dataset.emp || null; }
            toast('Shift moved.');
            render();
            return;
          }
          const { error } = await sb.from('shifts').update({ date: z.dataset.date, profile_id: z.dataset.emp || null }).eq('id', id);
          if (error) return toast(error.message, 'bad');
          toast('Shift moved.');
          render();
        });
      });

      function shiftModal(id, date, empId) {
        const s = id ? all.find(x => x.id === id) : null;
        modal(s ? 'Edit shift' : 'Add shift',
          '<div class="field"><label>Employee</label><select id="f-emp"><option value="">Open shift</option>' +
          TEAM.map(e => '<option value="' + e.id + '"' + ((s ? s.profile_id : empId) === e.id ? ' selected' : '') + '>' + esc(fullName(e)) + '</option>').join('') +
          '</select></div>' +
          '<div class="field"><label>Date</label><input id="f-date" type="date" value="' + (s ? s.date : date) + '"></div>' +
          '<div class="row"><div class="field" style="flex:1"><label>Start</label><input id="f-start" type="time" value="' + (s ? s.start_time : '09:00') + '"></div>' +
          '<div class="field" style="flex:1"><label>End</label><input id="f-end" type="time" value="' + (s ? s.end_time : '17:00') + '"></div></div>' +
          '<div class="field"><label>Note</label><input id="f-note" value="' + esc(s ? s.note : '') + '"></div>' +
          '<div class="row"><button class="btn btn-primary" id="f-save">Save</button>' + (s ? '<button class="btn btn-danger" id="f-del">Delete</button>' : '') + '</div>',
          (root, close) => {
            $('#f-save').onclick = async () => {
              const rec = {
                profile_id: $('#f-emp').value || null,
                date: $('#f-date').value,
                start_time: $('#f-start').value,
                end_time: $('#f-end').value,
                note: $('#f-note').value.trim(),
                status: s ? s.status : 'draft'
              };
              if (!rec.date || !rec.start_time || !rec.end_time) return toast('Date and times required.', 'warn');
              if (DEMO) {
                if (s) Object.assign(s, rec);
                else DEMO.shifts.push({ id: 's' + Date.now(), ...rec });
                close();
                toast('Saved.');
                render();
                return;
              }
              const { error } = s ? await sb.from('shifts').update(rec).eq('id', s.id) : await sb.from('shifts').insert(rec);
              if (error) return toast(error.message, 'bad');
              close();
              toast('Saved.');
              render();
            };
            if (s) {
              $('#f-del').onclick = async () => {
                if (DEMO) {
                  DEMO.shifts = DEMO.shifts.filter(x => x.id !== s.id);
                  close();
                  toast('Deleted.');
                  render();
                  return;
                }
                const { error } = await sb.from('shifts').delete().eq('id', s.id);
                if (error) return toast(error.message, 'bad');
                close();
                toast('Deleted.');
                render();
              };
            }
          });
      }
    })();
  }
};

VIEWS.employees = {
  guard: () => can('employees'),
  render(el) {
    (async () => {
      const team = DEMO ? TEAM : (await sb.from('profiles').select('*').order('first_name')).data;
      const limit = planOk() ? (BIZ.employee_limit || 999) : 3;
      el.innerHTML =
        '<div class="spread"><h2>Employees</h2><button class="btn btn-primary" id="add">Add employee</button></div>' +
        '<div class="tablewrap"><table><thead><tr><th>Name</th><th>Role</th><th>Rate</th><th>Email</th><th>Active</th><th></th></tr></thead><tbody>' +
        ((team || []).map(x => '<tr><td>' + avatar(x) + ' ' + esc(fullName(x)) + '</td><td><span class="pill open">' + esc(x.role) + '</span></td><td>' + (can('payrates') ? esc(money(x.rate)) : '—') + '</td><td>' + esc(x.email) + '</td><td>' + (x.active ? 'Yes' : 'No') + '</td>' + '<td><button class="btn btn-sm" data-edit="' + x.id + '">Edit</button></td></tr>').join('') || '<tr><td colspan="6" class="empty">No employees yet.</td></tr>') +
        '</tbody></table></div>' +
        '<p class="muted" style="margin-top:.75rem">Plan allows ' + (planOk() ? 'unlimited' : limit) + ' team members. Currently ' + ((team || []).length) + '.</p>';

      $('#add').onclick = () => {
        if (!DEMO && !planOk() && (team || []).length >= limit) {
          toast('Free plan allows up to 3 team members. Upgrade to Pro for unlimited staff.', 'warn');
          location.hash = '#/billing';
          return;
        }
        edit(null);
      };
      $$('[data-edit]', el).forEach(b => b.onclick = () => edit(b.dataset.edit));

      function edit(id) {
        const x = id ? (team || []).find(v => v.id === id) : null;
        modal(x ? 'Edit employee' : 'Add employee',
          '<div class="row"><div class="field" style="flex:1"><label>First name</label><input id="f1" value="' + esc(x ? x.first_name : '') + '"></div>' +
          '<div class="field" style="flex:1"><label>Last name</label><input id="f2" value="' + esc(x ? x.last_name : '') + '"></div></div>' +
          (x ? '' : '<div class="field"><label>Email (their login)</label><input id="f3" type="email"></div>') +
          '<div class="row"><div class="field" style="flex:1"><label>Pay rate</label><input id="f4" type="number" step="0.01" value="' + (x ? x.rate : '') + '"></div>' +
          '<div class="field" style="flex:1"><label>Role</label><select id="f5"><option value="employee"' + (x && x.role === 'employee' ? ' selected' : '') + '>Employee</option><option value="manager"' + (x && x.role === 'manager' ? ' selected' : '') + '>Manager</option></select></div></div>' +
          '<fieldset><legend>Manager permissions</legend>' + PERMS.map(p => '<label class="check"><input type="checkbox" data-perm="' + p + '"' + (x && x.perms && x.perms[p] ? ' checked' : '') + '> ' + p + '</label>').join('') + '</fieldset>' +
          (x ? '<div class="field"><label>Active</label><select id="f7"><option value="true"' + (x.active ? ' selected' : '') + '>Active</option><option value="false"' + (!x.active ? ' selected' : '') + '>Deactivated</option></select></div>' : '') +
          '<div class="row"><button class="btn btn-primary" id="save">Save</button></div>',
          (root, close) => {
            $('#save').onclick = async () => {
              const perms = {};
              $$('[data-perm]', root).forEach(c => { if (c.checked) perms[c.dataset.perm] = true; });
              if (DEMO) {
                if (x) {
                  x.first_name = $('#f1').value.trim();
                  x.last_name = $('#f2').value.trim();
                  x.rate = Number($('#f4').value) || 0;
                  x.role = $('#f5').value;
                  x.perms = perms;
                  x.active = $('#f7').value === 'true';
                } else {
                  const email = $('#f3').value.trim().toLowerCase();
                  if (!email) return toast('Email required.', 'warn');
                  TEAM.push({
                    id: 'demo-' + Date.now(),
                    business_id: 'demo-biz',
                    first_name: $('#f1').value.trim(),
                    last_name: $('#f2').value.trim(),
                    email,
                    role: $('#f5').value,
                    rate: Number($('#f4').value) || 0,
                    active: true,
                    perms
                  });
                }
                close();
                toast('Saved in demo.');
                render();
                return;
              }
              if (x) {
                const { error } = await sb.from('profiles').update({
                  first_name: $('#f1').value.trim(),
                  last_name: $('#f2').value.trim(),
                  rate: Number($('#f4').value) || 0,
                  role: $('#f5').value,
                  perms,
                  active: $('#f7').value === 'true'
                }).eq('id', x.id);
                if (error) return toast(error.message, 'bad');
                close();
                toast('Saved.');
                await loadContext();
                render();
                return;
              }
              const email = $('#f3').value.trim().toLowerCase();
              if (!email) return toast('Email required.', 'warn');
              const { data: { session } } = await sb.auth.getSession();
              const res = await fetch('/.netlify/functions/invite', {
                method: 'POST',
                headers: { 'content-type': 'application/json', authorization: 'Bearer ' + session.access_token },
                body: JSON.stringify({
                  email,
                  first_name: $('#f1').value.trim(),
                  last_name: $('#f2').value.trim(),
                  role: $('#f5').value,
                  rate: Number($('#f4').value) || 0,
                  perms
                })
              });
              const out = await res.json();
              if (!res.ok) return toast(out.error || 'Could not add.', 'bad');
              close();
              toast('Added. Temp password: ' + out.password, '');
              await loadContext();
              render();
            };
          });
      }
    })();
  }
};

VIEWS.timeclock = {
  render(el) {
    const t = todayISO();
    (async () => {
      let p, done;
      if (DEMO) {
        p = DEMO.punches.find(x => x.profile_id === ME.id && x.date === t && !x.clock_out) || null;
        done = DEMO.punches.filter(x => x.profile_id === ME.id && x.date === t && x.clock_out);
      } else {
        p = (await sb.from('punches').select('*').eq('profile_id', ME.id).eq('date', t).is('clock_out', null).maybeSingle()).data;
        done = (await sb.from('punches').select('*').eq('profile_id', ME.id).eq('date', t).not('clock_out', 'is', null)).data;
      }
      el.innerHTML =
        '<h2>Time clock</h2><p class="muted">' + esc(fmtLong(t)) + '</p>' +
        '<div class="card"><div class="bigclock" id="clk">' + (p ? esc(fmtTime(p.clock_in)) : '—') + '</div>' +
        (p
          ? '<p class="muted">Clocked in since ' + esc(fmtTime(p.clock_in)) + '</p><div class="row"><button class="btn btn-primary" id="out">Clock out</button><button class="btn" id="brk">' + (p.breaks && p.breaks.length && !p.breaks[p.breaks.length - 1].out ? 'End break' : 'Start break') + '</button></div>'
          : '<button class="btn btn-primary" id="in">Clock in</button>') +
        '</div>' +
        ((done || []).length
          ? '<div class="card" style="margin-top:1rem"><h3>Finished today</h3><ul class="list">' + done.map(x => '<li>' + esc(fmtTime(x.clock_in)) + ' – ' + esc(fmtTime(x.clock_out)) + ' · ' + num(hrsOf(x.clock_in, x.clock_out, x.breaks)) + ' h</li>').join('') + '</ul></div>'
          : '');

      if ($('#in')) {
        $('#in').onclick = async () => {
          if (DEMO) {
            DEMO.punches.push({ id: 'p' + Date.now(), profile_id: ME.id, profiles: ME, date: t, clock_in: nowHHMM(), clock_out: null, breaks: [], status: 'pending' });
            toast('Clocked in.');
            render();
            return;
          }
          const { error } = await sb.from('punches').insert({ profile_id: ME.id, date: t, clock_in: nowHHMM(), status: 'pending' });
          if (error) return toast(error.message, 'bad');
          toast('Clocked in.');
          render();
        };
      }
      if ($('#out')) {
        $('#out').onclick = async () => {
          if (DEMO) {
            p.clock_out = nowHHMM();
            toast('Clocked out.');
            render();
            return;
          }
          const { error } = await sb.from('punches').update({ clock_out: nowHHMM() }).eq('id', p.id);
          if (error) return toast(error.message, 'bad');
          toast('Clocked out.');
          render();
        };
      }
      if ($('#brk')) {
        $('#brk').onclick = async () => {
          const breaks = p.breaks || [];
          const last = breaks[breaks.length - 1];
          if (last && !last.out) last.out = nowHHMM();
          else breaks.push({ in: nowHHMM(), out: null });
          if (DEMO) {
            p.breaks = breaks;
            render();
            return;
          }
          const { error } = await sb.from('punches').update({ breaks }).eq('id', p.id);
          if (error) return toast(error.message, 'bad');
          render();
        };
      }
    })();
  }
};

VIEWS.timesheets = {
  guard: () => can('timesheets'),
  render(el) {
    const anchor = startOfWeek(route()[1] || todayISO(), BIZ.week_start);
    const days = [...Array(7)].map((_, i) => addDays(anchor, i));
    (async () => {
      const list = DEMO
        ? DEMO.punches.filter(p => p.date >= days[0] && p.date <= days[6])
        : ((await sb.from('punches').select('*, profiles(first_name,last_name)').gte('date', days[0]).lte('date', days[6]).order('date')).data || []);
      const total = list.reduce((n, p) => n + (p.clock_out ? hrsOf(p.clock_in, p.clock_out, p.breaks) : 0), 0);

      el.innerHTML =
        '<div class="spread"><h2>Timesheets</h2><div class="row"><button class="btn btn-sm" id="prev">←</button><strong>' + esc(fmtDate(days[0])) + ' – ' + esc(fmtDate(days[6])) + '</strong><button class="btn btn-sm" id="next">→</button><button class="btn btn-sm btn-primary" id="all">Approve all</button></div></div>' +
        '<div class="tablewrap"><table><thead><tr><th>Employee</th><th>Date</th><th>In</th><th>Out</th><th>Hours</th><th>Status</th><th></th></tr></thead><tbody>' +
        (list.map(p => '<tr><td>' + esc(fullName(p.profiles)) + '</td><td>' + esc(fmtDate(p.date)) + '</td><td>' + esc(fmtTime(p.clock_in)) + '</td><td>' + (p.clock_out ? esc(fmtTime(p.clock_out)) : '—') + '</td><td>' + (p.clock_out ? num(hrsOf(p.clock_in, p.clock_out, p.breaks)) : '—') + '</td><td><span class="pill ' + p.status + '">' + esc(p.status) + '</span></td><td><button class="btn btn-sm" data-ap="' + p.id + '">' + (p.status === 'approved' ? 'Undo' : 'Approve') + '</button></td></tr>').join('') || '<tr><td colspan="7" class="empty">Nothing this week.</td></tr>') +
        '</tbody></table></div><p class="muted" style="margin-top:.5rem">Total ' + num(total) + ' hours.</p>';

      $('#prev').onclick = () => location.hash = '#/timesheets/' + addDays(anchor, -7);
      $('#next').onclick = () => location.hash = '#/timesheets/' + addDays(anchor, 7);
      $('#all').onclick = async () => {
        const ids = list.filter(p => p.clock_out).map(p => p.id);
        if (!ids.length) return;
        if (DEMO) {
          list.forEach(p => { if (ids.includes(p.id)) p.status = 'approved'; });
          toast('Approved.');
          render();
          return;
        }
        const { error } = await sb.from('punches').update({ status: 'approved' }).in('id', ids);
        if (error) return toast(error.message, 'bad');
        toast('Approved.');
        render();
      };
      $$('[data-ap]', el).forEach(b => b.onclick = async () => {
        const p = list.find(x => x.id === b.dataset.ap);
        if (DEMO) {
          p.status = p.status === 'approved' ? 'pending' : 'approved';
          render();
          return;
        }
        const { error } = await sb.from('punches').update({ status: p.status === 'approved' ? 'pending' : 'approved' }).eq('id', p.id);
        if (error) return toast(error.message, 'bad');
        render();
      });
    })();
  }
};

VIEWS.timeoff = {
  render(el) {
    (async () => {
      const mine = DEMO
        ? DEMO.time_off.filter(r => r.profile_id === ME.id)
        : (await sb.from('time_off').select('*').eq('profile_id', ME.id).order('from_date', { ascending: false })).data;
      const waiting = can('timeoff')
        ? (DEMO
            ? DEMO.time_off.filter(r => r.status === 'pending')
            : (await sb.from('time_off').select('*, profiles(first_name,last_name)').eq('status', 'pending')).data)
        : [];

      el.innerHTML =
        '<div class="spread"><h2>Time off</h2><button class="btn btn-primary" id="req">Request time off</button></div>' +
        '<h3>My requests</h3>' +
        (((mine || []).length)
          ? '<ul class="list">' + mine.map(r => '<li>' + esc(fmtDate(r.from_date)) + ' – ' + esc(fmtDate(r.to_date)) + ' · ' + esc(r.kind) + ' <span class="pill ' + r.status + '">' + esc(r.status) + '</span></li>').join('') + '</ul>'
          : '<p class="muted">Nothing requested.</p>') +
        (can('timeoff')
          ? '<h3 style="margin-top:1.2rem">Waiting</h3>' +
            (((waiting || []).length)
              ? '<ul class="list">' + waiting.map(r => '<li><div><strong>' + esc(fullName(r.profiles)) + '</strong><br>' + esc(fmtDate(r.from_date)) + ' – ' + esc(fmtDate(r.to_date)) + ' · ' + esc(r.kind) + '</div><div class="row"><button class="btn btn-sm" data-yes="' + r.id + '">Approve</button><button class="btn btn-sm" data-no="' + r.id + '">Deny</button></div></li>').join('') + '</ul>'
              : '<p class="muted">None.</p>')
          : '');

      $('#req').onclick = () => modal('Request time off',
        '<div class="row"><div class="field" style="flex:1"><label>From</label><input id="r1" type="date"></div><div class="field" style="flex:1"><label>To</label><input id="r2" type="date"></div></div>' +
        '<div class="field"><label>Type</label><select id="r3"><option>Vacation</option><option>Personal</option><option>Sick</option><option>Unpaid</option></select></div>' +
        '<button class="btn btn-primary" id="r4">Send request</button>',
        (root, close) => {
          $('#r4').onclick = async () => {
            if (!$('#r1').value || !$('#r2').value) return toast('Pick both dates.', 'warn');
            if (DEMO) {
              DEMO.time_off.push({ id: 'to' + Date.now(), profile_id: ME.id, profiles: ME, from_date: $('#r1').value, to_date: $('#r2').value, kind: $('#r3').value, status: 'pending' });
              close();
              toast('Sent.');
              render();
              return;
            }
            const { error } = await sb.from('time_off').insert({ profile_id: ME.id, from_date: $('#r1').value, to_date: $('#r2').value, kind: $('#r3').value });
            if (error) return toast(error.message, 'bad');
            close();
            toast('Sent.');
            render();
          };
        });

      const set = async (id, s) => {
        if (DEMO) {
          const item = DEMO.time_off.find(x => x.id === id);
          if (item) item.status = s;
          toast('Request ' + s + '.');
          render();
          return;
        }
        const { error } = await sb.from('time_off').update({ status: s }).eq('id', id);
        if (error) return toast(error.message, 'bad');
        toast('Request ' + s + '.');
        render();
      };
      $$('[data-yes]', el).forEach(b => b.onclick = () => set(b.dataset.yes, 'approved'));
      $$('[data-no]', el).forEach(b => b.onclick = () => set(b.dataset.no, 'denied'));
    })();
  }
};

VIEWS.announce = {
  render(el) {
    (async () => {
      const data = DEMO ? DEMO.announcements : (await sb.from('announcements').select('*').order('created_at', { ascending: false })).data;
      el.innerHTML =
        '<h2>Announcements</h2>' +
        (can('announce') ? '<div class="card"><textarea id="txt" placeholder="Message the whole team"></textarea><button class="btn btn-primary" id="post" style="margin-top:.5rem">Post to everyone</button></div>' : '') +
        (((data || []).length)
          ? '<ul class="list" style="margin-top:1rem">' + data.map(a => '<li><div>' + esc(a.body) + '<br><small class="muted">' + esc(a.by_name || '') + '</small></div></li>').join('') + '</ul>'
          : '<p class="muted">Nothing posted.</p>');

      if ($('#post')) {
        $('#post').onclick = async () => {
          const v = $('#txt').value.trim();
          if (!v) return;
          if (DEMO) {
            DEMO.announcements.unshift({ id: 'a' + Date.now(), body: v, by_name: fullName(ME), created_at: new Date().toISOString() });
            render();
            return;
          }
          const { error } = await sb.from('announcements').insert({ body: v, by_name: fullName(ME) });
          if (error) return toast(error.message, 'bad');
          render();
        };
      }
    })();
  }
};

VIEWS.settings = {
  guard: () => can('settings'),
  render(el) {
    el.innerHTML =
      '<h2>Settings</h2><div class="card"><div class="field"><label>Business name</label><input id="s1" value="' + esc(BIZ.name) + '"></div>' +
      '<div class="field"><label>Logo</label><img src="' + esc(logo()) + '" style="width:88px;border-radius:12px;margin-bottom:.5rem"><input id="s2" type="file" accept="image/*"></div>' +
      '<div class="row"><div class="field" style="flex:1"><label>Week starts</label><select id="s3">' + ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((d, i) => '<option value="' + i + '"' + (BIZ.week_start === i ? ' selected' : '') + '>' + d + '</option>').join('') + '</select></div>' +
      '<div class="field" style="flex:1"><label>Clock format</label><select id="s4"><option value="12"' + (BIZ.time_format === '12' ? ' selected' : '') + '>1:32 PM</option><option value="24"' + (BIZ.time_format === '24' ? ' selected' : '') + '>13:32</option></select></div></div>' +
      '<div class="row"><div class="field" style="flex:1"><label>Daily overtime after (h)</label><input id="s5" type="number" step="0.5" value="' + BIZ.ot_daily + '"></div>' +
      '<div class="field" style="flex:1"><label>Double time after (h)</label><input id="s6" type="number" step="0.5" value="' + BIZ.ot_double + '"></div></div>' +
      '<button class="btn btn-primary" id="save">Save settings</button></div>' +
      '<div class="card" style="margin-top:1rem"><h3>Backup</h3><p class="muted">Your data lives in the cloud now. Download a copy any time.</p><button class="btn" id="dl">Download JSON</button></div>' +
      '<div class="card" style="margin-top:1rem"><h3>Danger zone</h3><button class="btn btn-danger" id="erase">Erase all business data</button></div>';

    $('#save').onclick = async () => {
      const updates = {
        name: $('#s1').value.trim() || 'My Business',
        week_start: Number($('#s3').value),
        time_format: $('#s4').value,
        ot_daily: Number($('#s5').value) || 8,
        ot_double: Number($('#s6').value) || 12
      };
      if (DEMO) {
        Object.assign(BIZ, updates);
        toast('Saved in demo.');
        render();
        return;
      }
      const { error } = await sb.from('businesses').update(updates).eq('id', BIZ.id);
      if (error) return toast(error.message, 'bad');
      toast('Saved.');
      await loadContext();
      render();
    };

    $('#s2').onchange = async e => {
      if (DEMO) return toast('Logo upload is disabled in demo mode.', 'warn');
      const f = e.target.files[0];
      if (!f) return;
      const path = BIZ.id + '/' + Date.now() + '-' + f.name.replace(/[^a-z0-9.]/gi, '');
      const { error } = await sb.storage.from('logos').upload(path, f, { upsert: true });
      if (error) return toast(error.message, 'bad');
      const { data } = sb.storage.from('logos').getPublicUrl(path);
      await sb.from('businesses').update({ logo_url: data.publicUrl }).eq('id', BIZ.id);
      toast('Logo updated.');
      await loadContext();
      render();
    };

    $('#dl').onclick = async () => {
      const out = { business: BIZ, profiles: TEAM };
      if (DEMO) {
        Object.assign(out, DEMO);
      } else {
        for (const t of ['shifts', 'punches', 'time_off', 'announcements', 'availability']) {
          const { data } = await sb.from(t).select('*');
          out[t] = data || [];
        }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }));
      a.download = 'staff-u-lator-backup-' + todayISO() + '.json';
      a.click();
    };

    $('#erase').onclick = async () => {
      if (!confirm('Delete all shifts, hours, requests and staff? Your login stays.')) return;
      if (DEMO) {
        DEMO.shifts = [];
        DEMO.punches = [];
        DEMO.time_off = [];
        DEMO.announcements = [];
        TEAM = [ME];
        toast('Demo data erased.');
        render();
        return;
      }
      await sb.from('punches').delete().eq('business_id', BIZ.id);
      await sb.from('shifts').delete().eq('business_id', BIZ.id);
      await sb.from('time_off').delete().eq('business_id', BIZ.id);
      await sb.from('announcements').delete().eq('business_id', BIZ.id);
      await sb.from('availability').delete().eq('business_id', BIZ.id);
      await sb.from('profiles').delete().eq('business_id', BIZ.id).neq('role', 'owner');
      toast('Erased.');
      await loadContext();
      render();
    };
  }
};

VIEWS.me = {
  render(el) {
    el.innerHTML =
      '<h2>My account</h2><div class="card">' + avatar(ME) +
      '<p style="margin-top:.6rem"><strong>' + esc(fullName(ME)) + '</strong><br><span class="muted">' + esc(ME.email) + ' · ' + esc(ME.role) + '</span></p>' +
      '<div class="row"><button class="btn" id="theme">Toggle dark mode</button><button class="btn" id="out">' + (DEMO ? 'Exit demo' : 'Sign out') + '</button></div></div>';

    $('#theme').onclick = () => {
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      document.documentElement.setAttribute('data-theme', dark ? 'light' : 'dark');
      localStorage.setItem('staffulator_theme', dark ? 'light' : 'dark');
    };
    $('#out').onclick = async () => {
      if (DEMO) return exitDemo();
      await sb.auth.signOut();
      ME = BIZ = null;
      render();
    };
  }
};

/* ---------- shell ---------- */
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
  if (!ME) {
    if (!BIZ) renderAuth('login');
    return;
  }
  const r = route()[0] || 'dashboard';
  const links = NAV.map(([id, label, ic]) =>
    '<a class="navlink' + (r === id ? ' active' : '') + '" href="#/' + id + '"><span class="ic">' + ic + '</span>' + esc(label) + '</a>'
  ).join('');

  $('#app').innerHTML =
    '<div class="shell"><aside class="sidebar" id="sb"><div class="brand"><img class="mark" src="' + esc(logo()) + '" alt="">Staff-U-Lator</div>' + links + '</aside>' +
    '<div class="main"><div class="topbar"><button class="icon-btn hamburger" id="hbg">☰</button><div class="bizname">' + esc(BIZ ? BIZ.name : '') + '</div><div style="margin-left:auto">' + avatar(ME) + '</div></div>' +
    '<div class="content" id="content"></div></div></div>';

  $('#hbg').onclick = () => $('#sb').classList.toggle('open');
  $$('.navlink').forEach(a => a.onclick = () => $('#sb').classList.remove('open'));

  const el = $('#content');
  if (DEMO) {
    el.innerHTML = '<div class="banner warn" style="display:flex;justify-content:space-between;align-items:center;gap:1rem"><span><strong>Demo Mode:</strong> You are viewing a sample business (Bluebird Cafe).</span><button class="btn btn-sm" id="exitDemoBtn">Exit Demo</button></div>';
    $('#exitDemoBtn').onclick = () => exitDemo();
  } else if (!planOk() && ME.role === 'owner') {
    el.innerHTML = '<div class="banner warn">You are on the free plan — three team members and one week of schedule. <a href="#/billing">Upgrade for unlimited</a>.</div>';
  }

  const view = VIEWS[r] || VIEWS.dashboard;
  if (view.guard && !view.guard()) {
    el.insertAdjacentHTML('beforeend', '<p>You do not have access to that page.</p>');
    return;
  }
  const holder = document.createElement('div');
  el.append(holder);
  view.render(holder);
}

/* ---------- boot ---------- */
sb.auth.onAuthStateChange(evt => {
  if (DEMO) return;
  if (evt === 'PASSWORD_RECOVERY') renderReset();
  if (evt === 'SIGNED_OUT') {
    ME = BIZ = null;
    render();
  }
});

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});

setInterval(() => {
  if (!ME || DEMO) return;
  if (Date.now() - idleAt > (Number(BIZ && BIZ.auto_lock) || 15) * 60000) {
    sb.auth.signOut();
    toast('Locked after inactivity.');
  }
}, 30000);

['click', 'keydown', '
