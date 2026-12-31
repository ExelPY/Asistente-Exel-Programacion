const ALLOWED_MODELS = [
  'openai/gpt-oss-20b'
];

const ALLOWED_ORIGINS = [
  'https://asistentelexel.origins9020.workers.dev',
  'http://localhost:5500',
  'http://127.0.0.1:5500'
];

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const corsOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];

    const cors = {
      'Access-Control-Allow-Origin': corsOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405, headers: cors });
    }
    if (!env.GROQ_API_KEY) {
      return Response.json({ error: 'Falta GROQ_API_KEY en el Worker' }, { status: 500, headers: cors });
    }

    const body = await request.json().catch(() => null);
    const msgs = Array.isArray(body?.messages) ? body.messages.slice(-8) : [];
    if (!msgs.length) {
      return Response.json({ error: 'Faltan messages' }, { status: 400, headers: cors });
    }

    const requestedModel = ALLOWED_MODELS.includes(body.model) ? body.model : ALLOWED_MODELS[0];
    const modelsToTry = [requestedModel, ...ALLOWED_MODELS.filter(m => m !== requestedModel)];
    const systemPrompt = typeof body.system === 'string' && body.system.trim()
      ? body.system.slice(0, 1500)
      : 'Sos Exel, tutor de Python y C.';

    for (const model of modelsToTry) {
      const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${env.GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model,
          temperature: typeof body.temperature === 'number' ? body.temperature : 0.1,
          max_tokens: Math.min(Number(body.max_tokens) || 900, 1500),
          messages: [{ role: 'system', content: systemPrompt }, ...msgs]
        })
      });

      if (upstream.ok) {
        return new Response(await upstream.text(), {
          status: 200,
          headers: { 'Content-Type': 'application/json', ...cors }
        });
      }

      if (upstream.status !== 429 && upstream.status !== 503 && upstream.status !== 404) {
        return new Response(await upstream.text(), {
          status: upstream.status,
          headers: { 'Content-Type': 'application/json', ...cors }
        });
      }
    }

    return Response.json(
      { error: 'Modelos temporalmente saturados. Reintentá en unos segundos.' },
      { status: 429, headers: cors }
    );
  }
};