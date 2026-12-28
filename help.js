'use strict';
/* Staff-U-Lator help chat. Offline, no service, no API key. */
(function () {
  const A = (id, title, keys, body) => ({ id, title, keys, body });

  const ARTICLES = [
    A('start', 'Getting started in ten minutes', 'start begin first setup new quick tour',
      '<p>Welcome. Here is the fastest safe order to set this up.</p><ol>' +
      '<li>Settings: set your business name, week start day and pay rules.</li>' +
      '<li>Departments & Roles: add your departments, positions and locations.</li>' +
      '<li>Employees: add each person with a pay rate and role.</li>' +
      '<li>Availability: have each person fill in when they can work.</li>' +
      '<li>Schedule: build the week, then press Publish week.</li>' +
      '<li>Settings: download a backup and keep it somewhere safe.</li></ol>' +
      '<p>Do those in order and nothing will surprise you later.</p>' +
      '<p><a href="#/settings">Open Settings</a> · <a href="#/employees">Open Employees</a></p>'),
    A('account', 'Create your account', 'signup register account create business',
      '<p>On the login screen, choose Create an account.</p><p>Enter your name, business name, email and a password of at least eight characters. Email is only used to log in; nothing is sent to it.</p>' +
      '<p>The moment you finish, a recovery code appears. Write it on paper. It is the only way back in if you forget the password.</p>'),
    A('login', 'Log in', 'login sign in password',
      '<p>Enter your email and password on the login screen and press Log in.</p>' +
      '<p>Five wrong passwords in a row locks that email for one minute. Ten locks it for fifteen minutes. Wait it out; nothing is broken.</p>' +
      '<p>Sessions last 72 hours and auto-lock after 15 minutes idle by default.</p>'),
    A('forgot', 'Forgot your password', 'forgot reset recover recovery code locked out',
      '<p>On the login screen choose Forgot password? Use a recovery code.</p>' +
      '<p>Enter your email, the recovery code you saved, and a new password. The code works once, then it is spent.</p>' +
      '<p>Lost the code too? An owner or manager can set a temporary password from the Employees page.</p>' +
      '<p>If the owner is locked out with no code, the data is still on the device but the account cannot be opened.</p>'),
    A('addstaff', 'Add an employee', 'add employee staff hire new person',
      '<p>Go to Employees and press Add employee.</p>' +
      '<p>Fill in their name, email, employee number, pay rate, department, position and role. Give a temporary password and share it privately.</p>' +
      '<p>When you save, a screen shows the temporary password and a recovery code. Copy both to the person. The recovery code is shown once.</p>'),
    A('roles', 'Roles and permissions', 'role manager owner permission access rights',
      '<p>Three roles exist.</p><ul>' +
      '<li><b>Employee</b>: own schedule, own hours, own requests. Nothing else.</li>' +
      '<li><b>Manager</b>: only the permissions you tick. Grant the minimum.</li>' +
      '<li><b>Owner</b>: everything, always.</li></ul>' +
      '<p>Permissions cover adding employees, editing schedules, approving time off, approving timesheets, seeing pay rates, changing settings and posting announcements.</p>'),
    A('schedule', 'Build a schedule', 'schedule build shift add week rota',
      '<p>Open Schedule. Every employee is a row, every day a column.</p>' +
      '<p>Press the small + in a cell to add a shift. Set the times, position, location and any note, then save.</p>' +
      '<p>Repeat weekly fills the same shift into the next weeks as drafts.</p>' +
      '<p>Nothing reaches staff until you press Publish week.</p>'),
    A('drag', 'Move a shift', 'drag move shift change day reassign',
      '<p>On the Schedule page, drag a shift block onto another cell.</p>' +
      '<p>Drag down the same column to change the day. Drag sideways to give it to another person.</p>' +
      '<p>Click a shift instead to edit it exactly. On a phone, tap it; dragging works best on a desktop.</p>'),
    A('publish', 'Publish a week', 'publish release notify send schedule',
      '<p>Drafts are invisible to staff. Publishing is the moment they see their shifts.</p>' +
      '<p>Press Publish week at the top of the Schedule page. Every affected employee gets a notification and must press Acknowledge.</p>' +
      '<p>Editing a published shift later does not re-notify automatically; tell the person directly if it matters.</p>'),
    A('copy', 'Copy last week', 'copy last week duplicate reuse',
      '<p>Press Copy last week on the Schedule page. It duplicates the previous week into the current one as drafts.</p>' +
      '<p>Nothing is published until you press Publish week, so you can adjust first.</p>'),
    A('templates', 'Save and apply a template', 'template save pattern recurring standard week',
      '<p>A template stores a whole week of shifts without dates.</p>' +
      '<p>Build a good week, press Save as template, name it. Later, open any week and press Apply template to drop those shifts in as drafts.</p>'),
    A('open', 'Open shifts and claiming', 'open shift claim unassigned cover pickup',
      '<p>Add a shift and leave the employee as Open shift. It shows as a green dashed block and can be claimed.</p>' +
      '<p>Staff see open published shifts under My Schedule and press Claim. Managers are notified.</p>' +
      '<p>Claiming assigns the shift instantly; check it did not push someone into overtime.</p>'),
    A('avail', 'Availability', 'availability unavailable days hours can work',
      '<p>Availability says when a person can work. Everyone fills in their own.</p>' +
      '<p>Untick a day to mark it unavailable, or set the hours they can work.</p>' +
      '<p>A shift outside those hours still saves, but the block gets a dotted red border on the schedule as a warning.</p>'),
    A('conflict', 'Red outline on a shift', 'conflict overlap double booked red border',
      '<p>A solid red outline means the same person has two overlapping shifts on one day.</p>' +
      '<p>A dotted red outline means the shift falls outside their availability.</p>' +
      '<p>Neither stops you saving. Both are warnings to fix before publishing.</p>'),
    A('clock', 'Clock in and out', 'clock in out time punch start work',
      '<p>Open Time Clock and press Clock in. The big clock shows the running time.</p>' +
      '<p>Press Clock out when finished. The entry lands in your timesheet as pending.</p>' +
      '<p>You cannot clock in twice on the same day without clocking out first.</p>'),
    A('break', 'Take a break', 'break pause lunch unpaid',
      '<p>While clocked in, press Start break. Press End break when you return.</p>' +
      '<p>Break time is subtracted from paid hours automatically. Forgetting to end a break understates your hours.</p>'),
    A('fixhours', 'Fix a wrong time entry', 'wrong entry fix edit hours mistake forgot clock',
      '<p>Open Timesheets and find the entry, then press Edit.</p>' +
      '<p>Correct the times or add a missed one with Add entry. An edit resets approval to pending.</p>' +
      '<p>You can edit your own entries. Approved entries stay visible to managers, so corrections leave a trail in the Activity Log.</p>'),
    A('approve', 'Approve timesheets', 'approve timesheet hours sign off manager',
      '<p>Go to Timesheets. Filter to one person or leave it on all employees.</p>' +
      '<p>Press Approve on a row, or Approve all for the week. Approved hours feed payroll. Undo reverses a mistake.</p>' +
      '<p>Only people with the approve timesheets permission can do this.</p>'),
    A('payroll', 'Payroll estimates', 'payroll pay gross wage money calculate',
      '<p>Payroll shows regular, overtime and double time hours per person for the selected week, at their pay rate.</p>' +
      '<p>It is an estimate for checking, not a payslip. Export CSV to hand to whoever runs payroll.</p>' +
      '<p>Rules come from Settings: daily overtime threshold, double time threshold, and a 40 hour weekly cap.</p>'),
    A('ot', 'Change overtime rules', 'overtime double time threshold rules multiplier',
      '<p>Settings holds three numbers: the weekly overtime warning, the daily overtime threshold (default 8 hours) and the double time threshold (default 12 hours).</p>' +
      '<p>Hours over the daily threshold pay at 1.5x, hours over the double time threshold at 2x, and anything past 40 in a week becomes overtime.</p>' +
      '<p>Set these to match your local law, not to a guess.</p>'),
    A('reports', 'Reports', 'report summary export range department',
      '<p>Reports totals hours and gross pay per person and per department across a date range you choose.</p>' +
      '<p>It also counts unfilled shifts, which is the quickest way to spot a week that is not covered.</p>'),
    A('timeoff', 'Time off requests', 'time off vacation sick holiday request approve deny',
      '<p>Anyone can press Request time off, choose a type and dates, and submit. Managers get notified.</p>' +
      '<p>Approving or denying is done from the Time Off page. The requester is told either way.</p>' +
      '<p>Approved time off appears on the dashboard but does not block you adding a shift; watch for the clash yourself.</p>'),
    A('swap', 'Shift swaps', 'swap trade give away cover someone else',
      '<p>Open My Schedule and press Swap on a shift, pick a colleague, and send.</p>' +
      '<p>They accept or decline. If they accept, a manager approves and the shift transfers.</p>' +
      '<p>Until a manager approves, the shift still belongs to the original person.</p>'),
    A('announce', 'Announcements', 'announcement notice broadcast message everyone news',
      '<p>Announcements go to the whole team at once.</p>' +
      '<p>People with the send announcements permission write one on the Announcements page and press Post to everyone.</p>' +
      '<p>They also appear on every dashboard, so keep them short and worth reading.</p>'),
    A('msg', 'Messages', 'message chat direct talk colleague inbox',
      '<p>Messages is one-to-one. Pick a name on the left and type.</p>' +
      '<p>Unread counts show as red badges. Messages stay on this device like everything else.</p>'),
    A('notif', 'Notifications', 'notification bell alert unread badge',
      '<p>The bell collects everything that concerns you: published schedules, approvals, swaps, requests.</p>' +
      '<p>The red number is your unread count. Press Mark read on one, or Mark all read.</p>'),
    A('structure', 'Departments, positions and locations', 'department position location structure organise',
      '<p>These three lists organise everything else. They power schedule filters and report grouping.</p>' +
      '<p>Add them under Departments & Roles. Every business starts with one of each so you are never blocked.</p>' +
      '<p>Deleting one does not delete the people in it, it just leaves them unassigned.</p>'),
    A('settings', 'Settings', 'settings business name week start rules config',
      '<p>Settings holds the business name, contact email shown only to you, logo, week start day, pay rules, clock format and auto-lock.</p>' +
      '<p>Change the week start to match how you actually run your rota; Monday is the default.</p>' +
      '<p>Press Save settings or nothing changes.</p>'),
    A('backup', 'Back up your data', 'backup export save json copy protect',
      '<p>Everything lives in this browser. Clearing site data, a new phone, or a wiped laptop loses all of it.</p>' +
      '<p>Settings then Download backup writes one JSON file. Do it weekly and keep it off the device, in cloud storage or on a computer.</p>' +
      '<p>This is the single most important habit in the app.</p>'),
    A('restore', 'Restore a backup', 'restore import json recover load file',
      '<p>Settings then Restore backup, choose the JSON file, confirm.</p>' +
      '<p>It replaces that business entirely: employees, shifts, hours, everything. Existing data for that business is discarded, so restore before adding new records, not after.</p>'),
    A('erase', 'Erase all business data', 'erase delete reset wipe clear start over',
      '<p>Settings, bottom card, Erase all business data.</p>' +
      '<p>It removes employees, shifts, hours, requests, messages and the activity log. Your own login survives.</p>' +
      '<p>There is no undo. Download a backup first.</p>'),
    A('clockformat', 'Switch between 1:32 PM and 13:32', 'clock format 12 hour 24 hour am pm time display',
      '<p>Settings, Clock format. Pick 1:32 PM or 13:32.</p>' +
      '<p>It changes display only. Times are stored the same either way, so switching never corrupts anything.</p>'),
    A('theme', 'Dark mode', 'dark light theme night appearance contrast',
      '<p>Press the moon or sun icon in the top bar, or use the button under My Account.</p>' +
      '<p>It follows your device setting until you choose one, then remembers your choice on this device.</p>'),
    A('install', 'Install it on your phone', 'install home screen app phone android iphone offline',
      '<p><b>Android, Chrome:</b> menu, then Install app or Add to Home screen.</p>' +
      '<p><b>iPhone, Safari:</b> Share, then Add to Home Screen.</p>' +
      '<p>Once installed it opens full screen and works with no signal. The data stays on the phone, so install on the device the work happens on.</p>'),
    A('offline', 'Does it work offline?', 'offline no signal airplane internet connection',
      '<p>Yes. Once the page has loaded once, it opens and runs with no connection.</p>' +
      '<p>Nothing syncs anywhere, because there is no server. What is on this device is the whole truth.</p>'),
    A('devices', 'Why is my schedule empty on another device?', 'sync devices phone laptop separate empty missing different',
      '<p>Data is stored per browser, per device. Your phone and your laptop hold separate copies.</p>' +
      '<p>So a staff member opening the link sees an empty business until you add them on their device, or until multi-device sync ships.</p>' +
      '<p>Workaround: set the business up on the device that will run it, then export a backup and restore it on any other device you need.</p>'),
    A('security', 'Security and privacy', 'security privacy safe hash password encrypted who can see',
      '<p>Passwords are hashed with PBKDF2 and never stored as text. Sessions expire after 72 hours and auto-lock when idle.</p>' +
      '<p>No analytics, no trackers, no third-party scripts, no accounts on anyone else\'s server.</p>' +
      '<p>The limits: browser storage is not encrypted on disk, and anyone with the device unlocked and developer tools open can read it. Use the auto-lock and a device passcode.</p>'),
    A('blank', 'Blank screen or stuck loading', 'blank white stuck loading broken nothing shows',
      '<p>Usually a stale cached file.</p>' +
      '<p>Desktop: hold Ctrl and press F5, or Ctrl+Shift+R. On a phone, close the tab and reopen it.</p>' +
      '<p>Still blank? Clear site data for this address and reload. Your data goes with it, so restore a backup if you have one.</p>'),
    A('full', 'Storage full warning', 'storage full quota space limit',
      '<p>The browser caps how much this site may store.</p>' +
      '<p>Download a backup, then delete old time entries, old announcements and the Activity Log, and lower the auto-lock so sessions clear.</p>' +
      '<p>Large uploaded logos and photos eat space fastest. Use a small image or a URL instead of an upload.</p>'),
    A('demo', 'The demo business', 'demo test sample try example',
      '<p>On the login screen press Load demo business, then log in as owner@demo.test with password demo1234.</p>' +
      '<p>It is a full sample diner with staff and shifts, useful for trying things before touching real data.</p>' +
      '<p>Loading the demo replaces whatever is currently in this browser, so back up first.</p>'),
    A('limits', 'What this app cannot do yet', 'cannot limits missing not available feature',
      '<p>Honest list.</p><ul>' +
      '<li>No multi-device sync; each device is separate.</li>' +
      '<li>No email or SMS; notifications only appear inside the app.</li>' +
      '<li>No real payments; the Billing page is a placeholder.</li>' +
      '<li>No time zone conversion; everything uses the device clock.</li>' +
      '<li>No automatic tax, tips or deductions in payroll.</li></ul>' +
      '<p>Work within those and it is solid.</p>')
  ];

  const SUGGEST = ['Getting started', 'Add an employee', 'Build a schedule', 'Publish a week',
    'Clock in and out', 'Back up your data', 'Why is my schedule empty on another device?', 'What this app cannot do yet'];

  let panel, msgs, input, fab, opened = false;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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
      bubble('<p>Any time. Press the ? button whenever you need it.</p>');
      return;
    }

    const hits = search(text);
    if (!hits.length) {
      bubble('<p>I do not have that one. Try different words, or pick a topic.</p>');
      chips(SUGGEST.slice(0, 4));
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
      bubble('<p class="muted" style="font-size:.8rem;margin:.2rem 0 0">Related:</p>').append(wrap);
    }
  }

  function greet() {
    bubble('<p>Hi. I am the built-in guide and I know every screen in this app.</p>' +
      '<p>Ask me anything, or start with one of these.</p>');
    chips(SUGGEST);
  }

  function build() {
    fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'help-fab';
    fab.id = 'help-fab';
    fab.textContent = '?';
    fab.setAttribute('aria-label', 'Open help chat');
    fab.setAttribute('aria-expanded', 'false');
    fab.addEventListener('click', toggle);

    panel = document.createElement('section');
    panel.className = 'help-panel';
    panel.id = 'help-panel';
    panel.setAttribute('aria-label', 'Help chat');
    panel.hidden = true;
    panel.innerHTML =
      '<div class="help-head"><strong>How can I help?</strong>' +
      '<button type="button" class="icon-btn" id="help-close" aria-label="Close help">✕</button></div>' +
      '<div class="help-msgs" id="help-msgs" aria-live="polite"></div>' +
      '<div class="help-foot">Answers come from a built-in guide. No connection needed.</div>' +
      '<form class="help-form" id="help-form"><input id="help-input" placeholder="Ask how to do something" aria-label="Your question" autocomplete="off">' +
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
