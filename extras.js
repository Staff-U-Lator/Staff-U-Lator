'use strict';
/* Staff-U-Lator — landing, pricing, billing and legal layer. */
(function () {
  const MONTHLY = 'https://buy.stripe.com/6oU28k6qRb97dsaewr48000';
  const YEARLY  = 'https://buy.stripe.com/00w28k5mNelj87Qbkf48001';
  const PORTAL  = 'https://billing.stripe.com/p/login/6oU28k6qRb97dsaewr48000';
  const BILL = 'su_billing', PENDING = 'su_checkout_pending';

  const bill = () => { try { return JSON.parse(localStorage.getItem(BILL)) || { plan: 'free' }; } catch (e) { return { plan: 'free' }; } };
  const setBill = o => localStorage.setItem(BILL, JSON.stringify(o));
  const route = () => (location.hash.replace(/^#\/?/, '') || '').split('/')[0];

  /* ---------- injected styles ---------- */
  const CSS = `
.auth{display:block;padding:0;
  background:
    radial-gradient(1100px 620px at 8% -12%, #0f8b7e 0%, transparent 58%),
    radial-gradient(800px 460px at 102% -4%, #0e6b62 0%, transparent 52%),
    linear-gradient(180deg,#04211f 0%,#052926 48%,#031a19 100%);
  color:#eafffb}
.landing{display:grid;grid-template-columns:1.02fr .98fr;gap:2.75rem;align-items:center;
  max-width:1180px;margin:0 auto;padding:3.25rem 1.5rem 4rem;min-height:100vh}
.hero{color:#eafffb}
.hero .eyebrow{display:inline-block;font-size:.72rem;font-weight:850;letter-spacing:.13em;
  text-transform:uppercase;color:#8ff0e2;border:1px solid rgba(143,240,226,.35);
  padding:.35rem .7rem;border-radius:999px;margin-bottom:1.35rem}
.hero-logo{width:min(258px,58vw);aspect-ratio:1;border-radius:46px;overflow:hidden;
  background:#0a1413;display:block;margin-bottom:1.5rem;
  box-shadow:0 34px 80px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.09), 0 0 0 9px rgba(94,234,212,.07)}
.hero-logo img{width:100%;height:100%;object-fit:cover;transform:scale(1.42);display:block}
.hero h1{font-size:clamp(2rem,4.1vw,3.15rem);line-height:1.04;letter-spacing:-.048em;
  color:#fff;margin:.2rem 0 .85rem;font-weight:850}
.hero h1 em{font-style:normal;color:#5eead4}
.hero .sub{font-size:1.04rem;line-height:1.6;color:#b4d8d3;max-width:47ch;margin-bottom:1.5rem}
.hero ul{list-style:none;padding:0;margin:0 0 1.7rem;display:grid;gap:.6rem}
.hero ul li{display:flex;gap:.62rem;align-items:flex-start;color:#d9f2ee;font-size:.95rem;line-height:1.45}
.hero ul li::before{content:"✓";color:#04211f;background:#5eead4;width:1.2rem;height:1.2rem;
  border-radius:50%;display:grid;place-items:center;font-size:.74rem;font-weight:900;flex:none;margin-top:.1rem}
.hero-cta{display:flex;gap:.65rem;flex-wrap:wrap;margin-bottom:1rem}
.hero-cta .btn-primary{background:linear-gradient(180deg,#2dd4bf,#0f9c8d);border-color:#0b7f74;
  color:#04211f;font-weight:850;box-shadow:0 12px 30px rgba(45,212,191,.34)}
.hero-cta .btn-primary:hover{color:#04211f;filter:brightness(1.06)}
.hero-cta .btn{background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.22);color:#eafffb}
.hero-cta .btn:hover{border-color:#5eead4;color:#5eead4}
.hero .fineprint{font-size:.83rem;color:#87aeaa}
.hero .price-tag{font-weight:800;color:#fff}
.landing-side .card{width:100%;padding:1.9rem 1.6rem;border-radius:22px;
  box-shadow:0 40px 90px rgba(0,0,0,.5);border:0;text-align:left}
.landing-side .card .bigmark{display:none}
.landing-side .card h1{font-size:1.55rem;letter-spacing:-.035em;text-align:center;margin-bottom:.3rem}
.landing-side .card>.muted:first-of-type{text-align:center;margin-bottom:1.2rem}
.landing-side .card .hero-sub{display:none}
.landing-side .card label{font-size:.82rem}
.landing-side .card .btn{width:100%}
.site-foot{background:#031a19;color:#b4d8d3;border-top:1px solid rgba(255,255,255,.09)}
.foot-inner h2,.foot-inner h3,.foot-inner h4{color:#fff}
.foot-inner a{color:#5eead4}
.foot-inner ul{list-style:none;padding:0;display:grid;gap:.5rem;grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}
.foot-inner ul li{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);
  border-radius:11px;padding:.6rem .8rem;margin:0;font-size:.88rem}
.foot-meta{color:#7fa6a2}
.legal-links{border-top-color:rgba(255,255,255,.12)}
@media (max-width:900px){
  .landing{grid-template-columns:1fr;padding:2rem 1rem 3rem;gap:1.6rem;min-height:0}
  .hero-logo{width:148px;border-radius:34px}
  .hero h1{font-size:1.9rem}
  .landing-side .card{padding:1.5rem 1.2rem}
}`;

  const styleEl = document.createElement('style');
  styleEl.textContent = CSS;
  document.head.append(styleEl);

  /* ---------- landing ---------- */
  function buildLanding() {
    const auth = document.querySelector('.auth');
    if (!auth || auth.querySelector('.landing')) return;
    const card = auth.querySelector('.card');
    if (!card) return;

    const isLogin = !!card.querySelector('#l1');
    const h1 = card.querySelector('h1');
    const note = card.querySelector('.muted');

    if (!isLogin) {
      if (h1) h1.textContent = 'Create your business';
      if (note) note.textContent = 'Two minutes to set up. No card needed.';
    }
    card.querySelectorAll('.muted').forEach(m => {
      if (m.textContent.indexOf('demo is a sample diner') > -1) {
        m.textContent = 'Just looking? Load the demo diner and have a poke around.';
      }
    });

    const wrap = document.createElement('div');
    wrap.className = 'landing';

    const hero = document.createElement('div');
    hero.className = 'hero';
    hero.innerHTML =
      '<span class="eyebrow">Cafés · Salons · Shops · Clinics</span>' +
      '<span class="hero-logo"><img src="icon-1024.png" alt="Staff-U-Lator"></span>' +
      '<h1>The rota that stops <em>eating your Sunday.</em></h1>' +
      '<p class="sub">Build a week of shifts in minutes, publish it to every phone at once, and let the clock count the hours. No spreadsheets, no group-chat chaos, no payroll surprises.</p>' +
      '<ul>' +
        '<li>Publish to the whole team in one press</li>' +
        '<li>Overtime flagged before it costs you</li>' +
        '<li>Time clock with automatic break tracking</li>' +
        '<li>Swaps, cover and time off with a real approval trail</li>' +
      '</ul>' +
      '<div class="hero-cta">' +
        '<a class="btn btn-primary btn-lg" href="#start" id="x-start">Start free</a>' +
        '<a class="btn btn-lg" href="#/pricing">See pricing</a>' +
      '</div>' +
      '<p class="fineprint"><span class="price-tag">$19.99/month</span> after your first three staff. Cancel anytime · 14-day refund.</p>';

    const side = document.createElement('div');
    side.className = 'landing-side';
    side.append(card);

    wrap.append(hero, side);
    auth.textContent = '';
    auth.append(wrap);

    const start = document.getElementById('x-start');
    if (start) start.onclick = e => {
      e.preventDefault();
      const f = document.getElementById('w1') || document.getElementById('l1');
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (f) setTimeout(() => f.focus(), 350);
    };
  }

  /* ---------- billing ---------- */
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

  const buy = plan => localStorage.setItem(PENDING, JSON.stringify({ plan, at: Date.now() }));

  function shell(title, html) {
    const content = document.getElementById('content');
    if (content) { content.innerHTML = '<h2>' + title + '</h2>' + html; return; }
    document.getElementById('app').innerHTML =
      '<div class="standalone"><a class="back" href="#/">← Back</a><h1>' + title + '</h1>' + html + '</div>';
  }

  const pricingHTML = () => `
    <p class="muted">One flat price per business. No per-employee fees, no contracts, cancel whenever you like.</p>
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

  /* ---------- legal ---------- */
  const TERMS = `<div class="card legal">
    <p class="muted">Last updated 30 December 2026.</p>
    <h2>1. The service</h2><p>Staff-U-Lator is employee scheduling and workforce management software for small businesses.</p>
    <h2>2. Accounts</h2><p>You are responsible for the accuracy of your account information and for keeping your password safe. You must be authorised to act for the business you register.</p>
    <h2>3. Plans and payment</h2><p>The free plan covers three team members and one week of schedule. Paid plans are $19.99 per month or $199.99 per year, billed in advance through Stripe, and renew automatically until cancelled.</p>
    <h2>4. Cancellation</h2><p>Cancel any time from the Billing page. Access continues to the end of the paid period. No further charges are made after cancellation.</p>
    <h2>5. Refunds</h2><p>See the <a href="#/refund">refund policy</a>.</p>
    <h2>6. Acceptable use</h2><p>Do not resell access, attempt to break the service, or upload unlawful content.</p>
    <h2>7. Your data</h2><p>You own your business data. See the <a href="#/privacy">privacy policy</a>. Keep your own backups.</p>
    <h2>8. Availability</h2><p>We aim for continuous availability but do not guarantee uninterrupted service.</p>
    <h2>9. Liability</h2><p>To the extent permitted by law, liability is limited to the amount paid in the previous twelve months. Staff-U-Lator is not payroll software and figures are estimates to be checked.</p>
    <h2>10. Changes</h2><p>These terms may change. Material changes are shown in the app before they take effect.</p>
  </div>`;

  const PRIVACY = `<div class="card legal">
    <p class="muted">Last updated 30 December 2026.</p>
    <h2>What we collect</h2><p>Business name, your name and email, employee names, emails, pay rates, schedules, time records, availability, time off and messages.</p>
    <h2>Why</h2><p>Solely to run the features you use: scheduling, time tracking, timesheets and payroll estimates.</p>
    <h2>Who else sees it</h2><p>Supabase hosts the database and logins. Stripe processes payments and holds card details. No advertising trackers, no analytics, no data sold.</p>
    <h2>Staff data</h2><p>As the owner you are the data controller for your employees. Employees see only their own schedule, hours and requests.</p>
    <h2>Retention</h2><p>Kept while your account is active. Export any time from Settings. After cancellation, held 30 days, then deleted.</p>
    <h2>Your rights</h2><p>Access, correction, export and deletion.</p>
    <h2>Security</h2><p>Encrypted in transit. Row-level security means one business cannot read another's records. Passwords are hashed.</p>
    <h2>Cookies</h2><p>Only what is needed to keep you signed in and remember your theme.</p>
  </div>`;

  const REFUND = `<div class="card legal">
    <h2>14 days, no questions asked</h2><p>If Staff-U-Lator is not right for you, ask within 14 days of your first payment and you get all of it back.</p>
    <h2>After 14 days</h2><p>Cancel any time. You keep access to the end of the period you paid for and are not charged again.</p>
    <h2>Yearly plans</h2><p>Same 14-day window. After that the yearly term runs to its end.</p>
    <h2>Failed payments</h2><p>Retried automatically, with email. Access pauses if unresolved.</p>
    <h2>How to ask</h2><p>Use the help button and include the email on the account. Refunds return to the original card within 5–10 business days.</p>
  </div>`;

  /* ---------- routing ---------- */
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

  function injectLegal() {
    const foot = document.querySelector('.foot-inner');
    if (!foot || foot.querySelector('.legal-links')) return;
    const d = document.createElement('div');
    d.className = 'legal-links';
    d.innerHTML = '<a href="#/pricing">Pricing</a><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a><a href="#/refund">Refunds</a>';
    foot.append(d);
  }

  new MutationObserver(() => { buildLanding(); injectNav(); injectLegal(); })
    .observe(document.body, { childList: true, subtree: true });

  window.addEventListener('hashchange', draw);
  checkReturn();
  setTimeout(draw, 60);
})();
