'use strict';
/* Staff-U-Lator help assistant. Built-in guide — works offline with no API key. */
(function () {
  const A = (id, title, keys, body) => ({ id, title, keys, body });

  const ARTICLES = [
    A('tour', 'Take a quick 5-step tour', 'start begin first setup new quick tour guide overview',
      '<p>Welcome to <strong>Staff-U-Lator</strong>! Here is the fastest way to get your team running:</p>' +
      '<ol>' +
      '<li><strong>Settings:</strong> Set your business name, week start day, 12/24h clock format, and daily overtime/double-time thresholds.</li>' +
      '<li><strong>Employees:</strong> Add your team members, hourly pay rates, and manager permissions.</li>' +
      '<li><strong>Schedule:</strong> Build the week (or copy last week) and press <strong>Publish week</strong> when ready.</li>' +
      '<li><strong>Time Clock &amp; Timesheets:</strong> Staff clock in/out and track breaks; managers review and approve hours.</li>' +
      '<li><strong>Backups:</strong> Export a full JSON snapshot anytime in Settings.</li>' +
      '</ol>' +
      '<p>Nothing is visible to staff until you publish the schedule.</p>'),

    A('demo', 'Try the live demo (no login)', 'demo test sample try example bluebird preview explore',
      '<p>Click <strong>Try live demo (no login required)</strong> right below the login form to explore <strong>Bluebird Cafe</strong> as an owner.</p>' +
      '<p>You can test adding/dragging shifts, claiming open shifts, clocking in and out, approving timesheets, and posting announcements. Changes stay in memory and reset when you press <strong>Exit Demo</strong> or reload.</p>'),

    A('account', 'Create your account & business', 'signup register account create business onboarding',
      '<p>On the login card, select <strong>Create a business</strong> and enter your business name, your name, email, and a password (8+ characters).</p>' +
      '<p>If email confirmation is turned on, click the link in your inbox first, then log in to finish naming your workspace.</p>'),

    A('login', 'Log in & auto-lock security', 'login sign in password auto lock timeout session',
      '<p>Enter your email and password and click <strong>Log in</strong>. For shared shop tablets or front-desk screens, sessions automatically lock after <strong>15 minutes</strong> of inactivity (adjustable in Settings).</p>'),

    A('forgot', 'Forgot your password', 'forgot reset recover locked out email link',
      '<p>Click <strong>Forgot your password?</strong> on the login screen and enter your email address. You will receive a password reset link from Supabase—open it to choose a new password.</p>'),

    A('addstaff', 'Add employees & set permissions', 'add employee staff hire new person invite role manager',
      '<p>Go to <strong>Employees → Add employee</strong> to enter a team member’s name, email, hourly pay rate, and role:</p>' +
      '<ul>' +
      '<li><strong>Employee:</strong> Sees only their own shifts, open shifts they can claim, their time clock, and their time-off requests.</li>' +
      '<li><strong>Manager:</strong> Gets access only to the specific permissions you check (Employees, Schedule, Time off, Timesheets, Pay rates, Settings, Announcements).</li>' +
      '<li><strong>Owner:</strong> Full access to everything, including billing and data controls.</li>' +
      '</ul>' +
      '<p>Saving creates their login and shows a temporary password to share privately. The Free plan includes up to <strong>3 team members</strong>.</p>'),

    A('schedule', 'How do I build & publish a schedule?', 'schedule build shift add week rota publish copy drag',
      '<p>Open <strong>Schedule</strong> to see your team grid for the week:</p>' +
      '<ul>' +
      '<li><strong>Add shifts:</strong> Click <strong>+</strong> in any cell to set start/end times and a role note.</li>' +
      '<li><strong>Move or reassign:</strong> Drag and drop shifts between days or staff on desktop, or tap any shift to edit or delete it.</li>' +
      '<li><strong>Reuse weeks:</strong> Click <strong>Copy last week</strong> to duplicate shifts forward as drafts.</li>' +
      '<li><strong>Publish:</strong> Draft shifts stay hidden from staff until you press <strong>Publish week</strong>.</li>' +
      '</ul>'),

    A('conflict', 'Conflict warnings (red shift outline)', 'conflict overlap double booked red border warning',
      '<p>If an employee is scheduled for two overlapping shifts on the same day, Staff-U-Lator highlights those shifts with a <strong>red outline</strong> so you catch double-bookings before publishing.</p>'),

    A('open', 'How do open shifts & claiming work?', 'open shift claim unassigned cover pickup dashboard',
      '<p>When adding a shift, leave <strong>Employee</strong> set to <em>Open shift</em> (or drag a shift into the Open shifts row). Once published, it appears with a dashed green border.</p>' +
      '<p>Any active team member can claim it directly from their <strong>Dashboard</strong> with one tap.</p>'),

    A('clock', 'How do time clock, breaks & overtime work?', 'clock in out time punch break overtime double time hours',
      '<p>Staff open <strong>Time clock</strong> and tap <strong>Clock in</strong> when their shift starts:</p>' +
      '<ul>' +
      '<li><strong>Break tracking:</strong> Tap <strong>Start break</strong> and <strong>End break</strong> during unpaid breaks.</li>' +
      '<li><strong>Overtime &amp; double time:</strong> Configure your daily overtime threshold (default 8h) and double-time threshold (default 12h) in <strong>Settings</strong>.</li>' +
      '<li><strong>Clock out:</strong> Tap <strong>Clock out</strong> at the end of the shift to send the entry to Timesheets for approval.</li>' +
      '</ul>'),

    A('approve', 'How do I approve timesheets & time off?', 'approve timesheet hours sign off manager time off vacation sick',
      '<p>Managers and owners with permission can review team records in two places:</p>' +
      '<ul>' +
      '<li><strong>Timesheets:</strong> Review weekly clock-ins/outs and total hours, then click <strong>Approve</strong> on individual rows or <strong>Approve all</strong>.</li>' +
      '<li><strong>Time off:</strong> Staff submit Vacation, Personal, Sick, or Unpaid requests; approvers see pending requests under <strong>Waiting</strong> and can <strong>Approve</strong> or <strong>Deny</strong> with a clear status trail.</li>' +
      '</ul>'),

    A('announce', 'Team announcements', 'announcement notice broadcast message everyone news',
      '<p>Open <strong>Announcements</strong> to post updates visible on every employee’s Dashboard—ideal for menu changes, policy reminders, or shift notes without messy group texts.</p>'),

    A('backup', 'How do I back up data or install on my phone?', 'backup export save json install home screen app phone android iphone offline sync',
      '<p>Your data is never trapped:</p>' +
      '<ul>' +
      '<li><strong>Instant JSON Backup:</strong> Go to <strong>Settings → Download JSON</strong> anytime to export your business settings, staff, shifts, punches, time off, and announcements.</li>' +
      '<li><strong>Cloud Sync:</strong> All records live securely in Supabase, so phones, tablets, and desktops stay in sync automatically.</li>' +
      '<li><strong>Install as an App:</strong> In Chrome/Android tap <em>Menu → Install app</em>; in Safari/iPhone tap <em>Share → Add to Home Screen</em>. Once loaded, the app shell works offline too.</li>' +
      '</ul>'),

    A('theme', 'Light & dark mode', 'dark light theme night appearance contrast',
      '<p>Go to <strong>My account → Toggle dark mode</strong> to switch between light and dark themes. Your preference is saved automatically on your device.</p>'),

    A('pricing', 'Compare Free vs. Pro plans ($19.99 USD/mo)', 'price cost plan free pro upgrade pay subscription billing stripe refund cancel',
      '<p><strong>Free Forever ($0):</strong> Up to 3 team members, 1 week of scheduling, time clock, timesheets, and backups (plus the full Live Demo).</p>' +
      '<p><strong>Pro Monthly ($19.99 USD/mo) or Pro Yearly ($199.99 USD/yr — 2 months free):</strong> Unlimited team members, unlimited multi-week scheduling, open shifts, time off, and full reporting.</p>' +
      '<p>Manage cards, receipts, or cancellations anytime in <strong>Billing</strong> via Stripe. Because you can try the Live Demo and Free plan before subscribing, all subscription payments are final and non-refundable—cancel anytime and your access continues until the end of your paid period.</p>')
  ];

  const SUGGEST = [
    'Take a quick 5-step tour',
    'Try the live demo (no login)',
    'How do I build & publish a schedule?',
    'How do open shifts & claiming work?',
    'How do time clock, breaks & overtime work?',
    'How do I approve timesheets & time off?',
    'How do I back up data or install on my phone?',
    'Compare Free vs. Pro plans ($19.99 USD/mo)'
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

    if (/^(hi|hello|hey|help)\b/i.test(text) && text.length < 15) {
      greet();
      return;
    }
    if (/^(thanks|thank you|cheers)\b/i.test(text)) {
      bubble('<p>You’re very welcome! Tap the <strong>?</strong> button anytime if you need a hand.</p>');
      return;
    }

    const hits = search(text);
    if (!hits.length) {
      bubble('<p>I didn’t find an exact match for that yet — try another keyword or pick one of these helpful guides:</p>');
      chips(SUGGEST.slice(0, 5));
      return;
    }

    const top = hits[0].a;
    bubble('<p><strong>' + esc(top.title) + '</strong></p>' + top.body);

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
      const rel = bubble('<p><strong>Related topics you might find helpful:</strong></p>');
      rel.append(wrap);
    }
  }

  function greet() {
    bubble(
      '<p><strong>Welcome to Staff-U-Lator!</strong> 👋</p>' +
      '<p>I’m your built-in guide for scheduling, open shifts, time clock &amp; breaks, timesheet approvals, time off, and backups. Ask a question below or pick a topic to get started:</p>'
    );
    chips(SUGGEST);
  }

  function build() {
    fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'help-fab';
    fab.id = 'help-fab';
    fab.textContent = '?';
    fab.setAttribute('aria-label', 'Open Staff-U-Lator help assistant');
    fab.setAttribute('aria-expanded', 'false');
    fab.addEventListener('click', toggle);

    panel = document.createElement('section');
    panel.className = 'help-panel';
    panel.id = 'help-panel';
    panel.setAttribute('aria-label', 'Staff-U-Lator Help Assistant');
    panel.hidden = true;
    panel.innerHTML =
      '<div class="help-head"><strong>Staff-U-Lator Guide</strong>' +
      '<button type="button" class="icon-btn" id="help-close" aria-label="Close help">✕</button></div>' +
      '<div class="help-msgs" id="help-msgs" aria-live="polite"></div>' +
      '<div class="help-foot">Instant answers for every screen · Works offline</div>' +
      '<form class="help-form" id="help-form">' +
      '<input id="help-input" placeholder="Ask about shifts, clock-in, overtime, billing..." aria-label="Your question" autocomplete="off">' +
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
