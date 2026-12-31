'use strict';
/* Staff-U-Lator help chat. Offline, no service, no API key. */
(function () {
  const A = (id, title, keys, body) => ({ id, title, keys, body });

  const ARTICLES = [
    A('start','Getting started in ten minutes','start begin first setup new quick tour',
      '<p>Welcome. Fastest safe order:</p><ol><li>Settings: business name, week start, pay rules.</li><li>Employees: add your team.</li><li>Schedule: build the week, then press Publish.</li><li>Settings: download a backup.</li></ol><p>Nothing reaches staff until you publish.</p><p><a href="#/settings">Open Settings</a> · <a href="#/employees">Open Employees</a></p>'),
    A('account','Create your account','signup register account create business',
      '<p>On the login screen choose <strong>Create a business</strong>.</p><p>Enter business name, your name, email and a password of 8+ characters. Supabase may ask you to confirm your email first; log in after that and you will be asked to name the business.</p>'),
    A('login','Log in','login sign in password',
      '<p>Enter your email and password, then press Log in. Sessions auto-lock after 15 minutes idle by default, set in Settings.</p>'),
    A('forgot','Forgot your password','forgot reset recover locked out email link',
      '<p>Choose <strong>Forgot your password?</strong> on the login screen and enter your email. Supabase sends a reset link; open it and set a new password.</p><p>No email arrived? Check spam, then ask an owner to change your email in Employees.</p>'),
    A('demo','The demo business','demo test sample try example bluebird',
      '<p>Press <strong>Try the live demo</strong> on the login screen. No account needed. You land in Bluebird Cafe as the owner with staff, shifts, punches and announcements.</p><p>Everything works in memory; changes vanish on reload. Press <strong>Exit demo</strong> to leave.</p>'),
    A('addstaff','Add an employee','add employee staff hire new person invite',
      '<p>Employees → <strong>Add employee</strong>. Fill in name, email, pay rate, role and any manager permissions.</p><p>Saving sends an invite and returns a temporary password. Copy it and pass it on privately; the person changes it after logging in.</p><p>Free plan caps you at three team members.</p>'),
    A('roles','Roles and permissions','role manager owner permission access rights',
      '<p><strong>Employee</strong>: own schedule, hours and requests only. <strong>Manager</strong>: only the permissions you tick. <strong>Owner</strong>: everything.</p><p>Permissions cover employees, schedule, time off, timesheets, pay rates, settings and announcements. Grant the minimum.</p>'),
    A('schedule','Build a schedule','schedule build shift add week rota',
      '<p>Open Schedule. Staff are rows, days are columns. Press the + in a cell, set times and note, save.</p><p>Shifts save as drafts and stay invisible until you press <strong>Publish</strong>.</p>'),
    A('drag','Move a shift','drag move shift change day reassign',
      '<p>Drag a shift onto another cell: down to change the day, sideways to reassign. Click a shift to edit it exactly. Dragging is desktop-first; on a phone tap instead.</p>'),
    A('publish','Publish a week','publish release notify send schedule',
      '<p>Drafts are invisible to staff. <strong>Publish</strong> makes the week live.</p><p>Editing a published shift later does not re-notify, so tell the person directly.</p>'),
    A('copy','Copy to next week','copy next week duplicate reuse',
      '<p>Press <strong>Copy to next week</strong> on Schedule. It duplicates the current week forward as drafts, so adjust before publishing.</p>'),
    A('open','Open shifts and claiming','open shift claim unassigned cover pickup',
      '<p>Leave the employee blank when adding a shift and it becomes an open shift, shown dashed.</p><p>Staff claim it from their Dashboard. Check a claim did not push someone into overtime.</p>'),
    A('conflict','Red outline on a shift','conflict overlap double booked red border',
      '<p>A red outline means the same person has two overlapping shifts that day. It warns but does not block saving.</p>'),
    A('clock','Clock in and out','clock in out time punch start work',
      '<p>Time clock → <strong>Clock in</strong>. Press <strong>Clock out</strong> when done; the entry lands in Timesheets as pending.</p><p>One open punch at a time.</p>'),
    A('break','Take a break','break pause lunch unpaid',
      '<p>While clocked in, press <strong>Break</strong> to start and again to end. Break time is subtracted from paid hours, so forgetting to end one understates your hours.</p>'),
    A('approve','Approve timesheets','approve timesheet hours sign off manager',
      '<p>Timesheets → filter to a person or week, press <strong>Approve</strong> per row or <strong>Approve all</strong>. Approved hours feed payroll. Press again to undo.</p><p>Needs the approve timesheets permission.</p>'),
    A('payroll','Payroll estimates','payroll pay gross wage money calculate overtime',
      '<p>Pay rates and hours combine into a gross estimate at the pay rate, with overtime past the daily threshold at 1.5x and double time past the double threshold at 2x.</p><p>An estimate for checking, not a payslip.</p>'),
    A('ot','Change overtime rules','overtime double time threshold rules multiplier',
      '<p>Settings holds daily overtime after (default 8h) and double time after (default 12h). Set these to your local law, not a guess.</p>'),
    A('timeoff','Time off requests','time off vacation sick holiday request approve deny',
      '<p>Press <strong>Request time off</strong>, pick dates and type, send. Approvers see it under Waiting and approve or deny; you are shown the result.</p><p>Approved time off does not block adding a shift, so watch for clashes.</p>'),
    A('announce','Announcements','announcement notice broadcast message everyone news',
      '<p>Announcements reach the whole team and appear on every dashboard. Needs the send announcements permission.</p>'),
    A('notif','Notifications','notification bell alert unread badge',
      '<p>The bell collects anything concerning you. The red number is unread. Press Mark read, or Mark all read.</p>'),
    A('structure','Departments, positions and locations','department position location structure organise',
      '<p>These lists drive filters and report grouping. Deleting one leaves its people unassigned rather than deleting them.</p>'),
    A('settings','Settings','settings business name week start rules config logo',
      '<p>Settings holds business name, logo, week start, clock format, overtime thresholds and auto-lock. Press <strong>Save settings</strong> or nothing changes.</p>'),
    A('backup','Back up your data','backup export save json copy protect',
      '<p>Settings → <strong>Download backup</strong> writes a JSON file of your business, staff, shifts, punches and requests.</p><p>Data lives in Supabase, not your browser, so the cloud is the source of truth. Still keep periodic backups.</p>'),
    A('erase','Erase all business data','erase delete reset wipe clear start over',
      '<p>Settings → <strong>Erase all data</strong>. It removes shifts, punches, time off, announcements, availability and non-owner staff. Your login and business survive. No undo.</p>'),
    A('clockformat','Switch between 1:32 PM and 13:32','clock format 12 hour 24 hour am pm time display',
      '<p>Settings → Clock format. Display only; stored times are unaffected.</p>'),
    A('theme','Dark mode','dark light theme night appearance contrast',
      '<p>Press the sun or moon icon in the top bar, or the toggle under My account. It remembers your choice on this device.</p>'),
    A('install','Install it on your phone','install home screen app phone android iphone',
      '<p><strong>Android/Chrome</strong>: menu → Install app. <strong>iPhone/Safari</strong>: Share → Add to Home Screen.</p><p>Installed, it opens full screen.</p>'),
    A('offline','Does it work offline?','offline no signal airplane internet connection',
      '<p>The shell loads offline from cache, but the data comes from Supabase, so you need a connection to read or save records. The cached page opens; the lists may not fill.</p>'),
    A('devices','Does it sync between devices?','sync devices phone laptop separate empty missing different',
      '<p>Yes. Data is in Supabase, not on the device. Log in anywhere and the same business appears.</p>'),
    A('security','Security and privacy','security privacy safe hash password encrypted who can see',
      '<p>Passwords are hashed by Supabase, traffic is encrypted and row-level security separates businesses. See the <a href="#/privacy">privacy policy</a>.</p>'),
    A('blank','Blank screen or stuck loading','blank white stuck loading broken nothing shows',
      '<p>Usually a stale cached file. Desktop: Ctrl+Shift+R. Phone: close the tab and reopen.</p><p>Still blank? Clear site data and log in again. Data is in the cloud, so it survives.</p>'),
    A('pricing','Plans and prices','price cost plan free pro upgrade pay subscription',
      '<p>Free forever covers three team members and one week of schedule. Pro is $19.99/month or $199.99/year with unlimited staff and scheduling.</p><p><a href="#/pricing">See pricing</a></p>'),
    A('billing','Billing and cancelling','billing invoice receipt card cancel subscription portal stripe',
      '<p>Billing shows your plan. Paid accounts get a link to the Stripe portal for cards, receipts and cancellation. Cancelling runs access to the end of the paid period.</p><p><a href="#/billing">Open Billing</a></p>'),
    A('refund','Refunds','refund money back 14 days',
      '<p>14 days, no questions asked, from your first payment. Ask via the help button with the email on the account. See the <a href="#/refund">refund policy</a>.</p>'),
    A('limits','What this app cannot do yet','cannot limits missing not available feature',
      '<p>Honest list:</p><ul><li>No email or SMS alerts; notifications are in-app only.</li><li>No tax, tips or deductions in payroll.</li><li>No time zone conversion; everything uses the device clock.</li><li>No shift swap flow yet.</li></ul>')
  ];

  const SUGGEST = ['Getting started','Add an employee','Build a schedule','Publish a week','Clock in and out','Plans and prices','Does it sync between devices?','What this app cannot do yet'];

  let panel, msgs, input, fab, opened = false;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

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
      b.type = 'button'; b.className = 'help-chip'; b.textContent = t;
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

    if (/^(hi|hello|hey|help)\b/i.test(text) && text.length < 12) { greet(); return; }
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
    bubble('<p><strong>' + esc(top.title) + '</strong></p>' + top.body);
    if (hits.length > 1) {
      const wrap = document.createElement('div');
      wrap.className = 'help-chips';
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
    fab.textContent = '?';
    fab.setAttribute('aria-label', 'Open help chat');
    fab.setAttribute('aria-expanded', 'false');
    fab.addEventListener('click', toggle);

    panel = document.createElement('section');
    panel.className = 'help-panel'; panel.id = 'help-panel';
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
