'use strict';
window.registerExtras = function (VIEWS, ctx) {
  const { sb, qs, qsa, esc, num, avatar, fullName, can, toast, modal, loadContext, todayISO, addDays, startOfWeek, fmtDate, hrsOf, route, logo, renderAuth, renderReset, exitDemo } = ctx;

  function detectCurrency() {
    const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
    const lang = (navigator.language || 'en-US').toUpperCase();
    if (tz.startsWith('Europe/London') || lang.endsWith('-GB')) return 'GBP';
    if (tz.startsWith('Europe/') || lang.endsWith('-DE') || lang.endsWith('-FR') || lang.endsWith('-ES') || lang.endsWith('-IT') || lang.endsWith('-NL') || lang.endsWith('-IE')) return 'EUR';
    if (tz.startsWith('Australia/') || lang.endsWith('-AU')) return 'AUD';
    if (tz.startsWith('Pacific/Auckland') || lang.endsWith('-NZ')) return 'NZD';
    if (tz.startsWith('Asia/Tokyo') || lang.endsWith('-JP')) return 'JPY';
    if (tz.startsWith('Asia/Kolkata') || lang.endsWith('-IN')) return 'INR';
    if (lang.endsWith('-CA') || tz.startsWith('America/Toronto') || tz.startsWith('America/Vancouver') || tz.startsWith('America/Edmonton') || tz.startsWith('America/Winnipeg') || tz.startsWith('America/Halifax')) return 'CAD';
    if (lang.endsWith('-MX') || tz.startsWith('America/Mexico_City')) return 'MXN';
    return 'USD';
  }

  function activeCurrency() {
    const BIZ = window.__BIZ();
    return (BIZ && BIZ.currency) ? BIZ.currency : detectCurrency();
  }

  function fmtMoney(amount, currency) {
    const cur = currency || activeCurrency();
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur }).format(Number(amount) || 0);
    } catch (e) {
      return (Number(amount) || 0).toFixed(2) + ' ' + cur;
    }
  }

  VIEWS.payroll = {
    guard: () => can('payrates') || can('timesheets'),
    render(el) {
      const BIZ = window.__BIZ(), TEAM = window.__TEAM(), DEMO = window.__DEMO();
      const parts = route();
      const anchor = startOfWeek(parts[1] || todayISO(), BIZ.week_start);
      const days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(anchor, i));
      const cur = activeCurrency();
      (async () => {
        const list = DEMO ? DEMO.punches.filter(p => p.date >= days[0] && p.date <= days[6] && p.clock_out) : ((await sb.from('punches').select('*').gte('date', days[0]).lte('date', days[6]).not('clock_out', 'is', null)).data || []);
        const ot1 = Number(BIZ.ot_daily) || 8, ot2 = Number(BIZ.ot_double) || 12;
        const rows = TEAM.map(emp => {
          const mine = list.filter(p => p.profile_id === emp.id);
          let reg = 0, ot = 0, dbl = 0;
          mine.forEach(p => {
            const h = hrsOf(p.clock_in, p.clock_out, p.breaks);
            dbl += Math.max(0, h - ot2);
            ot += Math.max(0, Math.min(h, ot2) - ot1);
            reg += Math.min(h, ot1);
          });
          const rate = Number(emp.rate) || 0;
          const gross = (reg * rate) + (ot * rate * 1.5) + (dbl * rate * 2);
          return { emp, reg, ot, dbl, totalHrs: reg + ot + dbl, rate, gross };
        });
        const grandTotal = rows.reduce((sum, r) => sum + r.gross, 0);
        el.innerHTML = '<div class="spread"><h2>Payroll summary</h2><div class="row"><button class="btn btn-sm" id="pPrev">&larr;</button><strong>' + esc(fmtDate(days[0])) + ' &ndash; ' + esc(fmtDate(days[6])) + '</strong><button class="btn btn-sm" id="pNext">&rarr;</button><button class="btn btn-sm btn-primary" id="pCsv">Export CSV</button></div></div>' +
          '<p class="muted">Estimated gross pay from completed punches (' + ot1 + 'h daily OT at 1.5x, ' + ot2 + 'h double-time at 2x).</p>' +
          '<div class="tablewrap"><table><thead><tr><th>Employee</th><th>Rate</th><th>Reg (h)</th><th>OT (h)</th><th>Double (h)</th><th>Total (h)</th><th>Est. Gross</th></tr></thead><tbody>' +
          rows.map(r => '<tr><td>' + avatar(r.emp) + ' ' + esc(fullName(r.emp)) + '</td><td>' + esc(fmtMoney(r.rate, cur)) + '</td><td>' + num(r.reg) + '</td><td>' + num(r.ot) + '</td><td>' + num(r.dbl) + '</td><td>' + num(r.totalHrs) + '</td><td><strong>' + esc(fmtMoney(r.gross, cur)) + '</strong></td></tr>').join('') +
          '</tbody></table></div><p style="margin-top:.75rem;font-size:1.05rem"><strong>Total Estimated Payroll: ' + esc(fmtMoney(grandTotal, cur)) + ' ' + esc(cur) + '</strong></p>';

        qs('#pPrev').onclick = () => { history.replaceState(null, '', '#/payroll/' + addDays(anchor, -7)); window.render(); };
        qs('#pNext').onclick = () => { history.replaceState(null, '', '#/payroll/' + addDays(anchor, 7)); window.render(); };
        qs('#pCsv').onclick = () => {
          const lines = [['Employee', 'Email', 'Currency', 'Hourly Rate', 'Regular Hours', 'Overtime Hours', 'Double Time Hours', 'Total Hours', 'Estimated Gross Pay']];
          rows.forEach(r => lines.push([fullName(r.emp), r.emp.email, cur, r.rate.toFixed(2), r.reg.toFixed(2), r.ot.toFixed(2), r.dbl.toFixed(2), r.totalHrs.toFixed(2), r.gross.toFixed(2)]));
          const csv = lines.map(row => row.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
          a.download = 'payroll-' + days[0] + '-to-' + days[6] + '.csv';
          a.click();
        };
      })();
    }
  };

  VIEWS.hiring = {
    guard: () => can('employees'),
    render(el) {
      const TEAM = window.__TEAM(), DEMO = window.__DEMO();
      (async () => {
        const list = DEMO ? DEMO.applicants : ((await sb.from('applicants').select('*').order('created_at', { ascending: false })).data || []);
        el.innerHTML = '<div class="spread"><h2>Hiring &amp; Interviews</h2><button class="btn btn-primary" id="addCand">Add candidate</button></div>' +
          '<p class="muted">Track applicants, schedule job interviews, and convert hired candidates into team members in one click.</p>' +
          '<div class="tablewrap"><table><thead><tr><th>Candidate</th><th>Position</th><th>Interview</th><th>Status</th><th>Notes</th><th></th></tr></thead><tbody>' +
          (list.map(c => '<tr><td><strong>' + esc(c.full_name) + '</strong><br><small class="muted">' + esc(c.email) + (c.phone ? ' &middot; ' + esc(c.phone) : '') + '</small></td><td>' + esc(c.role_applied) + '</td><td>' + esc(c.interview_at || 'Not set') + '</td><td><span class="pill ' + (c.status === 'Hired' ? 'approved' : 'pending') + '">' + esc(c.status) + '</span></td><td><small>' + esc(c.notes || '&mdash;') + '</small></td><td class="row"><button class="btn btn-sm" data-editc="' + c.id + '">Edit</button><button class="btn btn-sm btn-primary" data-hire="' + c.id + '">Hire</button></td></tr>').join('') || '<tr><td colspan="6" class="empty">No candidates yet. Click "Add candidate" to log an applicant or interview.</td></tr>') +
          '</tbody></table></div>';

        qs('#addCand').onclick = () => candModal(null);
        qsa('[data-editc]', el).forEach(b => b.onclick = () => candModal(list.find(x => x.id === b.dataset.editc)));
        qsa('[data-hire]', el).forEach(b => b.onclick = async () => {
          const c = list.find(x => x.id === b.dataset.hire);
          if (!c) return;
          const parts = c.full_name.trim().split(' ');
          const first = parts[0], last = parts.slice(1).join(' ');
          if (DEMO) {
            c.status = 'Hired';
            TEAM.push({ id: 'demo-' + Date.now(), business_id: 'demo-biz', first_name: first, last_name: last, email: c.email, role: 'employee', rate: 18, active: true, perms: {} });
            toast(c.full_name + ' hired in demo!'); window.render(); return;
          }
          const { data: tempPw, error } = await sb.rpc('add_team_member', { p_email: c.email.trim().toLowerCase(), p_first_name: first, p_last_name: last, p_role: 'employee', p_rate: 0, p_perms: {} });
          if (error) return toast(error.message, 'bad');
          await sb.from('applicants').update({ status: 'Hired' }).eq('id', c.id);
          await loadContext();
          window.render();
          modal('Candidate Hired!', '<p><strong>' + esc(c.full_name) + '</strong> has been added to your Employees list!</p><div class="card" style="margin:.75rem 0"><p style="margin:0"><strong>Email:</strong> ' + esc(c.email) + '<br><strong>Temporary Password:</strong> <code>' + esc(tempPw) + '</code></p></div><button class="btn btn-primary" id="doneHire">Done</button>', (r, cl) => { qs('#doneHire').onclick = cl; });
        });

        function candModal(c) {
          modal(c ? 'Edit candidate' : 'Add candidate',
            '<div class="row"><div class="field" style="flex:1"><label>Full name</label><input id="c1" value="' + esc(c ? c.full_name : '') + '" placeholder="Taylor Kim"></div><div class="field" style="flex:1"><label>Position</label><input id="c2" value="' + esc(c ? c.role_applied : '') + '" placeholder="Barista / Cashier"></div></div>' +
            '<div class="row"><div class="field" style="flex:1"><label>Email</label><input id="c3" type="email" value="' + esc(c ? c.email : '') + '"></div><div class="field" style="flex:1"><label>Phone</label><input id="c4" value="' + esc(c ? c.phone : '') + '"></div></div>' +
            '<div class="row"><div class="field" style="flex:1"><label>Interview date &amp; time</label><input id="c5" value="' + esc(c ? c.interview_at : '') + '" placeholder="Fri Jan 2 at 2:00 PM"></div>' +
            '<div class="field" style="flex:1"><label>Status</label><select id="c6">' + ['New', 'Interview Scheduled', 'Interviewed', 'Offered', 'Hired', 'Rejected'].map(st => '<option' + (c && c.status === st ? ' selected' : '') + '>' + st + '</option>').join('') + '</select></div></div>' +
            '<div class="field"><label>Interview notes</label><textarea id="c7" placeholder="Availability, experience, impressions...">' + esc(c ? c.notes : '') + '</textarea></div>' +
            '<div class="row"><button class="btn btn-primary" id="cSave">Save</button>' + (c ? '<button class="btn btn-danger" id="cDel" style="margin-left:auto">Delete</button>' : '') + '</div>',
            (root, close) => {
              qs('#cSave').onclick = async () => {
                const rec = { full_name: qs('#c1').value.trim(), role_applied: qs('#c2').value.trim() || 'Team Member', email: qs('#c3').value.trim().toLowerCase(), phone: qs('#c4').value.trim(), interview_at: qs('#c5').value.trim(), status: qs('#c6').value, notes: qs('#c7').value.trim() };
                if (!rec.full_name || !rec.email) return toast('Name and email required.', 'warn');
                if (DEMO) { if (c) Object.assign(c, rec); else DEMO.applicants.unshift(Object.assign({ id: 'ap' + Date.now() }, rec)); close(); toast('Saved in demo.'); window.render(); return; }
                const { error } = c ? await sb.from('applicants').update(rec).eq('id', c.id) : await sb.from('applicants').insert(rec);
                if (error) return toast(error.message, 'bad');
                close(); toast('Saved.'); window.render();
              };
              if (c) qs('#cDel').onclick = async () => {
                if (DEMO) { DEMO.applicants = DEMO.applicants.filter(x => x.id !== c.id); close(); toast('Deleted.'); window.render(); return; }
                const { error } = await sb.from('applicants').delete().eq('id', c.id);
                if (error) return toast(error.message, 'bad');
                close(); toast('Deleted.'); window.render();
              };
            });
        }
      })();
    }
  };

  const origSettingsRender = VIEWS.settings.render;
  VIEWS.settings.render = function (el) {
    origSettingsRender(el);
    const BIZ = window.__BIZ(), DEMO = window.__DEMO();
    const saveBtn = qs('#save', el);
    if (!saveBtn) return;
    const detected = detectCurrency();
    const curVal = (BIZ && BIZ.currency) || '';
    const opts = [
      ['', 'Auto-detect (' + detected + ')'],
      ['USD', 'USD ($) — US Dollar'],
      ['CAD', 'CAD ($) — Canadian Dollar'],
      ['GBP', 'GBP (£) — British Pound'],
      ['EUR', 'EUR (€) — Euro'],
      ['AUD', 'AUD ($) — Australian Dollar'],
      ['NZD', 'NZD ($) — New Zealand Dollar'],
      ['MXN', 'MXN ($) — Mexican Peso'],
      ['JPY', 'JPY (¥) — Japanese Yen'],
      ['INR', 'INR (₹) — Indian Rupee']
    ];
    const div = document.createElement('div');
    div.className = 'field';
    div.innerHTML = '<label>Payroll Currency</label><select id="sCur">' +
      opts.map(([code, label]) => '<option value="' + code + '"' + (curVal === code ? ' selected' : '') + '>' + esc(label) + '</option>').join('') +
      '</select>';
    saveBtn.parentNode.insertBefore(div, saveBtn);

    const prevOnclick = saveBtn.onclick;
    saveBtn.onclick = async () => {
      const chosen = qs('#sCur').value;
      if (DEMO) { BIZ.currency = chosen; }
      else { await sb.from('businesses').update({ currency: chosen }).eq('id', BIZ.id); }
      if (prevOnclick) await prevOnclick();
    };
  };

  const NAV = [
    ['dashboard', 'Dashboard', '▦'], ['schedule', 'Schedule', '▤'], ['employees', 'Employees', '☰'],
    ['hiring', 'Hiring', '✦'], ['timeclock', 'Time clock', '◷'], ['timesheets', 'Timesheets', '▥'],
    ['payroll', 'Payroll', String.fromCharCode(36)], ['timeoff', 'Time off', '✈'], ['announce', 'Announcements', '✉'],
    ['settings', 'Settings', '⚙'], ['me', 'My account', '☺']
  ];

  window.render = function () {
    const ME = window.__ME(), BIZ = window.__BIZ(), DEMO = window.__DEMO();
    if (!ME) { if (!BIZ) renderAuth('login'); return; }
    if (window.__clockTimer) { clearInterval(window.__clockTimer); window.__clockTimer = null; }
    const r = route()[0] || 'dashboard';
    const links = NAV.map(([id, label, ic]) => '<a class="navlink' + (r === id ? ' active' : '') + '" href="#/' + id + '"><span class="ic">' + ic + '</span>' + esc(label) + '</a>').join('');
    qs('#app').innerHTML = '<div class="shell"><aside class="sidebar" id="sb"><div class="brand"><img class="mark" src="' + esc(logo()) + '" alt="">Staff-U-Lator</div>' + links + '</aside>' +
      '<div class="main"><div class="topbar"><button class="icon-btn hamburger" id="hbg">☰</button><div class="bizname">' + esc(BIZ ? BIZ.name : '') + '</div>' +
      '<div class="row" style="margin-left:auto"><button class="btn btn-sm" id="topSignOut">' + (DEMO ? 'Exit Demo' : 'Sign out') + '</button>' + avatar(ME) + '</div></div>' +
      '<div class="content" id="content"></div></div></div>';
    qs('#hbg').onclick = () => qs('#sb').classList.toggle('open');
    qs('#topSignOut').onclick = async () => { if (DEMO) return exitDemo(); await sb.auth.signOut(); window.__setCtx(null, null); window.render(); };
    qsa('.navlink', qs('#sb')).forEach(a => a.onclick = e => {
      e.preventDefault();
      qs('#sb').classList.remove('open');
      history.replaceState(null, '', a.getAttribute('href'));
      window.render();
    });
    const el = qs('#content');
    const planOk = BIZ && (BIZ.sub_status === 'active' || BIZ.sub_status === 'trialing' || BIZ.plan === 'comp');
    if (DEMO) {
      el.innerHTML = '<div class="banner warn" style="display:flex;justify-content:space-between;align-items:center;gap:1rem"><span><strong>Demo Mode:</strong> You are viewing a sample business (Bluebird Cafe).</span><button class="btn btn-sm" id="exitDemoBtn">Exit Demo</button></div>';
      qs('#exitDemoBtn').onclick = () => exitDemo();
    } else if (!planOk && ME.role === 'owner') {
      el.innerHTML = '<div class="banner warn">You are on the free plan &mdash; three team members and one week of schedule. <a href="#/billing">Upgrade for unlimited</a>.</div>';
    }
    const view = VIEWS[r] || VIEWS.dashboard;
    if (view.guard && !view.guard()) { el.insertAdjacentHTML('beforeend', '<p>You do not have access to that page.</p>'); return; }
    const holder = document.createElement('div');
    el.append(holder);
    view.render(holder);
  };

  sb.auth.onAuthStateChange(evt => {
    if (window.__DEMO()) return;
    if (evt === 'PASSWORD_RECOVERY') renderReset();
    if (evt === 'SIGNED_OUT') { window.__setCtx(null, null); window.render(); }
  });
  window.addEventListener('hashchange', () => window.render());
  (async () => { const ok = await loadContext(); if (ok) window.render(); })();
};
