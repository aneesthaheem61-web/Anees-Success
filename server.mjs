import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

// Lightweight .env support without third-party packages
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_]\w*)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

const PORT = Number(process.env.PORT || 3000);
const ROOT = process.cwd();
const AI_API_KEY = process.env.AI_API_KEY || '';
const BASE_URL = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
const MODEL = process.env.AI_MODEL || 'gpt-4.1-mini';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8'
};

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function body(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 12 * 1024 * 1024) throw new Error('Image payload is too large (10 MB maximum).');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function openAIRequest(prompt, image) {
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${AI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL, temperature: 0.15, response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: image, detail: 'high' } }
      ]}]
    })
  });
  const raw = await response.text();
  if (!response.ok) {
    let msg = `OpenAI error (${response.status})`;
    try { msg = JSON.parse(raw)?.error?.message || msg; } catch {}
    throw new Error(msg);
  }
  const text = JSON.parse(raw)?.choices?.[0]?.message?.content;
  if (!text) throw new Error('OpenAI returned an empty response.');
  return JSON.parse(text.replace(/^```json\s*|\s*```$/g, ''));
}

async function geminiRequest(prompt, image) {
  const match = image.match(/^data:(image\/[\w.+-]+);base64,(.+)$/s);
  if (!match) throw new Error('Invalid image data.');
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [
        { text: prompt },
        { inline_data: { mime_type: match[1], data: match[2] } }
      ]}],
      generationConfig: { temperature: 0.15, responseMimeType: 'application/json' }
    })
  });
  const raw = await response.text();
  if (!response.ok) {
    let msg = `Gemini error (${response.status})`;
    try { msg = JSON.parse(raw)?.error?.message || msg; } catch {}
    throw new Error(msg);
  }
  const text = JSON.parse(raw)?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned an empty response.');
  return JSON.parse(text.replace(/^```json\s*|\s*```$/g, ''));
}

async function visionRequest(prompt, image) {
  const errors = [];
  if (AI_API_KEY) {
    try { return await openAIRequest(prompt, image); }
    catch (e) { errors.push(e.message); }
  }
  if (GEMINI_API_KEY) {
    try { return await geminiRequest(prompt, image); }
    catch (e) { errors.push(e.message); }
  }
  if (errors.length) throw new Error(errors.join(' · '));
  throw new Error('AI is not configured. Demo mode is active.');
}

function demoAnalysis(timeframe, instrument, currentPrice, image) {
  const price = Number(String(currentPrice || '').replace(/,/g, ''));
  if (!Number.isFinite(price) || price <= 0) throw new Error('Demo mode: enter the current price.');
  let hash = 0;
  for (let i = 0; i < Math.min(image.length, 3000); i++) hash = (hash * 31 + image.charCodeAt(i)) >>> 0;
  const isLong = hash % 2 === 0, risk = price * 0.008, entryPad = price * 0.0015;
  const fmt = n => n >= 1000 ? n.toFixed(2) : n >= 10 ? n.toFixed(3) : n.toFixed(5);
  return {
    _demo: true, instrument: instrument || 'DEMO MARKET', timeframe,
    bias: isLong ? 'LONG' : 'SHORT', confidence: 58, currentPrice: fmt(price),
    entryLow: fmt(price - entryPad), entryHigh: fmt(price + entryPad),
    stopLoss: fmt(price + (isLong ? -risk : risk)),
    tp1: fmt(price + (isLong ? risk * 1.5 : -risk * 1.5)),
    tp2: fmt(price + (isLong ? risk * 2.5 : -risk * 2.5)),
    riskReward: '1 : 2.5', horizon: `Next 3–8 ${timeframe} candles`,
    invalidation: `Simulated scenario invalid beyond ${fmt(price + (isLong ? -risk : risk))}.`,
    summary: 'Interactive demo output. Connect OpenAI for real chart analysis.',
    reasons: ['Demo workflow demonstration', 'Levels scale from entered price', 'Direction is sample data'],
    warnings: ['DEMO ONLY — not a real market signal.']
  };
}

// Request handler
const server = http.createServer(async (req, res) => {
  try {
    // API routes
    if (req.url === '/api/detect-timeframe') {
      const data = await body(req);
      const image = data?.image;
      if (!image?.startsWith('data:image/')) return json(res, 400, { error: 'Valid chart image required.' });
      if (!AI_API_KEY && !GEMINI_API_KEY) {
        return json(res, 200, { timeframe: 'Unknown', confidence: 0, instrument: 'Unknown', evidence: 'Demo mode.', _demo: true });
      }
      const prompt = `Inspect this financial chart screenshot. Identify only a visibly supported timeframe and instrument. Return JSON only: {"timeframe":"1m|3m|5m|15m|30m|1H|2H|4H|1D|1W|Unknown","confidence":0-100,"instrument":"string or Unknown","evidence":"under 18 words"}. Never invent.`;
      return json(res, 200, await visionRequest(prompt, image));
    }

    if (req.url === '/api/analyze') {
      if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
      const data = await body(req);
      const { image, timeframe, instrument, currentPrice } = data || {};
      if (!image?.startsWith('data:image/')) return json(res, 400, { error: 'Valid chart image required.' });
      if (!timeframe) return json(res, 400, { error: 'Select a timeframe.' });
      if (!AI_API_KEY && !GEMINI_API_KEY) {
        return json(res, 200, demoAnalysis(timeframe, instrument, currentPrice, image));
      }
      const prompt = `Analyze this chart screenshot independently using only visible trend, swing structure, momentum, volatility, candles, support/resistance and shown indicators. Do not use or mention SMC or ICT. Selected timeframe: ${timeframe}. Instrument hint: ${instrument || 'none'}. Price hint: ${currentPrice || 'read chart'}. Return JSON only: {"instrument":"string","timeframe":"string","bias":"LONG|SHORT|NEUTRAL","confidence":0-100,"currentPrice":"string","entryLow":"string","entryHigh":"string","stopLoss":"string","tp1":"string","tp2":"string","riskReward":"string","horizon":"string","invalidation":"string","summary":"max 28 words","reasons":["3 visible reasons"],"warnings":["0-3 warnings"]}. If scale is unreadable return NEUTRAL and Unavailable price fields. Never promise profit.`;
      return json(res, 200, await visionRequest(prompt, image));
    }

    if (req.url === '/api/status') {
      return json(res, 200, { openai: !!AI_API_KEY, gemini: !!GEMINI_API_KEY, model: MODEL, demo: !AI_API_KEY && !GEMINI_API_KEY });
    }

    // Static files
    const path = req.url === '/' ? '/index.html' : req.url.split('?')[0];
    const safe = normalize(join(ROOT, path));
    if (!safe.startsWith(ROOT)) return json(res, 403, { error: 'Forbidden' });
    try {
      const content = await readFile(safe);
      res.writeHead(200, { 'Content-Type': mime[extname(safe)] || 'application/octet-stream' });
      res.end(content);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
    }
  } catch (e) {
    json(res, 500, { error: e.message });
  }
});

server.listen(PORT, () => {
  console.log(`\n✅ AT Success AI Chart Analyzer running at http://localhost:${PORT}\n`);
  console.log(`📊 AI Provider: ${AI_API_KEY ? 'OpenAI configured' : GEMINI_API_KEY ? 'Gemini configured' : 'DEMO MODE'}`);
  console.log(` Model: ${MODEL}\n`);
});
