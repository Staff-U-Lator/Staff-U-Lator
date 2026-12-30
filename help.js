'use strict';
/* Staff-U-Lator friendly step-by-step guide */
(function () {
  const A = (id, title, keys, body) => ({ id, title, keys, body });

  const ARTICLES = [
    A('start', 'Getting started in 5 easy steps', 'start begin first setup new quick tour',
      '<p>Welcome to Staff-U-Lator! Follow these simple steps to set up your team:</p><ol>' +
      '<li><b>Step 1 — Settings:</b> Open <b>Settings</b> to enter your business name, pick the day your workweek starts, and set your overtime hours.</li>' +
      '<li><b>Step 2 — Add your team:</b> Go to <b>Employees</b> and add each staff member with their email and hourly pay rate.</li>' +
      '<li><b>Step 3 — Build your week:</b> Open <b>Schedule</b> and click the <b>+</b> button on any day to add shifts.</li>' +
      '<li><b>Step 4 — Publish:</b> Click <b>Publish week</b> at the top so your team can immediately see their shifts on their phones.</li>' +
      '<li><b>Step 5 — Track hours:</b> Have your team use the <b>Time clock</b> to clock in and out so their hours total up automatically.</li></ol>' +
      '<p><a href="#/settings">Open Settings</a> · <a href="#/employees">Open Employees</a></p>'),

    A('demo', 'Try the live demo', 'demo test sample try example preview',
      '<p>Want to look around before creating an account? You can test everything right away:</p><ol>' +
      '<li><b>Step 1:</b> On the home screen, click the green <b>Try live demo (no login required)</b> button.</li>' +
      '<li><b>Step 2:</b> Explore the sample cafe—try dragging shifts on the schedule, claiming an open shift, or clocking in.</li>' +
      '<li><b>Step 3:</b> When you are ready to set up your own business, click <b>Exit Demo</b> in the top banner.</li></ol>'),

    A('account', 'Create your free account', 'signup register account create business free',
      '<p>Setting up your business takes less than two minutes and does not require a credit card:</p><ol>' +
      '<li><b>Step 1:</b> On the home screen, click <b>Create a business</b>.</li>' +
      '<li><b>Step 2:</b> Type in your business name, your name, your email address, and a password (at least 8 characters).</li>' +
      '<li><b>Step 3:</b> Click <b>Create business</b> and you will go straight to your dashboard.</li></ol>' +
      '<p>Your first 3 team members are <b>free forever</b>.</p>'),

    A('login', 'Log in to your account', 'login sign in password',
      '<p>To open your account from any phone, tablet, or computer:</p><ol>' +
      '<li><b>Step 1:</b> Enter the email address and password you signed up with.</li>' +
      '<li><b>Step 2:</b> Click <b>Log in</b>.</li></ol>' +
      '<p>For your safety, your session automatically locks after 15 minutes of inactivity if you walk away from a shared screen.</p>'),

    A('forgot', 'Forgot your password?', 'forgot reset recover locked out',
      '<p>No problem—you can reset your password by email anytime:</p><ol>' +
      '<li><b>Step 1:</b> On the login screen, click <b>Forgot your password?</b></li>' +
      '<li><b>Step 2:</b> Enter your email address and click <b>Send reset link</b>.</li>' +
      '<li><b>Step 3:</b> Open the email we send you, click the link inside, and choose a new password.</li></ol>' +
      '<p>If an employee forgets their password, a manager or owner can also update their details from the <b>Employees</b> page.</p>'),

    A('security', 'Is my business and employee data safe?', 'security privacy safe cloud backup lost phone clear browser sync devices',
      '<p><b>Yes—your data is safely stored in the cloud, not just on one phone or computer.</b></p><ul>' +
      '<li><b>Never lose your records:</b> If you clear your browser history, switch to a new phone, or log in from another computer, all of your schedules, staff details, and timesheets are still right there waiting for you.</li>' +
      '<li><b>Private to your business:</b> Every business is strictly separated. Employees only see their own shifts, hours, and requests.</li>' +
      '<li><b>Protected logins:</b> Passwords are encrypted, and payments are handled safely by Stripe—Staff-U-Lator never sees or stores card numbers.</li>' +
      '<li><b>Downloadable copies:</b> You can also download a backup copy of your records anytime from <b>Settings</b>.</li></ul>'),

    A('devices', 'Using Staff-U-Lator on phones and computers', 'sync devices phone laptop tablet everywhere',
      '<p>Everything updates automatically across all devices:</p><ol>' +
      '<li><b>Step 1:</b> Build your schedule on your laptop, tablet, or phone.</li>' +
      '<li><b>Step 2:</b> Press <b>Publish week</b>.</li>' +
      '<li><b>Step 3:</b> Your employees simply log in on their own phones to see their shifts, claim open shifts, and clock in.</li></ol>'),

    A('addstaff', 'Add an employee', 'add employee staff hire new person invite',
      '<p>Follow these steps to add someone to your team:</p><ol>' +
      '<li><b>Step 1:</b> Click <b>Employees</b> in the left menu.</li>' +
      '<li><b>Step 2:</b> Click the <b>Add employee</b> button at the top right.</li>' +
      '<li><b>Step 3:</b> Enter their first name, last name, email address, hourly pay rate, and role (Employee or Manager).</li>' +
      '<li><b>Step 4:</b> Click <b>Save</b>. A temporary password will appear on screen so you can share it with them for their first login.</li></ol>'),

    A('roles', 'Employee, Manager, and Owner roles', 'role manager owner permission access rights',
      '<p>You control exactly what each person can see and do:</p><ul>' +
      '<li><b>Employee:</b> Can view their own schedule, claim open shifts, clock in and out, and request time off. They cannot see anyone else’s pay rate or private details.</li>' +
      '<li><b>Manager:</b> Can only access the specific tools you check off for them (such as editing schedules or approving timesheets).</li>' +
      '<li><b>Owner:</b> Has full access to everything, including pay rates, settings, and billing.</li></ul>'),

    A('schedule', 'Build a weekly schedule', 'schedule build shift add week rota',
      '<p>Building your weekly schedule takes just a few clicks:</p><ol>' +
      '<li><b>Step 1:</b> Open <b>Schedule</b> from the left menu.</li>' +
      '<li><b>Step 2:</b> Find the row for an employee and click the small <b>+</b> button under the day you want them to work.</li>' +
      '<li><b>Step 3:</b> Pick the start time, end time, and an optional note (like "Opening" or "Front Counter"), then click <b>Save</b>.</li>' +
      '<li><b>Step 4:</b> New shifts start as <b>drafts</b> so you can make changes privately. When you are ready, click <b>Publish week</b> at the top.</li></ol>'),

    A('drag', 'Move or edit a shift', 'drag move shift change day reassign edit',
      '<p>Need to adjust a shift? You have two easy options:</p><ul>' +
      '<li><b>Drag and drop (Computer):</b> Click and drag any shift box to a different day or onto another employee’s row.</li>' +
      '<li><b>Tap to edit (Phone or Computer):</b> Click or tap any shift box to change the person, date, start/end times, or delete it.</li></ul>'),

    A('publish', 'Publish the schedule to your team', 'publish release notify send schedule',
      '<p>Draft shifts stay hidden from staff until you publish them:</p><ol>' +
      '<li><b>Step 1:</b> Review your draft shifts on the <b>Schedule</b> page.</li>' +
      '<li><b>Step 2:</b> Click <b>Publish week</b> at the top right.</li>' +
      '<li><b>Step 3:</b> All shifts for that week become live immediately on your employees’ dashboards.</li></ol>'),

    A('copy', 'Copy last week’s schedule', 'copy last week duplicate reuse',
      '<p>Save time by reusing a schedule you already built:</p><ol>' +
      '<li><b>Step 1:</b> Open the week you want to copy on the <b>Schedule</b> page.</li>' +
      '<li><b>Step 2:</b> Click <b>Copy last week</b> at the top.</li>' +
      '<li><b>Step 3:</b> All shifts copy forward into the next week as drafts so you can tweak them before publishing.</li></ol>'),

    A('open', 'Open shifts your team can claim', 'open shift claim unassigned cover pickup',
      '<p>Need someone to pick up an extra shift without calling around?</p><ol>' +
      '<li><b>Step 1:</b> On the <b>Schedule</b> page, click <b>+</b> in the bottom <b>Open shifts</b> row (or leave Employee set to "Open shift").</li>' +
      '<li><b>Step 2:</b> Click <b>Publish week</b>.</li>' +
      '<li><b>Step 3:</b> Staff see the open shift on their <b>Dashboard</b> and click <b>Claim</b>. The first person to claim it gets the shift automatically.</li></ol>'),

    A('conflict', 'Red border warning on a shift', 'conflict overlap double booked red border warning',
      '<p>If a shift shows a red warning outline, it means that employee already has another overlapping shift scheduled on the same day.</p>' +
      '<p>Click the shift to adjust the times or move it to someone else so you never accidentally double-book a team member.</p>'),

    A('clock', 'Clock in and clock out', 'clock in out time punch start work',
      '<p>Tracking work hours is simple from any phone or computer:</p><ol>' +
      '<li><b>Step 1:</b> Open <b>Time clock</b> in the menu.</li>' +
      '<li><b>Step 2:</b> Click <b>Clock in</b> when your shift starts.</li>' +
      '<li><b>Step 3:</b> Click <b>Clock out</b> when your shift ends. Your total hours are calculated and sent to Timesheets automatically.</li></ol>'),

    A('break', 'Track meal and rest breaks', 'break pause lunch unpaid',
      '<p>While you are clocked in:</p><ol>' +
      '<li><b>Step 1:</b> Click <b>Start break</b> when you step away.</li>' +
      '<li><b>Step 2:</b> Click <b>End break</b> when you return to work.</li></ol>' +
      '<p>Your break time is tracked cleanly alongside your shift.</p>'),

    A('approve', 'Review and approve timesheets', 'approve timesheet hours sign off manager',
      '<p>Before running payroll, review your team’s recorded hours:</p><ol>' +
      '<li><b>Step 1:</b> Open <b>Timesheets</b> from the left menu.</li>' +
      '<li><b>Step 2:</b> Use the arrows at the top to pick the week you want to review.</li>' +
      '<li><b>Step 3:</b> Click <b>Approve</b> next to an individual entry, or click <b>Approve all</b> at the top right to sign off on the whole week.</li></ol>'),

    A('ot', 'Overtime and double time rules', 'overtime double time threshold rules pay',
      '<p>Staff-U-Lator calculates overtime based on the rules you set for your business:</p><ol>' +
      '<li><b>Step 1:</b> Open <b>Settings</b>.</li>' +
      '<li><b>Step 2:</b> Set your <b>Daily overtime after (h)</b> (default is 8 hours) and <b>Double time after (h)</b> (default is 12 hours).</li>' +
      '<li><b>Step 3:</b> Click <b>Save settings</b>.</li></ol>'),

    A('timeoff', 'Request and approve time off', 'time off vacation sick holiday request approve deny',
      '<p><b>For employees requesting time off:</b></p><ol>' +
      '<li>Open <b>Time off</b> and click <b>Request time off</b>.</li>' +
      '<li>Pick your start date, end date, and reason (Vacation, Personal, Sick, or Unpaid), then click <b>Send request</b>.</li></ol>' +
      '<p><b>For managers approving requests:</b></p><ol>' +
      '<li>Open <b>Time off</b> and look under the <b>Waiting</b> section.</li>' +
      '<li>Click <b>Approve</b> or <b>Deny</b>—the employee sees their updated status right away.</li></ol>'),

    A('announce', 'Send team announcements', 'announcement notice broadcast message everyone news',
      '<p>Need to share an update with everyone at once?</p><ol>' +
      '<li><b>Step 1:</b> Open <b>Announcements</b> in the menu.</li>' +
      '<li><b>Step 2:</b> Type your message in the box and click <b>Post to everyone</b>.</li>' +
      '<li><b>Step 3:</b> Your note appears right on every team member’s Dashboard when they log in.</li></ol>'),

    A('pricing', 'Plans, pricing, and free tier', 'price pricing cost plan free pro monthly yearly billing cancel refund',
      '<p>Simple, flat pricing per business—never per employee:</p><ul>' +
      '<li><b>Free Forever ($0):</b> Up to 3 team members, weekly scheduling, time clock, and timesheets.</li>' +
      '<li><b>Pro Monthly ($19.99/month):</b> Unlimited team members, unlimited scheduling, open shifts, time off approvals, and backups.</li>' +
      '<li><b>Pro Yearly ($199.99/year):</b> Everything in Pro Monthly with <b>2 months free</b>.</li></ul>' +
      '<p>No contracts—cancel anytime in one click, plus a 14-day no-questions-asked refund policy. <a href="#/pricing">View Pricing</a></p>'),

    A('install', 'Add Staff-U-Lator to your phone home screen', 'install home screen app phone android iphone',
      '<p>You can put Staff-U-Lator right on your phone’s home screen like a regular app:</p><ul>' +
      '<li><b>iPhone (Safari):</b> Tap the <b>Share</b> button at the bottom of your screen, scroll down, and tap <b>Add to Home Screen</b>.</li>' +
      '<li><b>Android (Chrome):</b> Tap the <b>three dots</b> in the top right corner and tap <b>Add to Home screen</b> or <b>Install app</b>.</li></ul>'),

    A('theme', 'Switch between Light and Dark mode', 'dark light theme night appearance',
      '<p>To switch between light and dark colors:</p><ol>' +
      '<li><b>Step 1:</b> Click <b>My account</b> at the bottom of the left menu.</li>' +
      '<li><b>Step 2:</b> Click <b>Toggle dark mode</b>.</li></ol>')
  ];

  const SUGGEST = [
    'Getting started in 5 easy steps',
    'Try the live demo',
    'Is my business and employee data safe?',
    'Add an employee',
    'Build a weekly schedule',
    'Clock in and clock out',
    'Plans, pricing, and free tier'
  ];

  let panel, msgs, input, fab, opened = false;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

  function search(q) {
    const words = q.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2);
    if (!words.length) return [];
    return ARTICLES.map(a => {
      const title = a.title.toLowerCase();
      const body = a.body.replace(/<[^>]+>/g, ' ').toLowerCase();
      let score = 0;
      words.forEach(w => {
        if (title.includes(w)) score += 8;
        if (a.keys.includes(w)) score += 5;
        if (body.includes(w)) score += 1;
      });
      return { a, score };
    }).filter(x => x.score > 0).sort((x, y) => y.score - x.score).slice(0, 3);
  }

  function bubble(html, mine) {
    const d = document.createElement('div');
    d.className = mine ? 'help-me' : 'help-bot';
    d.innerHTML = html;
    msgs.append(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }

  function chips(list, label) {
    const wrap = document.createElement('div');
    wrap.className = 'help-chips';
    list.forEach(t => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'help-chip';
      b.textContent = t;
      b.addEventListener('click', () => ask(t));
      wrap.append(b);
    });
    const d = bubble('');
    if (label) d.append(label);
    d.append(wrap);
    return d;
  }

  function ask(q) {
    const text = String(q || '').trim();
    if (!text) return;
    bubble(esc(text), true);
    input.value = '';

    if (/^(hi|hello|hey|help)\b/i.test(text) && text.length < 12) {
      greet();
      return;
    }
    if (/^(thanks|thank you|cheers)\b/i.test(text)) {
      bubble('<p>You’re welcome! Click the <b>?</b> button anytime you need a hand.</p>');
      return;
    }

    const hits = search(text);
    if (!hits.length) {
      bubble('<p>I didn’t quite catch that—try picking one of these helpful topics below:</p>');
      chips(SUGGEST.slice(0, 5));
      return;
    }

    const top = hits[0].a;
    bubble('<p><b>' + esc(top.title) + '</b></p>' + top.body);

    if (hits.length > 1) {
      const wrap = document.createElement('div');
      wrap.className = 'help-chips';
      hits.slice(1).forEach(h => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'help-chip';
        b.textContent = h.a.title;
        b.addEventListener('click', () => ask(h.a.title));
        wrap.append(b);
      });
      bubble('<p class="muted" style="font-size:.8rem;margin:.2rem 0 0">Related guides:</p>').append(wrap);
    }
  }

  function greet() {
    bubble('<p>Hi there! I’m your Staff-U-Lator guide. Ask me any question, or tap a topic below for simple step-by-step instructions:</p>');
    chips(SUGGEST);
  }

  function build() {
    fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'help-fab';
    fab.id = 'help-fab';
    fab.textContent = '?';
    fab.setAttribute('aria-label', 'Open help guide');
    fab.setAttribute('aria-expanded', 'false');
    fab.addEventListener('click', toggle);

    panel = document.createElement('section');
    panel.className = 'help-panel';
    panel.id = 'help-panel';
    panel.setAttribute('aria-label', 'Help guide');
    panel.hidden = true;
    panel.innerHTML =
      '<div class="help-head"><strong>How can I help?</strong>' +
      '<button type="button" class="icon-btn" id="help-close" aria-label="Close help">✕</button></div>' +
      '<div class="help-msgs" id="help-msgs" aria-live="polite"></div>' +
      '<div class="help-foot">Simple step-by-step guide · Always available</div>' +
      '<form class="help-form" id="help-form"><input id="help-input" placeholder="Ask a question..." aria-label="Your question" autocomplete="off">' +
      '<button type="submit" class="btn btn-primary btn-sm">Send</button></form>';

    document.body.append(fab, panel);
    msgs = document.getElementById('help-msgs');
    input = document.getElementById('help-input');

    document.getElementById('help-close').addEventListener('click', toggle);
    document.getElementById('help-form').addEventListener('submit', e => {
      e.preventDefault();
      ask(input.value);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && opened) toggle();
    });
  }

  function toggle() {
    opened = !opened;
    panel.hidden = !opened;
    fab.setAttribute('aria-expanded', opened ? 'true' : 'false');
    fab.textContent = opened ? '✕' : '?';
    if (opened) {
      if (!msgs.childElementCount) greet();
      input.focus();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
