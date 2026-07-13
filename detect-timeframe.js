// API Route: Detect timeframe from chart screenshot
import { vision } from './_ai.js';

const prompt = `Inspect this financial chart screenshot. Identify only a visibly supported timeframe and instrument. Return JSON only: {"timeframe":"1m|3m|5m|15m|30m|1H|2H|4H|1D|1W|Unknown","confidence":0-100,"instrument":"string or Unknown","evidence":"under 18 words"}. Never invent.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const image = req.body?.image;
  if (!image?.startsWith('data:image/')) return res.status(400).json({ error: 'Valid chart image required.' });
  if (!process.env.AI_API_KEY && !process.env.GEMINI_API_KEY) {
    return res.status(200).json({
      timeframe: 'Unknown', confidence: 0, instrument: 'Unknown',
      evidence: 'Demo mode — select manually.', _demo: true
    });
  }
  try { return res.status(200).json(await vision(prompt, image)); }
  catch (e) { return res.status(500).json({ error: e.message }); }
}
