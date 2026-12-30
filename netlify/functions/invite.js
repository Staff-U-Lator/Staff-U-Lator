const { createClient } = require('@supabase/supabase-js');

const json = (code, body) => ({ statusCode: code, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

exports.handler = async event => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'POST only' });
  const token = (event.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return json(401, { error: 'Not signed in' });

  const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET, { auth: { persistSession: false } });
  const { data: userData, error: userErr } = await admin.auth.getUser(token);
  if (userErr || !userData.user) return json(401, { error: 'Bad session' });

  const { data: me } = await admin.from('profiles').select('id,business_id,role,perms').eq('id', userData.user.id).single();
  if (!me || !me.business_id) return json(400, { error: 'No business' });
  const allowed = me.role === 'owner' || (me.role === 'manager' && me.perms && me.perms.employees);
  if (!allowed) return json(403, { error: 'No permission' });

  let body;
  try { body = JSON.parse(event.body || '{}'); } catch (e) { return json(400, { error: 'Bad JSON' }); }
  const email = String(body.email || '').trim().toLowerCase();
  if (!email) return json(400, { error: 'Email required' });
  const password = body.password && body.password.length >= 8 ? body.password : Math.random().toString(36).slice(2, 10) + 'Aa1';

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email, password, email_confirm: true,
    user_metadata: { first_name: body.first_name || '', last_name: body.last_name || '' }
  });
  if (createErr) return json(400, { error: createErr.message });

  const { error: profErr } = await admin.from('profiles').upsert({
    id: created.user.id,
    business_id: me.business_id,
    email,
    first_name: body.first_name || '',
    last_name: body.last_name || '',
    role: body.role === 'manager' ? 'manager' : 'employee',
    perms: body.perms || {},
    rate: Number(body.rate) || 0,
    title: body.title || '',
    employment_type: body.employment_type || 'part-time',
    hire_date: body.hire_date || null
  });
  if (profErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    return json(400, { error: profErr.message });
  }
  return json(200, { id: created.user.id, password });
};
