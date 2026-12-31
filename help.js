'use strict';
(function () {
  const TOPICS = [
    {
      q: 'How do I get started or try the live demo?',
      keys: ['start', 'demo', 'free', 'price', 'pricing', 'cost', 'plan', 'pro', 'signup', 'sign up', 'account', 'create business'],
      a: 'Welcome to **Staff-U-Lator**! You can explore everything right away with zero signup by tapping **Try live demo (no login required)** on the home screen—it loads a sample cafe with shifts, time clock punches, and team members. Ready for your own team? Click **Create a business** to start **free** (up to 3 staff members and 1 week of scheduling) or upgrade anytime to **Pro ($19.99/month)** for unlimited staff and full scheduling.'
    },
    {
      q: 'How do I build and publish a weekly schedule?',
      keys: ['schedule', 'rota', 'shift', 'publish', 'draft', 'copy', 'drag', 'week', 'conflict'],
      a: 'Building your rota takes just a minute! Open **Schedule** in the sidebar and click **+** inside any employee and day cell to add a shift, or simply **drag and drop** existing shift chips to move them across days or team members. If two shifts overlap for the same person, Staff-U-Lator highlights the conflict automatically. New shifts stay as **drafts** (private to you) until you click **Publish week**, and **Copy last week** duplicates an entire week forward in one click.'
    },
    {
      q: 'How do open shifts work?',
      keys: ['open shift', 'claim', 'unassigned', 'cover', 'pickup', 'pick up'],
      a: 'Need someone to cover an extra shift? Create a shift in **Schedule** with the employee set to **Open shift** (or use the bottom **Open shifts** row) and click **Publish week**. Every active team member will see that shift on their **Dashboard** under **Open shifts** and can tap **Claim** to pick it up immediately!'
    },
    {
      q: 'How do I add employees and set manager permissions?',
      keys: ['add employee', 'employee', 'staff', 'add', 'edit', 'deactivate', 'delete', 'remove', 'manager', 'permission', 'rate', 'password', 'login'],
      a: 'Adding your team is super easy! Go to **Employees** and click **Add employee**, then enter their name, email, role (**Employee** or **Manager**), and hourly pay rate. Staff-U-Lator instantly creates their account and displays a **temporary password** you can share with them so they can log in right away. Need to make changes later? Click **Edit** on any team member to update their pay rate, customize **Manager permissions**, mark them **Deactivated** (which safely keeps past timesheets), or remove their profile.'
    },
    {
      q: 'How does Hiring & Interviews work?',
      keys: ['hiring', 'hire', 'candidate', 'applicant', 'interview', 'recruit', 'job'],
      a: 'Keep all your job applicants organized in one place! Open **Hiring** in the sidebar and click **Add candidate** to log an applicant’s name, position, phone/email, interview date and time, status, and interview notes. When you are ready to bring them onto your team, simply click **Hire**—Staff-U-Lator automatically converts them into an active Employee and generates their temporary login password!'
    },
    {
      q: 'How do employees clock in, take breaks, and clock out?',
      keys: ['clock', 'time clock', 'punch', 'break', 'lunch', 'in', 'out', 'hours'],
      a: 'Tracking hours is effortless! Team members simply open **Time clock** on their phone or computer and tap **Clock in**. During their shift, they can tap **Start break** and **End break**—break duration is automatically subtracted from worked time. When their shift ends, tapping **Clock out** sends the completed punch straight to **Timesheets**.'
    },
    {
      q: 'How do I review and approve timesheets?',
      keys: ['timesheet', 'approve', 'verify', 'undo', 'review'],
      a: 'Head to **Timesheets** to view every completed clock-in and clock-out for the week, along with exact worked hours. You can click **Approve** on individual shifts or click **Approve all** at the top right to sign off on the entire week in one step.'
    },
    {
      q: 'How is Payroll calculated and exported?',
      keys: ['payroll', 'pay', 'overtime', 'double', 'csv', 'export', 'gross', 'wages', 'salary', 'spreadsheet'],
      a: 'Open **Payroll** for an instant breakdown of regular hours, daily overtime (**1.5x**), double-time (**2x**), and estimated gross pay based on each employee’s hourly rate and completed punches. Ready to run payroll? Click **Export CSV** to download a clean spreadsheet you can open in Excel, Google Sheets, or send straight to your accountant!'
    },
    {
      q: 'How do international currencies work?',
      keys: ['currency', 'usd', 'cad', 'gbp', 'eur', 'aud', 'nzd', 'mxn', 'jpy', 'inr', 'money', 'symbol', 'country', 'international'],
      a: 'Staff-U-Lator works worldwide! By default, it automatically detects local currency from your browser region, or an owner can lock a specific currency (**USD, CAD, GBP, EUR, AUD, NZD, MXN, JPY, INR**) anytime under **Settings → Payroll Currency**.'
    },
    {
      q: 'How do Time Off requests work?',
      keys: ['time off', 'vacation', 'sick', 'pto', 'leave', 'deny', 'request', 'holiday'],
      a: 'Anyone on your team can open **Time off** and tap **Request time off** to submit Vacation, Personal, Sick, or Unpaid dates. Owners and managers with Time Off permission see incoming requests under **Waiting** and can **Approve** or **Deny** them with a single click.'
    },
    {
      q: 'How do I post team announcements?',
      keys: ['announce', 'announcement', 'message', 'news', 'notify', 'post', 'update'],
      a: 'Keep everyone on the same page! Open **Announcements**, type your message, and click **Post to everyone**. Your latest updates appear right on every team member’s **Dashboard** when they log in.'
    },
    {
      q: 'How do I customize Settings, Logo, Overtime, or Dark Mode?',
      keys: ['setting', 'logo', 'week start', '24', '12', 'dark', 'theme', 'backup', 'json', 'erase', 'reset'],
      a: 'Under **Settings**, owners can update the business name, upload a custom company logo, choose which day the workweek starts, switch between **12-hour** and **24-hour** clock formats, adjust daily overtime and double-time thresholds, set the payroll currency, or download a full **JSON backup**. Want a sleek dark theme? Toggle **Dark mode** anytime under **My account**.'
    },
    {
      q: 'Can I install Staff-U-Lator on my phone home screen?',
      keys: ['phone', 'mobile', 'iphone', 'android', 'install', 'app', 'home screen', 'ios'],
      a: 'Yes! Staff-U-Lator works like a native mobile app on any phone. On **iPhone (Safari)**, tap the **Share** icon at the bottom and select **Add to Home Screen**. On **Android (Chrome)**, tap the **⋮ menu** at the top right and select **Install app** or **Add to Home Screen**.'
    },
    {
      q: 'How is our business data kept safe and private?',
      keys: ['security', 'safe', 'hacker', 'privacy', 'protect', 'rls', 'data', 'secure'],
      a: 'Your business data is protected with **HTTPS encryption**, hashed authentication, Content Security Policy (CSP) browser protections, and strict PostgreSQL **Row-Level Security (RLS)**—ensuring every business is completely isolated and staff members only see what their role permissions allow.'
    }
  ];

  function renderMd(text) {
    return String(text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }

  function findAnswer(query) {
    const q = query.toLowerCase().trim();
    if (!q) return 'Welcome! Ask me anything about **getting started**, **Schedules**, **Adding Employees**, **Hiring**, **Time Clock**, **Timesheets**, **Payroll**, **Currencies**, **Time Off**, or **Settings**—I am happy to help!';
    let best = null, bestScore = 0;
    for (const t of TOPICS) {
      let score = 0;
      for (const k of t.keys) {
        if (q.includes(k)) score += k.length;
      }
      if (score > bestScore) { bestScore = score; best = t; }
    }
    if (best) return best.a;
    return 'I would love to help with that! You can ask me about **Starting Free or Live Demo**, **Schedules & Open Shifts**, **Adding Employees & Permissions**, **Hiring & Interviews**, **Time Clock & Breaks**, **Timesheets**, **Multi-Currency Payroll & CSV Export**, **Time Off**, **Announcements**, **Mobile Install**, or **Settings**. Try tapping one of the quick topics below!';
  }

  function mountHelp() {
    if (document.getElementById('su-help-btn')) return;
    const style = document.createElement('style');
    style.textContent = `
      #su-help-btn{position:fixed;right:18px;bottom:18px;z-index:9000;width:48px;height:48px;border-radius:50%;border:none;background:#0f766e;color:#fff;font:700 20px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.28)}
      #su-help-box{position:fixed;right:18px;bottom:76px;z-index:9001;width:min(365px,calc(100vw - 36px));max-height:74vh;display:none;flex-direction:column;background:var(--card,#fff);color:var(--fg,#111827);border:1px solid rgba(128,128,128,.28);border-radius:14px;box-shadow:0 14px 36px rgba(0,0,0,.32);overflow:hidden;font:14px/1.45 system-ui,sans-serif}
      #su-help-box.open{display:flex}
      .su-h-head{display:flex;align-items:center;justify-content:space-between;padding:11px 14px;background:#04211f;color:#fff;font-weight:600}
      .su-h-head button{background:none;border:none;color:#fff;font-size:18px;cursor:pointer}
      .su-h-msgs{padding:12px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;flex:1}
      .su-h-msg{padding:9px 11px;border-radius:10px;max-width:92%;word-wrap:break-word}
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
      '<div class="su-h-msgs" id="su-h-msgs"><div class="su-h-msg su-h-bot">Welcome! 👋 Ask me anything about <strong>Schedules, Add employee, Hiring, Time Clock, Timesheets, Payroll, Currencies,</strong> or <strong>Settings</strong>—I am here to help!</div></div>' +
      '<div class="su-h-chips" id="su-h-chips">' +
      ['Publish schedule', 'Add employee', 'Hiring & interviews', 'Payroll & CSV', 'Change currency', 'Install on phone']
        .map(label => '<button type="button" class="su-h-chip">' + label + '</button>').join('') +
      '</div>' +
      '<form class="su-h-form" id="su-h-form"><input id="su-h-in" placeholder="Ask a question..." autocomplete="off"><button type="submit">Ask</button></form>';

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
