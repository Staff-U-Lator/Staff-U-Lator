'use strict';
/* Staff-U-Lator — pricing, billing and legal layer. */
(function () {
  const MONTHLY = 'https://buy.stripe.com/6oU28k6qRb97dsaewr48000';
  const YEARLY  = 'https://buy.stripe.com/00w28k5mNelj87Qbkf48001';
  const PORTAL  = 'https://billing.stripe.com/p/login/6oU28k6qRb97dsaewr48000';
  const BILL = 'su_billing', PENDING = 'su_checkout_pending';

  const bill = () => { try { return JSON.parse(localStorage.getItem(BILL)) || { plan: 'free' }; } catch (e) { return { plan: 'free' }; } };
  const setBill = o => localStorage.setItem(BILL, JSON.stringify(o));
  const route = () => (location.hash.replace(/^#\/?/, '') || '').split('/')[0];

  function checkReturn() {
    let p; try { p = JSON.parse(localStorage.getItem(PENDING)); } catch (e) { return; }
    if (!p) return;
    if (Date.now() - p.at > 7200000) { localStorage.removeItem(PENDING); return; }
    setBill({ plan: p.plan, status: 'pending', at: Date.now() });
    localStorage.removeItem(PENDING);
  }

  const planLabel = b =>
    b.status === 'pending' ? '<span class="plan-badge pending">Activating</span>' :
    b.plan === 'monthly' ? '<span class="plan-badge">Pro — monthly</span>' :
    b.plan === 'yearly' ? '<span class="plan-badge">Pro — yearly</span>' :
    '<span class="plan-badge free">Free plan</span>';

  function buy(plan) {
    localStorage.setItem(PENDING, JSON.stringify({ plan, at: Date.now() }));
  }

  function shell(title, html) {
    const content = document.getElementById('content');
    if (content) { content.innerHTML = '<h2>' + title + '</h2>' + html; return; }
    const app = document.getElementById('app');
    app.innerHTML = '<div class="standalone"><a class="back" href="#/">← Back</a><h1>' + title + '</h1>' + html + '</div>';
  }

  const pricingHTML = () => `
    <p class="muted">Simple pricing. No per-employee fees, no contracts, cancel whenever you like.</p>
    <div class="pricing">
      <div class="price-card">
        <h3>Free</h3>
        <div class="price-amt">$0<span> forever</span></div>
        <ul><li>Up to 3 team members</li><li>One week of schedule</li><li>Time clock and timesheets</li><li>Help assistant</li></ul>
        <a class="btn" href="#/">Start free</a>
      </div>
      <div class="price-card feat">
        <span class="tag">Most popular</span>
        <h3>Pro — monthly</h3>
        <div class="price-amt">$19.99<span> /month</span></div>
        <ul><li>Unlimited team members</li><li>Unlimited scheduling</li><li>Shift swaps and open shifts</li><li>Availability and time off</li><li>Payroll estimates and reports</li></ul>
        <a class="btn btn-primary" href="${MONTHLY}" target="_blank" rel="noopener" data-buy="monthly">Choose monthly</a>
      </div>
      <div class="price-card">
        <h3>Pro — yearly</h3>
        <div class="price-amt">$199.99<span> /year</span></div>
        <ul><li>Everything in monthly</li><li>Two months free</li><li>One payment, no monthly charge</li><li>Same cancellation rights</li></ul>
        <a class="btn" href="${YEARLY}" target="_blank" rel="noopener" data-buy="yearly">Choose yearly</a>
      </div>
    </div>
    <p class="muted" style="font-size:.85rem">Payment is handled by Stripe. Card details never touch Staff-U-Lator. Cancel any time from the Billing page — access continues to the end of the period you paid for. 14-day refund, no questions asked.</p>`;

  function drawPricing() {
    shell('Pricing', pricingHTML());
    document.querySelectorAll('[data-buy]').forEach(a => a.onclick = () => buy(a.dataset.buy));
  }

  function drawBilling() {
    const b = bill();
    shell('Billing', `
      <div class="card" style="margin-bottom:1rem">
        <div class="spread"><div><h3 style="margin:0">Your plan</h3><p class="muted" style="margin:.3rem 0 0">${planLabel(b)}</p></div>
        ${b.plan === 'free' ? '' : `<a class="btn" href="${PORTAL}" target="_blank" rel="noopener">Manage subscription</a>`}</div>
        ${b.status === 'pending' ? '<p class="banner warn" style="margin:1rem 0 0">Payment received. Your plan switches on as soon as Stripe confirms it — usually under a minute.</p>' : ''}
      </div>
      ${b.plan === 'free' ? `
        <h3>Upgrade</h3>
        <div class="pricing">
          <div class="price-card feat"><h3>Monthly</h3><div class="price-amt">$19.99<span> /month</span></div><p class="muted" style="font-size:.85rem">Cancel any time.</p><a class="btn btn-primary" href="${MONTHLY}" target="_blank" rel="noopener" data-buy="monthly">Choose monthly</a></div>
          <div class="price-card"><h3>Yearly</h3><div class="price-amt">$199.99<span> /year</span></div><p class="muted" style="font-size:.85rem">Two months free.</p><a class="btn" href="${YEARLY}" target="_blank" rel="noopener" data-buy="yearly">Choose yearly</a></div>
        </div>` : `
        <h3>Manage</h3>
        <div class="card">
          <p>Update your card, download receipts, or cancel from the Stripe portal. Changes are instant.</p>
          <div class="row"><a class="btn btn-primary" href="${PORTAL}" target="_blank" rel="noopener">Open billing portal</a><a class="btn" href="#/pricing">Compare plans</a></div>
        </div>`}
      <h3>Good to know</h3>
      <div class="card"><ul>
        <li>Cancel any time; access runs to the end of the paid period.</li>
        <li>Failed payments are retried automatically and you are emailed.</li>
        <li>14-day refund on request, no questions asked.</li>
        <li>Prices in US dollars.</li>
      </ul></div>`);
    document.querySelectorAll('[data-buy]').forEach(a => a.onclick = () => buy(a.dataset.buy));
  }

  const TERMS = `<div class="card legal">
    <p class="muted">Last updated 30 December 2026.</p>
    <h2>1. The service</h2><p>Staff-U-Lator is employee scheduling and workforce management software for small businesses. It is provided as-is for business use.</p>
    <h2>2. Accounts</h2><p>You are responsible for the accuracy of the information in your account and for keeping your password safe. You must be authorised to act for the business you register.</p>
    <h2>3. Plans and payment</h2><p>The free plan is limited to three team members and one week of schedule. Paid plans are $19.99 per month or $199.99 per year, billed in advance through Stripe. Subscriptions renew automatically until cancelled.</p>
    <h2>4. Cancellation</h2><p>You may cancel at any time from the Billing page. Access continues until the end of the period already paid for. No further charges are made after cancellation.</p>
    <h2>5. Refunds</h2><p>See the <a href="#/refund">refund policy</a>.</p>
    <h2>6. Acceptable use</h2><p>Do not resell access, attempt to break the service, or upload unlawful content.</p>
    <h2>7. Your data</h2><p>You own your business data. See the <a href="#/privacy">privacy policy</a>. Keep your own backups.</p>
    <h2>8. Availability</h2><p>We aim for continuous availability but do not guarantee uninterrupted service. Planned maintenance may interrupt access.</p>
    <h2>9. Liability</h2><p>To the extent permitted by law, liability is limited to the amount you paid in the previous twelve months. Staff-U-Lator is not payroll software and figures are estimates to be checked before use.</p>
    <h2>10. Changes</h2><p>These terms may change. Material changes are shown in the app before they take effect.</p>
  </div>`;

  const PRIVACY = `<div class="card legal">
    <p class="muted">Last updated 30 December 2026.</p>
    <h2>What we collect</h2><p>Business name, your name and email, employee names, emails, pay rates, schedules, time records, availability, time off and messages.</p>
    <h2>Why</h2><p>Solely to run the features you use: scheduling, time tracking, timesheets and payroll estimates.</p>
    <h2>Who else sees it</h2><p>Supabase hosts the database and logins. Stripe processes payments and holds card details — we never see them. No advertising trackers, no analytics, no data sold.</p>
    <h2>Staff data</h2><p>As the business owner you are the data controller for your employees. Employees see only their own schedule, hours and requests.</p>
    <h2>Retention</h2><p>Data is kept while your account is active. Export it at any time from Settings. After cancellation, data is held 30 days, then deleted.</p>
    <h2>Your rights</h2><p>Access, correction, export and deletion. Email the address below.</p>
    <h2>Security</h2><p>Encrypted in transit. Row-level security means one business cannot read another's records. Passwords are hashed.</p>
    <h2>Cookies</h2><p>Only what is needed to keep you signed in and remember your theme. No third-party cookies.</p>
  </div>`;

  const REFUND = `<div class="card legal">
    <h2>14 days, no questions asked</h2><p>If Staff-U-Lator is not right for you, ask for a refund within 14 days of your first payment and you get all of it back. No reason needed.</p>
    <h2>After 14 days</h2><p>Cancel any time. You keep access until the end of the period you paid for, and are not charged again. Part months are not refunded after the first 14 days.</p>
    <h2>Yearly plans</h2><p>Same 14-day window. After that the yearly term runs to its end, with no pro-rata refund.</p>
    <h2>Failed payments</h2><p>We retry automatically and email you. Access pauses if payment is not resolved.</p>
    <h2>How to ask</h2><p>Use the help button and include the email on the account. Refunds return to the original card within 5–10 business days.</p>
  </div>`;

  function draw() {
    const r = route();
    if (r === 'pricing') drawPricing();
    else if (r === 'billing') drawBilling();
    else if (r === 'terms') shell('Terms of service', TERMS);
    else if (r === 'privacy') shell('Privacy policy', PRIVACY);
    else if (r === 'refund') shell('Refund policy', REFUND);
  }

  function injectNav() {
    const sb = document.getElementById('sb');
    if (!sb || sb.querySelector('[data-xnav]')) return;
    const g = document.createElement('div');
    g.setAttribute('data-xnav', '1');
    g.innerHTML = '<div class="navgroup">Plan</div>' +
      '<a class="navlink" href="#/billing"><span class="ic">◈</span>Billing</a>' +
      '<a class="navlink" href="#/pricing"><span class="ic">◉</span>Pricing</a>';
    sb.append(g);
  }

  function enhanceAuth() {
    const card = document.querySelector('.auth .card');
    if (!card || card.querySelector('.hero-sub')) return;
    const h = document.createElement('div');
    h.className = 'hero-sub';
    h.innerHTML = '<p class="tagline">Scheduling, time clock and timesheets for small teams. Works on any phone.</p>' +
      '<div class="hero-actions"><a class="btn btn-primary" href="#/pricing">See pricing</a><a class="btn" href="#/billing">Billing</a></div>';
    const anchor = card.querySelector('h1');
    if (anchor) anchor.insertAdjacentElement('afterend', h);
  }

  function injectLegal() {
    const foot = document.querySelector('.foot-inner');
    if (!foot || foot.querySelector('.legal-links')) return;
    const d = document.createElement('div');
    d.className = 'legal-links';
    d.innerHTML = '<a href="#/pricing">Pricing</a><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a><a href="#/refund">Refunds</a>';
    foot.append(d);
  }

  new MutationObserver(() => { injectNav(); enhanceAuth(); injectLegal(); })
    .observe(document.body, { childList: true, subtree: true });

  window.addEventListener('hashchange', draw);
  checkReturn();
  setTimeout(draw, 60);
})();
