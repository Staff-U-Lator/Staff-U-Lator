const crypto = require('crypto');

function verify(raw, header, secret) {
  if (!secret || !header) return false;
  const parts = String(header).split(',').reduce((a, p) => {
    const idx = p.indexOf('=');
    if (idx > 0) a[p.slice(0, idx).trim()] = p.slice(idx + 1).trim();
    return a;
  }, {});
  if (!parts.t || !parts.v1) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(parts.t + '.' + raw)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(parts.v1, 'utf8'));
  } catch (e) {
    return false;
  }
}

async function patch(id, fields) {
  const res = await fetch(process.env.SUPABASE_URL + '/rest/v1/businesses?id=eq.' + encodeURIComponent(id), {
    method: 'PATCH',
    headers: {
      apikey: process.env.SUPABASE_SECRET,
      Authorization: 'Bearer ' + process.env.SUPABASE_SECRET,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal'
    },
    body: JSON.stringify(fields)
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error('Supabase patch failed (' + res.status + '): ' + errText);
  }
}

exports.handler = async event => {
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body || '', 'base64').toString('utf8')
    : (event.body || '');

  const headers = event.headers || {};
  const sig = headers['stripe-signature'] || headers['Stripe-Signature'] || '';

  if (!verify(raw, sig, process.env.STRIPE_WEBHOOK_SECRET)) {
    return { statusCode: 400, body: 'bad signature' };
  }

  let evt;
  try {
    evt = JSON.parse(raw);
  } catch (e) {
    return { statusCode: 400, body: 'bad json' };
  }

  const obj = evt.data && evt.data.object ? evt.data.object : {};

  try {
    if (evt.type === 'checkout.session.completed' && obj.client_reference_id) {
      await patch(obj.client_reference_id, {
        stripe_customer_id: obj.customer,
        stripe_subscription_id: obj.subscription,
        sub_status: 'active',
        plan: 'pro',
        employee_limit: 999
      });
    }

    if (
      evt.type === 'customer.subscription.created' ||
      evt.type === 'customer.subscription.updated' ||
      evt.type === 'customer.subscription.deleted'
    ) {
      const sub = obj;
      const res = await fetch(
        process.env.SUPABASE_URL + '/rest/v1/businesses?stripe_customer_id=eq.' + encodeURIComponent(sub.customer),
        {
          headers: {
            apikey: process.env.SUPABASE_SECRET,
            Authorization: 'Bearer ' + process.env.SUPABASE_SECRET
          }
        }
      );
      const rows = await res.json();
      const biz = Array.isArray(rows) ? rows[0] : null;

      if (biz) {
        const isCanceled = evt.type === 'customer.subscription.deleted' || sub.status === 'canceled';
        const status = isCanceled ? 'canceled' : sub.status;
        const isActive = status === 'active' || status === 'trialing';
        const price = sub.items && sub.items.data && sub.items.data[0] && sub.items.data[0].price;
        const interval = price && price.recurring ? price.recurring.interval : null;

        await patch(biz.id, {
          sub_status: status,
          plan: isCanceled
            ? 'free'
            : interval === 'year'
            ? 'pro-yearly'
            : interval === 'month'
            ? 'pro-monthly'
            : biz.plan,
          employee_limit: isActive ? 999 : 3,
          current_period_end: sub.current_period_end
            ? new Date(sub.current_period_end * 1000).toISOString()
            : null,
          stripe_subscription_id: sub.id
        });
      }
    }

    return { statusCode: 200, body: 'ok' };
  } catch (err) {
    console.error('Stripe webhook error:', err);
    return { statusCode: 500, body: 'webhook error' };
  }
};
