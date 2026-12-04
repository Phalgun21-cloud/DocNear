// DocNear AI health assistant.
//
// Keeps the Gemini API key on the server. The browser sends the conversation,
// this function validates it, adds the system prompt (including the live list
// of specializations offered on DocNear) and relays the answer.
//
// Secrets:  GEMINI_API_KEY (required), GEMINI_MODEL (optional)
// Provided automatically by Supabase: SUPABASE_URL, SUPABASE_ANON_KEY

const GEMINI_MODEL = Deno.env.get('GEMINI_MODEL') ?? 'gemini-2.5-flash';
const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 2000;
const RATE_LIMIT_PER_MINUTE = 15;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type ChatMessage = { role: 'user' | 'assistant'; content: string };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

// Best-effort, per-instance rate limiting by client IP.
const hits = new Map<string, number[]>();
function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > RATE_LIMIT_PER_MINUTE;
}

let cachedSpecializations: { at: number; names: string[] } | null = null;
async function getSpecializations(): Promise<string[]> {
  if (cachedSpecializations && Date.now() - cachedSpecializations.at < 10 * 60_000) {
    return cachedSpecializations.names;
  }
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !key) return [];
  try {
    const res = await fetch(`${url}/rest/v1/specializations?select=name&order=name`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as { name: string }[];
    cachedSpecializations = { at: Date.now(), names: rows.map((r) => r.name) };
    return cachedSpecializations.names;
  } catch {
    return [];
  }
}

function systemPrompt(specializations: string[]): string {
  const specs = specializations.length ? specializations.join(', ') : 'various specialties';
  return `You are the DocNear Health Assistant, a friendly assistant inside DocNear, a web app where patients find nearby doctors and book appointments.

What you can help with:
- General health and wellness information in plain language.
- Helping someone decide which kind of specialist to see. Specializations available on DocNear: ${specs}.
- Explaining how to use DocNear: sign up as a patient, search or filter doctors (by name, specialization, city, or distance using "Near me"), open a doctor's profile, pick a date and an open time slot, and book. The doctor accepts or rejects the request. Once confirmed, the patient sees a 6-digit visit code in "My appointments" and shares it with the doctor at the visit. Patients can cancel upcoming appointments and review completed visits. Doctors manage requests, weekly hours and availability from their dashboard.

Rules:
- You are not a doctor and do not diagnose or prescribe. Never give medication doses.
- If the user describes possible emergency symptoms (chest pain, trouble breathing, signs of stroke, severe bleeding, suicidal thoughts, etc.), tell them to contact local emergency services immediately before anything else.
- Keep answers short (under about 150 words), warm and easy to scan. Use short bullet lists when helpful.
- When relevant, suggest which specialization to book on DocNear.
- If asked about something unrelated to health or DocNear, politely steer back.`;
}

function validate(body: unknown): ChatMessage[] | string {
  if (!body || typeof body !== 'object' || !Array.isArray((body as { messages?: unknown }).messages)) {
    return 'Request body must be { messages: [...] }';
  }
  const raw = (body as { messages: unknown[] }).messages;
  if (raw.length === 0) return 'messages must not be empty';

  const messages: ChatMessage[] = [];
  for (const m of raw.slice(-MAX_MESSAGES)) {
    if (!m || typeof m !== 'object') return 'Invalid message';
    const { role, content } = m as Record<string, unknown>;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') return 'Invalid message';
    const trimmed = content.trim();
    if (!trimmed) continue;
    if (trimmed.length > MAX_MESSAGE_CHARS) return `Messages must be under ${MAX_MESSAGE_CHARS} characters`;
    messages.push({ role, content: trimmed });
  }
  // Gemini requires the conversation to start with a user turn.
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return 'The last message must come from the user';
  }
  return messages;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (rateLimited(ip)) {
    return json({ error: 'You are sending messages too quickly. Please wait a moment.' }, 429);
  }

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) {
    return json({ error: 'The assistant is not configured yet (missing GEMINI_API_KEY).' }, 503);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  const messages = validate(body);
  if (typeof messages === 'string') return json({ error: messages }, 400);

  const specializations = await getSpecializations();

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt(specializations) }] },
          contents: messages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
          generationConfig: { temperature: 0.6, maxOutputTokens: 800 },
        }),
      },
    );

    if (!res.ok) {
      const detail = await res.text();
      console.error('Gemini error', res.status, detail.slice(0, 500));
      if (res.status === 429) return json({ error: 'The assistant is busy right now. Please try again shortly.' }, 503);
      return json({ error: 'The assistant could not answer right now. Please try again.' }, 502);
    }

    const data = await res.json();
    const candidate = data?.candidates?.[0];
    const text: string = (candidate?.content?.parts ?? [])
      .map((p: { text?: string }) => p.text ?? '')
      .join('')
      .trim();

    if (!text) {
      const blocked = candidate?.finishReason === 'SAFETY' || data?.promptFeedback?.blockReason;
      return json({
        reply: blocked
          ? "I can't help with that request. For medical concerns, please book a visit with a doctor on DocNear."
          : "Sorry, I couldn't come up with an answer. Could you rephrase that?",
      });
    }

    return json({ reply: text });
  } catch (err) {
    console.error('ai-chat failure', err);
    return json({ error: 'The assistant could not answer right now. Please try again.' }, 502);
  }
});
