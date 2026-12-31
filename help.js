'use strict';
/* Staff-U-Lator help chat. Offline, no service, no API key. */
(function () {
  const A = (id, title, keys, body) => ({ id, title, keys, body });

  const ARTICLES = [
    A('start', 'Getting started in ten minutes', 'start begin first setup new quick tour',
      '<p>Welcome. Here is the fastest safe order to set this up.</p>' +
      '<ol><li>Settings: set your business name, week start day and pay rules.</li>' +
      '<li>Employees: add each person with a pay rate and role. They get a temp password to log in with.</li>' +
      '<li>Schedule: build the week, then press Publish week.</li>' +
      '<li>Settings: download a backup and keep it somewhere safe.</li></ol>' +
      '<p>Do those in order and nothing will surprise you later.</p>' +
      '<p><a href="#/settings">Open Settings</a> · <a href="#/employees">Open Employees</a></p>'),
    A('account', 'Create your account', 'signup register account create business',
      '<p>On the front page, fill in your business name, your name, email and a password of at least eight characters.</p>' +
      '<p>We send a confirmation email. Click the link in it, then log in.</p>'),
    A('login', 'Log in', 'login sign in password',
      '<p>Enter your email and password on the front page and press Log in.</p>' +
      '<p>Staff log in at the same address with the email and temporary password you gave them.</p>'),
    A('forgot', 'Forgot your password', 'forgot reset recover locked out',
      '<p>On the login screen press Forgot your password? and enter your email. We send a reset link.</p>' +
      '<p>If you are a manager, you can also set a fresh password for a staff member from Employees.</p>'),
    A('addstaff', 'Add an employee', 'add employee staff hire new person',
      '<p>Go to Employees and press Add employee.</p>' +
      '<p>Fill in their name, email, pay rate and role. When you save, a temporary password appears — copy it and give it to them privately. They log in with it.</p>' +
      '<p>Employees can be deactivated later instead of deleted, so their history stays.</p>'),
    A('roles', 'Roles and permissions', 'role manager owner permission access rights',
      '<p>Three roles exist.</p>' +
      '<ul><li><strong>Employee</strong>: own schedule, own hours, own requests. Nothing else.</li>' +
      '<li><strong>Manager</strong>: only the permissions you tick. Grant the minimum.</li>' +
      '<li><strong>Owner</strong>: everything, always.</li></ul>' +
      '<p>Permissions cover adding employees, editing schedules, approving time off, approving timesheets, seeing pay rates, changing settings and posting announcements.</p>'),
    A('schedule', 'Build a schedule', 'schedule build shift add week rota',
      '<p>Open Schedule. Every employee is a row, every day a column.</p>' +
      '<p>Press the small + in a cell to add a shift. Set the times and any note, then save.</p>' +
      '<p>Nothing reaches staff until you press Publish week.</p>'),
    A('drag', 'Move a shift', 'drag move shift change day reassign',
      '<p>Drag a shift block onto another cell.</p>' +
      '<p>Drag down the same column to change the day. Drag sideways to give it to another person.</p>' +
      '<p>Click a shift instead to edit it exactly. On a phone, tap it; dragging works best on a desktop.</p>'),
    A('publish', 'Publish a week', 'publish release notify send schedule',
      '<p>Drafts are invisible to staff. Publishing is the moment they see their shifts.</p>' +
      '<p>Press Publish week at the top of the Schedule page.</p>' +
      '<p>Editing a published shift later does not re-publish automatically; tell the person directly if it matters.</p>'),
    A('copy', 'Copy a week', 'copy last week duplicate reuse',
      '<p>Press Copy last week on the Schedule page. It duplicates the week into the next one as drafts.</p>' +
      '<p>Nothing is published until you press Publish week, so you can adjust first.</p>'),
    A('open', 'Open shifts and claiming', 'open shift claim unassigned cover pickup',
      '<p>Add a shift and leave the employee as Open shift. It shows as a green dashed block and can be claimed.</p>' +
      '<p>Staff see open published shifts on their dashboard and press Claim.</p>'),
    A('conflict', 'Red outline on a shift', 'conflict overlap double booked red border',
      '<p>A red outline means the same person has two overlapping shifts on one day.</p>' +
      '<p>It does not stop you saving. It is a warning to fix before publishing.</p>'),
    A('clock', 'Clock in and out', 'clock in out time punch start work',
      '<p>Open Time Clock and press Clock in.</p>' +
      '<p>Press Clock out when finished. The entry lands in the timesheet as pending.</p>'),
    A('break', 'Take a break', 'break pause lunch unpaid',
      '<p>While clocked in, press Start break. Press End break when you return.</p>' +
      '<p>Forgetting to end a break understates your hours.</p>'),
    A('approve', 'Approve timesheets', 'approve timesheet hours sign off manager',
      '<p>Go to Timesheets. Press Approve on a row, or Approve all for the week.</p>' +
      '<p>Approved hours feed payroll. Undo reverses a mistake.</p>'),
    A('timeoff', 'Time off requests', 'time off vacation sick holiday request approve deny',
      '<p>Anyone can press Request time off, choose a type and dates, and submit.</p>' +
      '<p>Approving or denying is done from the Time Off page. The requester is told either way.</p>'),
    A('announce', 'Announcements', 'announcement notice broadcast message everyone news',
      '<p>Announcements go to the whole team at once.</p>' +
      '<p>People with the send announcements permission write one on the Announcements page and press Post to everyone.</p>'),
    A('settings', 'Settings', 'settings business name week start rules config',
      '<p>Settings holds the business name, logo, week start day, pay rules and clock format.</p>' +
      '<p>Press Save settings or nothing changes.</p>'),
    A('backup', 'Back up your data', 'backup export save json copy protect',
      '<p>Your data lives in the cloud, but keep your own copy anyway. Settings then Download JSON.</p>' +
      '<p>Do it weekly and keep the file off the device.</p>'),
    A('devices', 'Using it on another device', 'sync devices phone laptop separate empty missing different',
      '<p>Your data is shared, not copied. Log in with the same email and password on any phone, tablet or computer and you see the same business.</p>' +
      '<p>Each person has their own login, so staff see only their own schedule and hours.</p>'),
    A('install', 'Install it on your phone', 'install home screen app phone android iphone',
      '<p><strong>Android, Chrome:</strong> menu, then Install app or Add to Home screen.</p>' +
      '<p><strong>iPhone, Safari:</strong> Share, then Add to Home Screen.</p>' +
      '<p>Once installed it opens full screen like a normal app.</p>'),
    A('offline', 'Does it work offline?', 'offline no signal airplane internet connection',
      '<p>The app opens offline and keeps showing the last page you loaded.</p>' +
      '<p>Saving needs a connection, because your data is shared with your team.</p>'),
    A('clockformat', 'Switch between 1:32 PM and 13:32', 'clock format 12 hour 24 hour am pm time display',
      '<p>Settings, Clock format. Pick 1:32 PM or 13:32.</p>'),
    A('theme', 'Dark mode', 'dark light theme night appearance contrast',
      '<p>Press the moon or sun icon, or use the button under My account.</p>'),
    A('security', 'Security and privacy', 'security privacy safe hash password encrypted who can see',
      '<p>Passwords are hashed and never stored as text. Sessions expire and auto-lock when idle.</p>' +
      '<p>Each business is isolated at the database level, so one business cannot read another. Staff see only their own records.</p>'),
    A('blank', 'Blank screen or stuck loading', 'blank white stuck loading broken nothing shows',
      '<p>Usually a stale cached file. Hold Ctrl and press F5, or Ctrl+Shift+R. On a phone, close the tab and reopen.</p>'),
    A('billing', 'Plans and billing', 'billing plan price pay upgrade cancel subscription invoice receipt',
      '<p>Free covers three team members and one week of schedule. Pro is $19.99 a month or $199.99 a year and removes both limits.</p>' +
      '<p>Open Billing to upgrade, change your card, get receipts or cancel. Cancel any time; access runs to the end of the paid period.</p>')
  ];

  const SUGGEST = ['Getting started', 'Add an employee', 'Build a schedule', 'Publish a week',
    'Clock in and out', 'Back up your data', 'Using it on another device', 'Plans and billing'];

  let panel, msgs, input, fab, opened = false;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function search(q) {
    const words = q.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2);
    if (!words.length) return [];
    return ARTICLES.map(a => {
      const title = a.title.toLowerCase();
      const body = a.body.replace(/<[^>]+>/g, ' ').toLowerCase();
      let score = 0;
      words.forEach(w => { if (title.includes(w)) score += 8; if (a.keys.includes(w)) score += 5; if (body.includes(w)) score += 1; });
      return { a, score };
    }).filter(x => x.score > 0).sort((x, y) => y.score - x.score).slice(0, 3);
  }

  function bubble(html, mine) {
    const d = document.createElement('div');
    d.className = mine ? 'help-me' : 'help-bot';
    d.innerHTML = html;
    msgs.append(d); msgs.scrollTop = msgs.scrollHeight;
    return d;
  }

  function chips(list) {
    const wrap = document.createElement('div');
    wrap.className = 'help-chips';
    list.forEach(t => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'help-chip'; b.textContent = t;
      b.addEventListener('click', () => ask(t));
      wrap.append(b);
    });
    bubble('').append(wrap);
  }

  function ask(q) {
    const text = String(q || '').trim();
    if (!text) return;
    bubble(esc(text), true);
    input.value = '';
    if (/^(hi|hello|hey|help)\b/i.test(text) && text.length < 12) { greet(); return; }
    if (/^(thanks|thank you|cheers)\b/i.test(text)) { bubble('<p>Any time. Press the ? button whenever you need it.</p>'); return; }
    const hits = search(text);
    if (!hits.length) { bubble('<p>I do not have that one. Try different words, or pick a topic.</p>'); chips(SUGGEST.slice(0, 4)); return; }
    bubble('<p><strong>' + esc(hits[0].a.title) + '</strong></p>' + hits[0].a.body);
    if (hits.length > 1) {
      const wrap = document.createElement('div'); wrap.className = 'help-chips';
      hits.slice(1).forEach(h => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'help-chip'; b.textContent = h.a.title;
        b.addEventListener('click', () => ask(h.a.title));
        wrap.append(b);
      });
      bubble('<p>Related:</p>').append(wrap);
    }
  }

  function greet() {
    bubble('<p>Hi. I am the built-in guide and I know every screen in this app.</p><p>Ask me anything, or start with one of these.</p>');
    chips(SUGGEST);
  }

  function build() {
    fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'help-fab'; fab.id = 'help-fab';
    fab.textContent = '?'; fab.setAttribute('aria-label', 'Open help chat'); fab.setAttribute('aria-expanded', 'false');
    fab.addEventListener('click', toggle);

    panel = document.createElement('section');
    panel.className = 'help-panel'; panel.id = 'help-panel'; panel.setAttribute('aria-label', 'Help chat');
    panel.hidden = true;
    panel.innerHTML = '<div class="help-head"><strong>How can I help?</strong><button type="button" class="icon-btn" id="help-close" aria-label="Close help">✕</button></div>' +
      '<div class="help-msgs" id="help-msgs" aria-live="polite"></div>' +
      '<div class="help-foot">Answers come from a built-in guide.</div>' +
      '<form class="help-form" id="help-form"><input id="help-input" placeholder="Ask how to do something" aria-label="Your question" autocomplete="off"><button type="submit" class="btn btn-primary btn-sm">Send</button></form>';

    document.body.append(fab, panel);
    msgs = document.getElementById('help-msgs');
    input = document.getElementById('help-input');

    document.getElementById('help-close').addEventListener('click', toggle);
    document.getElementById('help-form').addEventListener('submit', e => { e.preventDefault(); ask(input.value); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && opened) toggle(); });
  }

  function toggle() {
    opened = !opened;
    panel.hidden = !opened;
    fab.setAttribute('aria-expanded', opened ? 'true' : 'false');
    fab.textContent = opened ? '✕' : '?';
    if (opened) { if (!msgs.childElementCount) greet(); input.focus(); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
