const crypto = require('crypto');

function verify(raw, header, secret) {
  const parts = String(header || '').split(',').reduce((a, p) => {
    const [k, v] = p.split('='); a[k.trim()] = v; return a;
  }, {});
  if (!parts.t || !parts.v1) return false;
  const expected = crypto.createHmac('sha256', secret).update(parts.t + '.' + raw).digest('hex');
  try { return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1)); } catch (e) { return false; }
}

async function patch(id, fields) {
  await fetch(process.env.SUPABASE_URL + '/rest/v1/businesses?id=eq.' + id, {
    method: 'PATCH',
    headers: {
      apikey: process.env.SUPABASE_SECRET,
      Authorization: 'Bearer ' + process.env.SUPABASE_SECRET,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal'
    },
    body: JSON.stringify(fields)
  });
}

exports.handler = async event => {
  const raw = event.body || '';
  if (!verify(raw, event.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET)) {
    return { statusCode: 400, body: 'bad signature' };
  }
  let evt;
  try { evt = JSON.parse(raw); } catch (e) { return { statusCode: 400, body: 'bad json' }; }

  const obj = evt.data && evt.data.object ? evt.data.object : {};

  if (evt.type === 'checkout.session.completed' && obj.client_reference_id) {
    await patch(obj.client_reference_id, {
      stripe_customer_id: obj.customer,
      stripe_subscription_id: obj.subscription,
      sub_status: 'active',
      plan: 'pro'
    });
  }

  if (evt.type === 'customer.subscription.created' || evt.type === 'customer.subscription.updated' || evt.type === 'customer.subscription.deleted') {
    const sub = obj;
    const { data } = await fetch(process.env.SUPABASE_URL + '/rest/v1/businesses?stripe_customer_id=eq.' + sub.customer, {
      headers: { apikey: process.env.SUPABASE_SECRET, Authorization: 'Bearer ' + process.env.SUPABASE_SECRET }
    }).then(r => r.json()).then(d => ({ data: d }));
    const biz = data && data[0];
    if (biz) {
      const status = evt.type === 'customer.subscription.deleted' ? 'canceled' : sub.status;
      const price = sub.items && sub.items.data && sub.items.data[0] && sub.items.data[0].price;
      const interval = price && price.recurring ? price.recurring.interval : null;
      await patch(biz.id, {
        sub_status: status,
        plan: interval === 'year' ? 'pro-yearly' : interval === 'month' ? 'pro-monthly' : biz.plan,
        current_period_end: sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null,
        stripe_subscription_id: sub.id
      });
    }
  }

  return { statusCode: 200, body: 'ok' };
};
