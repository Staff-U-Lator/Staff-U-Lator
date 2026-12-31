'use strict';
(function () {
  const route = () => (location.hash.replace(/^#\/?/, '') || '').split('/')[0];
  let BIZ = null, ME = null;
  window.SL = { set: (b, m) => { BIZ = b; ME = m; } };

  const CSS = `
#nl-badge-frame,
iframe[id*="netlify"],
a[href*="netlify.com"][style*="fixed"],
div[id*="netlify-badge"]{
  display:none !important;
  visibility:hidden !important;
  opacity:0 !important;
  pointer-events:none !important;
  width:0 !important;
  height:0 !important;
}
#help-fab,.help-fab{bottom:1rem !important}
.help-panel{bottom:4.8rem !important}
.auth{
  display:block;
  padding:0;
  background:
    radial-gradient(1100px 620px at 8% -12%, #0f8b7e 0%, transparent 58%),
    radial-gradient(800px 460px at 102% -4%, #0e6b62 0%, transparent 52%),
    linear-gradient(180deg,#04211f 0%,#052926 48%,#031a19 100%);
  color:#eafffb;
}
.landing{
  display:grid;
  grid-template-columns:1.02fr .98fr;
  gap:2.75rem;
  align-items:center;
  max-width:1180px;
  margin:0 auto;
  padding:3.25rem 1.5rem 4rem;
  min-height:100vh;
}
.hero .eyebrow{
  display:inline-block;
  font-size:.72rem;
  font-weight:850;
  letter-spacing:.13em;
  text-transform:uppercase;
  color:#8ff0e2;
  border:1px solid rgba(143,240,226,.35);
  padding:.35rem .7rem;
  border-radius:999px;
  margin-bottom:1.35rem;
}
.hero-logo{
  width:min(258px,58vw);
  aspect-ratio:1;
  border-radius:46px;
  overflow:hidden;
  background:#0a1413;
  display:block;
  margin-bottom:1.5rem;
  box-shadow:0 34px 80px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.09),0 0 0 9px rgba(94,234,212,.07);
}
.hero-logo img{
  width:100%;
  height:100%;
  object-fit:cover;
  transform:scale(1.42);
  display:block;
}
.hero h1{
  font-size:clamp(2rem,4.1vw,3.15rem);
  line-height:1.04;
  letter-spacing:-.048em;
  color:#fff;
  margin:.2rem 0 .85rem;
  font-weight:850;
}
.hero h1 em{font-style:normal;color:#5eead4}
.hero .sub{
  font-size:1.04rem;
  line-height:1.6;
  color:#b4d8d3;
  max-width:47ch;
  margin-bottom:1.5rem;
}
.hero ul{
  list-style:none;
  padding:0;
  margin:0 0 1.7rem;
  display:grid;
  gap:.6rem;
}
.hero ul li{
  display:flex;
  gap:.62rem;
  align-items:flex-start;
  color:#d9f2ee;
  font-size:.95rem;
  line-height:1.45;
}
.hero ul li::before{
  content:"✓";
  color:#04211f;
  background:#5eead4;
  width:1.2rem;
  height:1.2rem;
  border-radius:50%;
  display:grid;
  place-items:center;
  font-size:.74rem;
  font-weight:900;
  flex:none;
  margin-top:.1rem;
}
.hero-cta{display:flex;gap:.65rem;flex-wrap:wrap;margin-bottom:1rem}
.hero-cta .btn-primary{
  background:linear-gradient(180deg,#2dd4bf,#0f9c8d);
  border-color:#0b7f74;
  color:#04211f;
  font-weight:850;
  box-shadow:0 12px 30px rgba(45,212,191,.34);
}
.hero-cta .btn{
  background:rgba(255,255,255,.07);
  border-color:rgba(255,255,255,.22);
  color:#eafffb;
}
.hero .fineprint{font-size:.83rem;color:#87aeaa}
.hero .price-tag{font-weight:800;color:#fff}
.landing-side .card{
  width:100%;
  padding:1.9rem 1.6rem;
  border-radius:22px;
  box-shadow:0 40px 90px rgba(0,0,0,.5);
  border:1px solid rgba(13,125,114,.18);
  text-align:left;
  color:var(--ink);
}
.landing-side .card .bigmark{display:none}
.landing-side .card h1{
  font-size:1.75rem;
  font-weight:900;
  letter-spacing:.03em;
  text-transform:uppercase;
  text-align:center;
  margin-bottom:.3rem;
  color:#064e47;
  opacity:1;
}
[data-theme="dark"] .landing-side .card h1{
  color:#5eead4;
}
.landing-side .card>.muted:first-of-type{
  text-align:center;
  margin-bottom:1.2rem;
  font-weight:600;
}
.landing-side .card label{font-size:.82rem;color:var(--ink)}
.landing-side .card .btn{width:100%}
.landing-side .card .muted{color:var(--muted)}
.landing-side .card .muted a{font-weight:700}
#demo{
  background:var(--brand);
  border-color:var(--brand);
  color:#fff;
  font-weight:750;
}
#demo:hover{filter:brightness(1.08);color:#fff}
.site-foot{
  background:#031a19;
  color:#b4d8d3;
  border-top:1px solid rgba(255,255,255,.09);
}
.foot-inner h2,.foot-inner h3,.foot-inner h4{color:#fff}
.foot-inner a{color:#5eead4}
.foot-inner ul{
  list-style:none;
  padding:0;
  display:grid;
  gap:.5rem;
  grid-template-columns:repeat(auto-fit,minmax(230px,1fr));
}
.foot-inner ul li{
  background:rgba(255,255,255,.05);
  border:1px solid rgba(255,255,255,.09);
  border-radius:11px;
  padding:.6rem .8rem;
  margin:0;
  font-size:.88rem;
}
.foot-meta{color:#7fa6a2}
.legal-links{border-top-color:rgba(255,255,255,.12)}
.plan-badge{
  display:inline-flex;
  font-weight:800;
  font-size:.8rem;
  padding:.3rem .6rem;
  border-radius:999px;
  background:var(--brand-soft);
  color:var(--brand-ink);
}
.plan-badge.free{
  background:var(--bg);
  color:var(--muted);
  border:1px solid var(--line);
}
.plan-badge.pending{
  background:var(--accent-soft);
  color:var(--warn);
}
@media (max-width:900px){
  .landing{grid-template-columns:1fr;padding:2rem 1rem 3rem;gap:1.6rem;min-height:0}
  .hero-logo{width:148px;border-radius:34px}
  .hero h1{font-size:1.9rem}
  .landing-side .card{padding:1.5rem 1.2rem}
}
`;

  const s = document.createElement('style');
  s.textContent = CSS;
  document.head.append(s);

  const killBadge = () => {
    const f = document.getElementById('nl-badge-frame');
    if (f) f.remove();
    document.querySelectorAll('iframe[id*="netlify"], a[href*="netlify.com"]').forEach(el => {
      const style = el.getAttribute('style') || '';
      if (el.id === 'nl-badge-frame' || style.includes('fixed') || el.closest('[id*="netlify"]')) {
        el.remove();
      }
    });
  };

  function buildLanding() {
    const auth = document.querySelector('.auth');
    if (!auth || auth.querySelector('.landing')) return;
    const card = auth.querySelector('.card');
    if (!card || !card.querySelector('input')) return;
    const isLogin = !!card.querySelector('#l1');
    if (!isLogin) {
      const h1 = card.querySelector('h1');
      if (h1) h1.textContent = 'Create your business';
      const n = card.querySelector('.muted');
      if (n) n.textContent = 'Two minutes to set up. No card needed.';
    }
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
      '<li>Open shifts and time off with a real approval trail</li>' +
      '</ul>' +
      '<div class="hero-cta"><a class="btn btn-primary btn-lg" href="#start" id="x-start">Start free</a><a class="btn btn-lg" href="#/pricing" id="x-price">See pricing</a></div>' +
      '<p class="fineprint"><span class="price-tag">$19.99 USD/month</span> after your first three staff. Try the live demo free · Cancel anytime.</p>';
    const side = document.createElement('div');
    side.className = 'landing-side';
    side.append(card);
    wrap.append(hero, side);
    auth.textContent = '';
    auth.append(wrap);
    const st = document.getElementById('x-start');
    if (st) {
      st.onclick = e => {
        e.preventDefault();
        const f = document.getElementById('w1') || document.getElementById('l1');
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (f) setTimeout(() => f.focus(), 350);
      };
    }
    const pr = document.getElementById('x-price');
    if (pr) {
      pr.onclick = e => {
        e.preventDefault();
        history.replaceState(null, '', '#/pricing');
        drawPricing();
      };
    }
  }

  function stripLimitsChip() {
    document.querySelectorAll('.help-chip').forEach(c => {
      if (c.textContent.toLowerCase().indexOf('cannot do') > -1) c.remove();
    });
  }

  function goBack() {
    if (ME) {
      history.replaceState(null, '', '#/dashboard');
      if (typeof render === 'function') render();
    } else {
      history.replaceState(null, '', '#/');
      if (typeof renderAuth === 'function') {
        renderAuth('login');
        setTimeout(syncUI, 20);
      }
    }
  }

  function shell(title, html) {
    const c = document.getElementById('content');
    if (c) {
      c.innerHTML = '<h2>' + title + '</h2>' + html;
      return;
    }
    const app = document.getElementById('app');
    app.innerHTML =
      '<div class="standalone"><a class="back" href="#/" id="x-back">← Back</a><h1>' + title + '</h1>' + html + '</div>';
    const bk = document.getElementById('x-back');
    if (bk) bk.onclick = e => { e.preventDefault(); goBack(); };
    app.querySelectorAll('[data-go-home]').forEach(el => {
      el.onclick = e => { e.preventDefault(); goBack(); };
    });
  }

  const link = base => base + (BIZ ? '?client_reference_id=' + BIZ.id + (ME ? '&prefilled_email=' + encodeURIComponent(ME.email) : '') : '');

  const planLabel = b =>
    b.sub_status === 'active' && b.plan === 'pro-yearly' ? '<span class="plan-badge">Pro — yearly</span>' :
    b.sub_status === 'active' && b.plan === 'pro-monthly' ? '<span class="plan-badge">Pro — monthly</span>' :
    b.sub_status === 'active' ? '<span class="plan-badge">Pro</span>' :
    b.sub_status === 'past_due' ? '<span class="plan-badge pending">Payment failed</span>' :
    '<span class="plan-badge free">Free plan</span>';

  function drawPricing() {
    shell('Pricing', `
      <p class="muted">One flat price per business in US Dollars (USD). Try the live demo or free plan first—no contracts.</p>
      <div class="pricing">
        <div class="price-card">
          <h3>Free</h3>
          <div class="price-amt">$0<span> forever</span></div>
          <ul>
            <li>Up to 3 team members</li>
            <li>One week of schedule</li>
            <li>Time clock and timesheets</li>
            <li>Built-in help assistant</li>
          </ul>
          <a class="btn" href="#/" data-go-home="1">Start free</a>
        </div>
        <div class="price-card feat">
          <span class="tag">Most popular</span>
          <h3>Pro — monthly</h3>
          <div class="price-amt">$19.99 USD<span> /month</span></div>
          <ul>
            <li>Unlimited team members</li>
            <li>Unlimited scheduling</li>
            <li>Open shift claiming</li>
            <li>Time off approvals &amp; backups</li>
            <li>Overtime &amp; double-time tracking</li>
          </ul>
          <a class="btn btn-primary" href="${link(window.MONTHLY)}" target="_blank" rel="noopener">Choose monthly</a>
        </div>
        <div class="price-card">
          <h3>Pro — yearly</h3>
          <div class="price-amt">$199.99 USD<span> /year</span></div>
          <ul>
            <li>Everything in monthly</li>
            <li>Two months free</li>
            <li>One payment, no monthly charge</li>
            <li>Same cancellation rights</li>
          </ul>
          <a class="btn" href="${link(window.YEARLY)}" target="_blank" rel="noopener">Choose yearly</a>
        </div>
      </div>
      <p class="muted" style="font-size:.85rem">All prices are in US Dollars (USD). Payment is handled by Stripe. Card details never touch Staff-U-Lator. All payments are non-refundable—cancel anytime and your access continues until the end of the paid period.</p>
    `);
  }

  function drawBilling() {
    const b = BIZ || { sub_status: 'free', plan: 'free' };
    const paid = b.sub_status === 'active';
    shell('Billing', `
      <div class="card" style="margin-bottom:1rem">
        <div class="spread">
          <div>
            <h3 style="margin:0">Your plan</h3>
            <p class="muted" style="margin:.3rem 0 0">${planLabel(b)}</p>
          </div>
          ${paid ? `<a class="btn" href="${window.PORTAL}" target="_blank" rel="noopener">Manage subscription</a>` : ''}
        </div>
        ${b.sub_status === 'past_due' ? '<p class="banner bad" style="margin:1rem 0 0">The last payment failed. Update your card in the billing portal.</p>' : ''}
      </div>
      ${paid ? `
        <h3>Manage</h3>
        <div class="card">
          <p>Update your card, download receipts or cancel from the Stripe portal.</p>
          <div class="row">
            <a class="btn btn-primary" href="${window.PORTAL}" target="_blank" rel="noopener">Open billing portal</a>
            <a class="btn" href="#/pricing">Compare plans</a>
          </div>
        </div>
      ` : `
        <h3>Upgrade</h3>
        <div class="pricing">
          <div class="price-card feat">
            <h3>Monthly</h3>
            <div class="price-amt">$19.99 USD<span> /month</span></div>
            <a class="btn btn-primary" href="${link(window.MONTHLY)}" target="_blank" rel="noopener">Choose monthly</a>
          </div>
          <div class="price-card">
            <h3>Yearly</h3>
            <div class="price-amt">$199.99 USD<span> /year</span></div>
            <a class="btn" href="${link(window.YEARLY)}" target="_blank" rel="noopener">Choose yearly</a>
          </div>
        </div>
      `}
      <h3>Good to know</h3>
      <div class="card">
        <ul>
          <li>Cancel anytime; access runs to the end of the paid period.</li>
          <li>All subscription payments are non-refundable once billed.</li>
          <li>Failed payments retry automatically and you are emailed.</li>
          <li>All prices are billed in US Dollars (USD).</li>
        </ul>
      </div>
    `);
  }

  const TERMS = `
    <div class="card legal">
      <p class="muted">Last updated 31 December 2026.</p>
      <h2>1. The service</h2><p>Staff-U-Lator is employee scheduling and workforce management software for small businesses.</p>
      <h2>2. Accounts</h2><p>You are responsible for your account details and password, and must be authorised to act for the business you register.</p>
      <h2>3. Plans and payment</h2><p>A free interactive demo and a free plan (covering up to three team members and one week of schedule) are available to test the service before upgrading. Paid plans are $19.99 USD/month or $199.99 USD/year via Stripe and renew automatically until cancelled.</p>
      <h2>4. Cancellation and refunds</h2><p>You may cancel anytime from Billing, and access continues until the end of the paid period. All subscription payments are final and non-refundable. See the <a href="#/refund">refund policy</a>.</p>
      <h2>5. Your data</h2><p>You own your data. See the <a href="#/privacy">privacy policy</a>. Keep your own backups.</p>
      <h2>6. Liability</h2><p>Limited to the amount paid in the previous twelve months. Not payroll software; figures are estimates.</p>
    </div>
  `;

  const PRIVACY = `
    <div class="card legal">
      <h2>What we collect</h2><p>Business details, names, emails, pay rates, schedules, time records, availability, time off and messages.</p>
      <h2>Who else sees it</h2><p>Supabase hosts the database and logins. Stripe processes payments. No trackers, no data sold.</p>
      <h2>Retention</h2><p>Kept while active; export any time. 30 days after cancellation, then deleted.</p>
      <h2>Security</h2><p>Encrypted in transit, row-level security between businesses, hashed passwords.</p>
    </div>
  `;

  const REFUND = `
    <div class="card legal">
      <h2>No refunds — try free first</h2><p>Staff-U-Lator provides a full interactive Live Demo and a Free Plan (for up to 3 team members) so you can thoroughly test every feature before subscribing. Because you can try the service before paying, all subscription payments are final and non-refundable once processed.</p>
      <h2>Cancel anytime</h2><p>There are no long-term contracts. You can cancel your subscription anytime from the Billing portal, and your Pro access will continue until the end of your current paid billing period with no further charges.</p>
      <h2>Questions</h2><p>If you need help managing your subscription or have billing questions, use the help button with the email on your account.</p>
    </div>
  `;

  function draw() {
    const r = route();
    if (r === 'pricing') drawPricing();
    else if (r === 'billing') drawBilling();
    else if (r === 'terms') shell('Terms of service', TERMS);
    else if (r === 'privacy') shell('Privacy policy', PRIVACY);
    else if (r === 'refund') shell('Refund policy', REFUND);
  }

  function injectNav() {
    const sbEl = document.getElementById('sb');
    if (!sbEl || sbEl.querySelector('[data-xnav]')) return;
    const g = document.createElement('div');
    g.setAttribute('data-xnav', '1');
    g.innerHTML =
      '<div class="navgroup">Plan</div>' +
      '<a class="navlink" href="#/billing" data-xroute="billing"><span class="ic">◈</span>Billing</a>' +
      '<a class="navlink" href="#/pricing" data-xroute="pricing"><span class="ic">◉</span>Pricing</a>';
    sbEl.append(g);
    g.querySelectorAll('[data-xroute]').forEach(a => {
      a.onclick = e => {
        e.preventDefault();
        sbEl.classList.remove('open');
        history.replaceState(null, '', '#/' + a.dataset.xroute);
        draw();
      };
    });
  }

  function injectLegal() {
    const f = document.querySelector('.foot-inner');
    if (!f || f.querySelector('.legal-links')) return;
    const d = document.createElement('div');
    d.className = 'legal-links';
    d.innerHTML =
      '<a href="#/pricing" data-xroute="pricing">Pricing</a>' +
      '<a href="#/terms" data-xroute="terms">Terms</a>' +
      '<a href="#/privacy" data-xroute="privacy">Privacy</a>' +
      '<a href="#/refund" data-xroute="refund">Refunds</a>';
    f.append(d);
    d.querySelectorAll('[data-xroute]').forEach(a => {
      a.onclick = e => {
        e.preventDefault();
        history.replaceState(null, '', '#/' + a.dataset.xroute);
        draw();
      };
    });
  }

  function syncUI() {
    killBadge();
    buildLanding();
    stripLimitsChip();
    injectNav();
    injectLegal();
  }

  new MutationObserver(syncUI).observe(document.body, { childList: true, subtree: true });

  window.addEventListener('hashchange', draw);
  syncUI();
  setTimeout(syncUI, 100);
  setTimeout(syncUI, 500);
  setTimeout(draw, 120);
})();
