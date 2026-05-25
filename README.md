# Gettit — AI Moderation Assistant for Reddit

Gettit is an AI-powered Reddit moderation assistant built with Devvit and Gemini AI.

It helps Reddit moderators quickly analyze discussion threads, summarize conversations, identify moderation risks, and improve moderation efficiency using AI-generated insights.

Built for the Reddit Mod Tools & Migrated Apps Hackathon.

---

# Features

## AI Thread Analysis
Analyze Reddit discussions directly from the moderator menu.

## Smart Summaries
Generate concise summaries of long discussion threads.

## Topic Detection
Automatically extract major discussion topics from posts and comments.

## Risk Detection
Identify potentially problematic discussions and assign moderation risk levels:
- LOW
- MEDIUM
- HIGH

## Moderation Insights
Detect potentially harmful content such as:
- Toxicity
- Harassment
- Spam
- Hate speech
- Brigading
- Suspicious activity

## Flagged Terms Detection
Highlight suspicious or abusive keywords found in discussions.

## Moderator Recommendations
Provide AI-generated moderation suggestions for moderators.

## Lightweight Moderator UI
Clean and compact Devvit popup interface optimized for moderation workflows.

## Optimized API Usage
Uses in-memory caching to reduce Gemini API usage and improve response speed.

---

# Tech Stack

- TypeScript
- Devvit
- Hono
- Gemini API (Google AI Studio)
- Vite

---

# How It Works

1. Moderator opens a Reddit post
2. Clicks **"Analyze Thread"**
3. The app:
   - Fetches post comments
   - Sends discussion data to Gemini AI
   - Generates moderation insights
4. Results are displayed inside a Devvit moderation popup

---

# Project Structure

```bash
src/
├── core/
│   ├── nuke.ts
│   └── threadAnalysis.ts
│
├── routes/
│   ├── api.ts
│   ├── forms.ts
│   ├── menu.ts
│   └── triggers.ts
│
├── index.ts
```

---

# Installation

## Clone Repository

```bash
git clone https://github.com/YOUR_USERNAME/gettit-ai-moderator.git
cd gettit-ai-moderator
```

## Install Dependencies

```bash
npm install
```

## Configure Environment Variables

Create a `.env` file:

```env
GEMINI_API_KEY=your_api_key_here
```

## Start Development

```bash
npm run dev
```

---

# Devvit Commands

## Run Development Mode

```bash
npm run dev
```

## Build App

```bash
npm run build
```

## Deploy App

```bash
npm run deploy
```

## Launch App

```bash
npm run launch
```

## Type Check

```bash
npm run type-check
```

---

# Example Moderation Report

## Summary
Testing moderation tool for Reddit moderators.

## Topics
Moderation, AI tools, testing

## Risk Level
LOW

## Concerns
None detected.

## Recommendation
No moderator action required.

## Flagged Terms
None

---

# Future Improvements

- Real-time moderation alerts
- Sentiment analysis
- Persistent moderation history
- Dashboard analytics
- Multi-language moderation support
- Advanced toxicity scoring

---

# Built For

Reddit Mod Tools & Migrated Apps Hackathon

---

# Demo

Add your YouTube demo link here.

---

# Screenshots

Add screenshots or GIF demonstrations here.

---

# License

MIT License