// AI Provider Functions - OpenAI + Gemini
export async function openAI(prompt, image) {
  const base = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const r = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.AI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: process.env.AI_MODEL || 'gpt-4.1-mini',
      temperature: 0.15,
      response_format: { type: 'json_object' },
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: image, detail: 'high' } }
        ]
      }]
    })
  });
  const raw = await r.text();
  if (!r.ok) throw new Error(JSON.parse(raw)?.error?.message || `OpenAI error ${r.status}`);
  return JSON.parse(JSON.parse(raw).choices[0].message.content.replace(/^```json\s*|\s*```$/g, ''));
}

export async function gemini(prompt, image) {
  const m = image.match(/^data:(image\/[\w.+-]+);base64,(.+)$/s);
  if (!m) throw new Error('Invalid image');
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [
          { text: prompt },
          { inline_data: { mime_type: m[1], data: m[2] } }
        ]
      }],
      generationConfig: { temperature: 0.15, responseMimeType: 'application/json' }
    })
  });
  const raw = await r.text();
  if (!r.ok) throw new Error(JSON.parse(raw)?.error?.message || `Gemini error ${r.status}`);
  return JSON.parse(JSON.parse(raw).candidates[0].content.parts[0].text.replace(/^```json\s*|\s*```$/g, ''));
}

export async function vision(prompt, image) {
  const errors = [];
  if (process.env.AI_API_KEY) {
    try { return await openAI(prompt, image); }
    catch (e) { errors.push(e.message); }
  }
  if (process.env.GEMINI_API_KEY) {
    try { return await gemini(prompt, image); }
    catch (e) { errors.push(e.message); }
  }
  throw new Error(errors.join(' · ') || 'AI is not configured.');
}

export function demo(tf, instrument, currentPrice, image) {
  const price = Number(String(currentPrice || '').replace(/,/g, ''));
  if (!Number.isFinite(price) || price <= 0) throw new Error('Demo mode: enter the current price.');
  let h = 0;
  for (let i = 0; i < Math.min(image.length, 3000); i++) h = (h * 31 + image.charCodeAt(i)) >>> 0;
  const long = h % 2 === 0, risk = price * 0.008, pad = price * 0.0015;
  const fmt = n => n >= 1000 ? n.toFixed(2) : n >= 10 ? n.toFixed(3) : n.toFixed(5);
  return {
    _demo: true,
    instrument: instrument || 'DEMO MARKET',
    timeframe: tf,
    bias: long ? 'LONG' : 'SHORT',
    confidence: 58,
    currentPrice: fmt(price),
    entryLow: fmt(price - pad),
    entryHigh: fmt(price + pad),
    stopLoss: fmt(price + (long ? -risk : risk)),
    tp1: fmt(price + (long ? risk * 1.5 : -risk * 1.5)),
    tp2: fmt(price + (long ? risk * 2.5 : -risk * 2.5)),
    riskReward: '1 : 2.5',
    horizon: `Next 3–8 ${tf} candles`,
    invalidation: 'Simulated demo invalidation level.',
    summary: 'Demo output. Connect OpenAI or Gemini for real visual chart analysis.',
    reasons: ['Complete signal workflow demonstration', 'Levels scale from entered price', 'Direction is sample data—not chart analysis'],
    warnings: ['DEMO ONLY — not a real market signal.']
  };
}
