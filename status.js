// API Route: Check AI configuration status
export default async function handler(req, res) {
  res.status(200).json({
    openai: !!process.env.AI_API_KEY,
    gemini: !!process.env.GEMINI_API_KEY,
    model: process.env.AI_MODEL || 'gpt-4.1-mini',
    demo: !process.env.AI_API_KEY && !process.env.GEMINI_API_KEY
  });
}
