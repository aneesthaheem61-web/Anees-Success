# AT Success — AI Chart Analyzer Setup Guide

## 🚀 Quick Start (Local Testing)

### 1. OpenAI API Key lo
- Jaayein: https://platform.openai.com/api-keys
- Login karein
- "Create new secret key" par click karein
- Key copy karein (ye `sk-...` se shuru hoti hai)

### 2. .env file banayein
Is folder mein `.env` file banayein:
```
AI_API_KEY=sk-your-actual-key-here
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4.1-mini
PORT=3000
```

### 3. Run karein
```bash
npm start
```
Browser mein kholein: http://localhost:3000

---

##  Vercel par Deploy karne ke liye

### Option 1: GitHub se
1. Is code ko apne GitHub repo par upload karein
2. Vercel mein jaayein: https://vercel.com
3. "New Project" → GitHub repo select karein
4. Import karein

### Option 2: Vercel mein Environment Variables set karein
1. Vercel Dashboard → Project → **Settings** → **Environment Variables**
2. Ye variables add karein:
   - `AI_API_KEY` = apni OpenAI key
   - `AI_MODEL` = gpt-4.1-mini
   - `AI_BASE_URL` = https://api.openai.com/v1
3. Save karein
4. **Deployments** tab mein jaayein
5. Latest deployment ke ⋯ menu se **Redeploy** karein

---

##  File Structure

```
at-success-ai/
├── .env.example        ← Template (rename to .env for local use)
├── index.html          ← Main HTML page
├── styles.css          ← Dark theme styling
├── app.js              ← Frontend JavaScript
├── server.mjs          ← Node.js server (local testing)
├── _ai.js              ← AI provider functions (OpenAI + Gemini)
├── detect-timeframe.js ← Vercel API route (timeframe detection)
├── analyze.js          ← Vercel API route (full analysis)
├── status.js           ← Vercel API route (AI config check)
├── vercel.json         ← Vercel deployment config
└── package.json        ← Node.js project config
```

---

## 🔑 OpenAI API Key kaise milegi?

1. https://platform.openai.com par jaayein
2. Account banayein / login karein
3. Left sidebar → **API keys**
4. "Create new secret key" par click karein
5. Key ka naam dein → Create
6. Key copy kar lein ⚠️ (sirf ek baar dikhti hai)

### 💰 Pricing:
- GPT-4.1 Mini vision: ~$0.004 per image analysis
- Har chart analysis par approximate cost: $0.01-0.02
- Free trial credits available for new accounts

---

## 🐛 Troubleshooting

### Error: "Invalid authentication credentials"
- API key galat hai. OpenAI dashboard se nayi key lein
- Key mein koi space nahi hona chahiye

### Error: "Model not found"
- `AI_MODEL` variable check karein
- Valid models: `gpt-4.1-mini`, `gpt-4o`, `gpt-4o-mini`

### Vercel par demo mode aa raha hai
- Environment variables set nahi hain
- Settings → Environment Variables mein jaakar key add karein
- Redeploy karna na bhoolein

### Local mein run nahi ho raha
```bash
# Node.js version check karein
node --version  # 18+ hona chahiye

# Agar purana hai to update karein
```
