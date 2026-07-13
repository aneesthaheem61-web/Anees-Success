// API Route: Full AI chart analysis
import { vision, demo } from './_ai.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { image, timeframe, instrument, currentPrice } = req.body || {};
  if (!image?.startsWith('data:image/')) return res.status(400).json({ error: 'Valid chart image required.' });
  if (!timeframe) return res.status(400).json({ error: 'Select a timeframe.' });

  try {
    // If no AI keys configured, return demo data
    if (!process.env.AI_API_KEY && !process.env.GEMINI_API_KEY) {
      return res.status(200).json(demo(timeframe, instrument, currentPrice, image));
    }

    const prompt = `Analyze this chart screenshot independently using only visible trend, swing structure, momentum, volatility, candles, support/resistance and shown indicators. Do not use or mention SMC or ICT. Selected timeframe: ${timeframe}. Instrument hint: ${instrument || 'none'}. Price hint: ${currentPrice || 'read chart'}. Return JSON only: {"instrument":"string","timeframe":"string","bias":"LONG|SHORT|NEUTRAL","confidence":0-100,"currentPrice":"string","entryLow":"string","entryHigh":"string","stopLoss":"string","tp1":"string","tp2":"string","riskReward":"string","horizon":"string","invalidation":"string","summary":"max 28 words","reasons":["3 visible reasons"],"warnings":["0-3 warnings"]}. If scale is unreadable return NEUTRAL and Unavailable price fields. Never promise profit.`;
    return res.status(200).json(await vision(prompt, image));
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
