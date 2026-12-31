'use strict';
(function () {
  const TOPICS = [
    {
      q: 'How do I build and publish a weekly schedule?',
      keys: ['schedule', 'rota', 'shift', 'publish', 'draft', 'copy', 'drag', 'week'],
      a: 'Open **Schedule** from the sidebar. Click **+** inside any employee/day cell to create a shift, or drag and drop existing shift chips to reassign days or staff. New shifts start as **drafts** (hidden from staff) until you click **Publish week**. Use **Copy last week** to duplicate a schedule forward in one click.'
    },
    {
      q: 'How do open shifts work?',
      keys: ['open shift', 'claim', 'unassigned', 'cover', 'pickup'],
      a: 'Create a shift in **Schedule** with the employee set to **Open shift** (or in the bottom Open shifts row) and publish it. Any active employee will see it on their **Dashboard** under **Open shifts** and can tap **Claim** to assign it to themselves immediately.'
    },
    {
      q: 'How do I add, edit, deactivate, or delete employees?',
      keys: ['employee', 'staff', 'add', 'delete', 'remove', 'deactivate', 'manager', 'permission', 'rate', 'password'],
      a: 'Go to **Employees** and click **Add employee** with their name, email, role (**Employee** or **Manager**), and hourly pay rate—the system generates a temporary login password for them right away. Click **Edit** on any person to adjust their rate, grant granular **Manager permissions**, set status to **Deactivated** (preserves historical timesheets), or click **Delete employee** to permanently remove their profile and login.'
    },
    {
      q: 'How does Hiring & Interviews work?',
      keys: ['hiring', 'hire', 'candidate', 'applicant', 'interview', 'recruit', 'job'],
      a: 'Open **Hiring** in the sidebar and click **Add candidate** to log an applicant’s name, position, contact details, interview date/time, status, and notes. Once you decide to bring them on board, click **Hire**—Staff-U-Lator automatically creates their Employee account and gives you their temporary login password.'
    },
    {
      q: 'How do employees clock in, take breaks, and clock out?',
      keys: ['clock', 'time clock', 'punch', 'break', 'lunch', 'in', 'out'],
      a: 'Open **Time clock** and press **Clock in**. While on the clock, tap **Start break** and **End break**—break minutes are automatically deducted from total worked hours. Tap **Clock out** at the end of the shift to send the punch to **Timesheets**.'
    },
    {
      q: 'How do I approve timesheets?',
      keys: ['timesheet', 'approve', 'hours', 'undo', 'verify'],
      a: 'Go to **Timesheets** to review every completed punch for the week. Click **Approve** on individual entries or **Approve all** at the top right to lock in the week’s hours.'
    },
    {
      q: 'How is Payroll calculated and exported?',
      keys: ['payroll', 'pay', 'overtime', 'double', 'csv', 'export', 'gross', 'wages', 'salary'],
      a: 'Open **Payroll** to view estimated gross pay calculated automatically from completed punches, hourly rates, daily overtime (1.5x), and double-time (2x) thresholds. Click **Export CSV** to download a spreadsheet ready for your accountant or payroll provider.'
    },
    {
      q: 'How do international currencies work?',
      keys: ['currency', 'usd', 'cad', 'gbp', 'eur', 'aud', 'money', 'symbol', 'country'],
      a: 'Staff-U-Lator automatically detects local currency from your browser region, or an owner can lock a specific currency (**USD, CAD, GBP, EUR, AUD, NZD, MXN, JPY, INR**) under **Settings → Payroll Currency**.'
    },
    {
      q: 'How do Time Off requests work?',
      keys: ['time off', 'vacation', 'sick', 'pto', 'leave', 'deny', 'request'],
      a: 'Anyone can open **Time off** and click **Request time off** to submit Vacation, Personal, Sick, or Unpaid dates. Owners and managers with Time Off permission see pending requests under **Waiting** and can **Approve** or **Deny** them.'
    },
    {
      q: 'How do I post team announcements?',
      keys: ['announce', 'announcement', 'message', 'news', 'notify', 'post'],
      a: 'Open **Announcements**, type your update, and click **Post to everyone**. The latest announcements appear directly on every team member’s **Dashboard**.'
    },
    {
      q: 'How do I change overtime rules, week start, logo, or dark mode?',
      keys: ['setting', 'logo', 'week start', '24', '12', 'dark', 'theme', 'backup', 'json', 'erase'],
      a: 'Under **Settings**, owners can update the business name, upload a custom logo, choose the week start day, switch between 12-hour and 24-hour clocks, customize daily overtime and double-time thresholds, set the payroll currency, or download a full **JSON backup**. Toggle **Dark mode** anytime under **My account**.'
    },
    {
      q: 'Can I install Staff-U-Lator on my phone home screen?',
      keys: ['phone', 'mobile', 'iphone', 'android', 'install', 'app', 'home screen'],
      a: 'Yes! On **iPhone (Safari)**, tap the **Share** icon and choose **Add to Home Screen**. On **Android (Chrome)**, tap the **⋮ menu** and choose **Install app** or **Add to Home Screen** for a full-screen app experience.'
    },
    {
      q: 'How is our business data secured?',
      keys: ['security', 'safe', 'hacker', 'privacy', 'protect', 'rls', 'data'],
      a: 'All traffic runs over HTTPS, passwords are encrypted via Supabase Auth, and PostgreSQL **Row-Level Security (RLS)** isolates every business so users can only access records belonging to their own company and role permissions.'
    }
  ];

  function renderMd(text) {
    return String(text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }

  function findAnswer(query) {
    const q = query.toLowerCase().trim();
    if (!q) return 'Ask me anything about **Schedule**, **Hiring**, **Time Clock**, **Timesheets**, **Payroll**, **Currencies**, **Time Off**, or **Settings**!';
    let best = null, bestScore = 0;
    for (const t of TOPICS) {
      let score = 0;
      for (const k of t.keys) {
        if (q.includes(k)) score += k.length;
      }
      if (score > bestScore) { bestScore = score; best = t; }
    }
    if (best) return best.a;
    return 'Here is what I can help with: **Schedule & Open Shifts**, **Employees & Permissions**, **Hiring & Interviews**, **Time Clock & Breaks**, **Timesheets**, **Multi-Currency Payroll & CSV Export**, **Time Off**, **Announcements**, and **Settings**. Try tapping one of the suggested questions below!';
  }

  function mountHelp() {
    if (document.getElementById('su-help-btn')) return;
    const style = document.createElement('style');
    style.textContent = `
      #su-help-btn{position:fixed;right:18px;bottom:18px;z-index:9000;width:48px;height:48px;border-radius:50%;border:none;background:#0f766e;color:#fff;font:700 20px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.28)}
      #su-help-box{position:fixed;right:18px;bottom:76px;z-index:9001;width:min(360px,calc(100vw - 36px));max-height:72vh;display:none;flex-direction:column;background:var(--card,#fff);color:var(--fg,#111827);border:1px solid rgba(128,128,128,.28);border-radius:14px;box-shadow:0 14px 36px rgba(0,0,0,.32);overflow:hidden;font:14px/1.45 system-ui,sans-serif}
      #su-help-box.open{display:flex}
      .su-h-head{display:flex;align-items:center;justify-content:space-between;padding:11px 14px;background:#04211f;color:#fff;font-weight:600}
      .su-h-head button{background:none;border:none;color:#fff;font-size:18px;cursor:pointer}
      .su-h-msgs{padding:12px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;flex:1}
      .su-h-msg{padding:9px 11px;border-radius:10px;max-width:90%;word-wrap:break-word}
      .su-h-bot{background:rgba(15,118,110,.12);align-self:flex-start}
      .su-h-usr{background:#0f766e;color:#fff;align-self:flex-end}
      .su-h-chips{display:flex;flex-wrap:wrap;gap:5px;padding:0 12px 10px}
      .su-h-chip{border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;border-radius:999px;padding:4px 9px;font-size:12px;cursor:pointer}
      .su-h-form{display:flex;border-top:1px solid rgba(128,128,128,.22)}
      .su-h-form input{flex:1;border:none;background:transparent;color:inherit;padding:10px 12px;outline:none;font-size:14px}
      .su-h-form button{border:none;background:#0f766e;color:#fff;padding:0 14px;font-weight:600;cursor:pointer}
    `;
    document.head.appendChild(style);

    const btn = document.createElement('button');
    btn.id = 'su-help-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Open Staff-U-Lator Help Assistant');
    btn.textContent = '?';

    const box = document.createElement('div');
    box.id = 'su-help-box';
    box.innerHTML =
      '<div class="su-h-head"><span>Staff-U-Lator Assistant</span><button type="button" id="su-h-close" aria-label="Close">✕</button></div>' +
      '<div class="su-h-msgs" id="su-h-msgs"><div class="su-h-msg su-h-bot">Hi! Ask me anything about <strong>Schedules, Hiring, Time Clock, Timesheets, Payroll, Currencies,</strong> or <strong>Settings</strong>.</div></div>' +
      '<div class="su-h-chips" id="su-h-chips">' +
      ['Publish schedule', 'Hiring & interviews', 'Payroll & CSV', 'Change currency', 'Delete employee', 'Install on phone']
        .map(label => '<button type="button" class="su-h-chip">' + label + '</button>').join('') +
      '</div>' +
      '<form class="su-h-form" id="su-h-form"><input id="su-h-in" placeholder="Type a question..." autocomplete="off"><button type="submit">Ask</button></form>';

    document.body.append(btn, box);

    const msgs = document.getElementById('su-h-msgs');
    const input = document.getElementById('su-h-in');

    function ask(text) {
      const q = text.trim();
      if (!q) return;
      const u = document.createElement('div');
      u.className = 'su-h-msg su-h-usr';
      u.textContent = q;
      msgs.appendChild(u);

      const b = document.createElement('div');
      b.className = 'su-h-msg su-h-bot';
      b.innerHTML = renderMd(findAnswer(q));
      msgs.appendChild(b);
      msgs.scrollTop = msgs.scrollHeight;
    }

    btn.onclick = () => { box.classList.toggle('open'); if (box.classList.contains('open')) input.focus(); };
    document.getElementById('su-h-close').onclick = () => box.classList.remove('open');
    document.getElementById('su-h-form').onsubmit = e => { e.preventDefault(); ask(input.value); input.value = ''; };
    box.querySelectorAll('.su-h-chip').forEach(c => c.onclick = () => ask(c.textContent));
  }

  window.SL = window.SL || { set: function () {} };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountHelp);
  else mountHelp();
})();
