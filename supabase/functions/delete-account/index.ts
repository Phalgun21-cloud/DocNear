// Self-service account deletion.
//
// The caller's JWT identifies the account. Deletion is refused while the user
// has pending or confirmed appointments (so nobody is left with a ghost
// booking); otherwise the auth user is deleted and Postgres cascades through
// profiles → patients/doctors → appointments, visit codes and reviews.
//
// Uses only env vars Supabase provides to every function: SUPABASE_URL,
// SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY. No external imports.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anon || !service) return json({ error: 'Account deletion is not configured on the server.' }, 500);

  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) return json({ error: 'Not signed in.' }, 401);

  // 1. Who is calling?
  const userRes = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, Authorization: authHeader } });
  if (!userRes.ok) return json({ error: 'Your session has expired. Please sign in again.' }, 401);
  const user = (await userRes.json()) as { id?: string };
  if (!user.id || !/^[0-9a-f-]{36}$/i.test(user.id)) return json({ error: 'Not signed in.' }, 401);

  const admin = { apikey: service, Authorization: `Bearer ${service}` };

  // 2. Refuse while there are open appointments.
  const openRes = await fetch(
    `${url}/rest/v1/appointments?select=id&status=in.(pending,confirmed)&or=(patient_id.eq.${user.id},doctor_id.eq.${user.id})&limit=1`,
    { headers: admin },
  );
  if (!openRes.ok) return json({ error: 'Could not check your appointments. Please try again.' }, 502);
  const open = (await openRes.json()) as unknown[];
  if (open.length > 0) {
    return json({ error: 'You have pending or confirmed appointments. Cancel them before deleting your account.' }, 409);
  }

  // 3. Delete the auth user (cascades through the database).
  const delRes = await fetch(`${url}/auth/v1/admin/users/${user.id}`, { method: 'DELETE', headers: admin });
  if (!delRes.ok) {
    console.error('delete-account failed', delRes.status, (await delRes.text()).slice(0, 300));
    return json({ error: 'Could not delete your account. Please try again.' }, 502);
  }

  return json({ ok: true });
});
