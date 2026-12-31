'use strict';
window.registerExtras = function (VIEWS, ctx) {
  const { sb, qs, qsa, esc, money, num, avatar, fullName, can, toast, modal, loadContext, render, todayISO, addDays, startOfWeek, fmtDate, hrsOf, route } = ctx;

  VIEWS.payroll = {
    guard: () => can('payrates') || can('timesheets'),
    render(el) {
      const BIZ = window.__BIZ(), TEAM = window.__TEAM(), DEMO = window.__DEMO();
      const anchor = startOfWeek(route()[1] || todayISO(), BIZ.week_start);
      const days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(anchor, i));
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
        el.innerHTML = '<div class="spread"><h2>Payroll summary</h2><div class="row"><button class="btn btn-sm" id="prev">←</button><strong>' + esc(fmtDate(days[0])) + ' – ' + esc(fmtDate(days[6])) + '</strong><button class="btn btn-sm" id="next">→</button><button class="btn btn-sm btn-primary" id="csv">Export CSV</button></div></div>' +
          '<p class="muted">Estimated gross pay from completed punches (' + ot1 + 'h daily OT at 1.5x, ' + ot2 + 'h double-time at 2x).</p>' +
          '<div class="tablewrap"><table><thead><tr><th>Employee</th><th>Rate</th><th>Reg (h)</th><th>OT (h)</th><th>Double (h)</th><th>Total (h)</th><th>Est. Gross</th></tr></thead><tbody>' +
          rows.map(r => '<tr><td>' + avatar(r.emp) + ' ' + esc(fullName(r.emp)) + '</td><td>' + esc(money(r.rate)) + '</td><td>' + num(r.reg) + '</td><td>' + num(r.ot) + '</td><td>' + num(r.dbl) + '</td><td>' + num(r.totalHrs) + '</td><td><strong>' + esc(money(r.gross)) + '</strong></td></tr>').join('') +
          '</tbody></table></div><p style="margin-top:.75rem;font-size:1.05rem"><strong>Total Estimated Payroll: ' + esc(money(grandTotal)) + ' USD</strong></p>';

        qs('#prev').onclick = () => { history.replaceState(null, '', '#/payroll/' + addDays(anchor, -7)); render(); };
        qs('#next').onclick = () => { history.replaceState(null, '', '#/payroll/' + addDays(anchor, 7)); render(); };
        qs('#csv').onclick = () => {
          const lines = [['Employee', 'Email', 'Hourly Rate', 'Regular Hours', 'Overtime Hours', 'Double Time Hours', 'Total Hours', 'Estimated Gross Pay']];
          rows.forEach(r => lines.push([fullName(r.emp), r.emp.email, r.rate.toFixed(2), r.reg.toFixed(2), r.ot.toFixed(2), r.dbl.toFixed(2), r.totalHrs.toFixed(2), r.gross.toFixed(2)]));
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
          (list.map(c => '<tr><td><strong>' + esc(c.full_name) + '</strong><br><small class="muted">' + esc(c.email) + (c.phone ? ' · ' + esc(c.phone) : '') + '</small></td><td>' + esc(c.role_applied) + '</td><td>' + esc(c.interview_at || 'Not set') + '</td><td><span class="pill ' + (c.status === 'Hired' ? 'approved' : 'pending') + '">' + esc(c.status) + '</span></td><td><small>' + esc(c.notes || '—') + '</small></td><td class="row"><button class="btn btn-sm" data-editc="' + c.id + '">Edit</button><button class="btn btn-sm btn-primary" data-hire="' + c.id + '">Hire</button></td></tr>').join('') || '<tr><td colspan="6" class="empty">No candidates yet. Click "Add candidate" to log an applicant or interview.</td></tr>') +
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
            toast(c.full_name + ' hired in demo!'); render(); return;
          }
          const { data: tempPw, error } = await sb.rpc('add_team_member', { p_email: c.email.trim().toLowerCase(), p_first_name: first, p_last_name: last, p_role: 'employee', p_rate: 0, p_perms: {} });
          if (error) return toast(error.message, 'bad');
          await sb.from('applicants').update({ status: 'Hired' }).eq('id', c.id);
          await loadContext();
          render();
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
                if (DEMO) { if (c) Object.assign(c, rec); else DEMO.applicants.unshift(Object.assign({ id: 'ap' + Date.now() }, rec)); close(); toast('Saved in demo.'); render(); return; }
                const { error } = c ? await sb.from('applicants').update(rec).eq('id', c.id) : await sb.from('applicants').insert(rec);
                if (error) return toast(error.message, 'bad');
                close(); toast('Saved.'); render();
              };
              if (c) qs('#cDel').onclick = async () => {
                if (DEMO) { DEMO.applicants = DEMO.applicants.filter(x => x.id !== c.id); close(); toast('Deleted.'); render(); return; }
                const { error } = await sb.from('applicants').delete().eq('id', c.id);
                if (error) return toast(error.message, 'bad');
                close(); toast('Deleted.'); render();
              };
            });
        }
      })();
    }
  };
};
