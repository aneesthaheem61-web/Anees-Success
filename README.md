# AT Success — AI Chart Analysis 📊

A polished, responsive trading chart analysis web app. Upload a chart screenshot, AI detects the timeframe, evaluates price action, and returns a structured risk-defined trading scenario.

## Features

- 🖼️ **Drag & drop** chart upload (PNG, JPG, WEBP)
- 🤖 **AI Timeframe Detection** — auto-detects from chart
- 📈 **OpenAI Vision Analysis** — GPT-4.1 Mini reads the chart
- 🎯 **Structured Output** — Entry, SL, TP, R:R, invalidation
-  **Dark Theme** — professional trading UI
- 📱 **Fully Responsive** — mobile friendly
- 💰 **No dependencies** — pure Node.js, no npm packages needed

## Run Locally

```bash
# 1. Create .env file
cp .env.example .env

# 2. Add your OpenAI API key to .env
# AI_API_KEY=sk-your-key-here

# 3. Start the server
npm start
```

Open http://localhost:3000

## Deploy to Vercel

1. Push code to GitHub
2. Import repo in Vercel
3. Add environment variables in Vercel Settings:
   - `AI_API_KEY` = your OpenAI key
   - `AI_MODEL` = gpt-4.1-mini
4. Redeploy

## Without AI Keys

The app works in **Demo Mode** without API keys — shows simulated trading scenarios for testing the UI.
