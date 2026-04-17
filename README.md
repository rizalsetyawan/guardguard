# 🛡️ GuardGuard — Scam & Hoax Guard Indonesia

AI-powered scam and hoax detection platform for Indonesian users, powered by **OpenRouter API** (Google Gemma 4 31B, free tier).

## 📦 Stack

| Layer | Technology |
|-------|-----------|
| **Mobile** | React Native + Expo (TypeScript) |
| **AI** | OpenRouter → `google/gemma-4-31b-it:free` |
| **Backend** | Node.js + Express + LangChain.js |
| **Database** | Supabase (PostgreSQL + pgvector + Realtime) |
| **State** | Zustand |
| **Navigation** | Expo Router (file-based) |
| **Push** | ntfy.sh (open source, self-hostable) |

## ⚡ Quick Start

### Prerequisites
- Node.js 20+
- npm 9+
- Supabase project (free at [supabase.com](https://supabase.com))
- OpenRouter API key (free at [openrouter.ai](https://openrouter.ai))

### 1. Setup Backend

```bash
cd backend

# Copy and configure environment
cp .env.example .env
# Edit .env — add SUPABASE_URL and SUPABASE_SERVICE_KEY

# Install dependencies
npm install

# Build TypeScript
npm run build

# Start development server
npm run dev
```

Backend runs at: `http://localhost:3000`

### 2. Setup Supabase Database

In your Supabase project SQL Editor, run:

```sql
-- Copy and run the contents of:
supabase/migrations/001_initial.sql
```

### 3. Setup Mobile App

```bash
cd mobile

# Copy environment config
cp .env.example .env
# Edit .env — set EXPO_PUBLIC_API_URL to your backend URL

# Install dependencies
npm install

# Start Expo development server
npx expo start
```

Then:
- Press `a` for Android emulator
- Or scan QR code with Expo Go app
- Or `npx expo run:android` for physical device

### 4. Docker (Full Stack)

```bash
# At the root directory
cp backend/.env.example backend/.env
# Edit backend/.env with your credentials

docker compose up
```

---

## 🔑 Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Required |
|----------|-------------|----------|
| `OPENROUTER_API_KEY` | OpenRouter API key (free at openrouter.ai) | ✅ |
| `OPENROUTER_MODEL` | Model to use (default: `google/gemma-4-31b-it:free`) | Optional |
| `SUPABASE_URL` | Your Supabase project URL | ✅ |
| `SUPABASE_SERVICE_KEY` | Supabase service role key | ✅ |
| `NTFY_URL` | ntfy.sh server (default: `https://ntfy.sh`) | Optional |
| `NTFY_TOPIC` | Push notification topic | Optional |
| `PORT` | Server port (default: 3000) | Optional |

### Mobile (`mobile/.env`)

| Variable | Description |
|----------|-------------|
| `EXPO_PUBLIC_API_URL` | Backend API URL (default: `http://localhost:3000`) |

---

## 📱 Features

### 🔍 Tab 1: Periksa (Check)
- Paste suspicious text from WhatsApp/SMS/email
- Upload screenshots for OCR + AI analysis  
- **Android Share Sheet** — share directly from WhatsApp
- Real-time AI analysis via OpenRouter API
- Traffic-light verdict: AMAN ✅ / MENCURIGAKAN ⚠️ / HOAX 🚫
- Shareable debunk cards (PNG export + WhatsApp share)
- Haptic feedback on verdict reveal

### 🔗 Tab 2: Scanner (Pinjol & Link)
- Check fintech/pinjol by name or URL
- **3 parallel checks:**
  1. OJK fintech whitelist (cached, 24h TTL)
  2. Kominfo blocklist
  3. AI phishing pattern analysis
- "TERDAFTAR OJK" / "TIDAK TERDAFTAR" prominent display

### 👥 Tab 3: Komunitas (Community)
- Live alert feed (refreshes every 30s)
- Filter by scam type (Hoax/Penipuan/Phishing/Pinjol)
- 3-step report submission modal
- Auto-alert when ≥100 reports in same city within 1h
- ntfy.sh push to affected city users
- Statistics: active alerts, total reports, affected cities

### 📚 Tab 4: Belajar (Learn)
- 5 gamified literacy lessons in Bahasa Gaul
- Mini-quiz with instant feedback + haptics
- Guard Points system (+10 per lesson, +50 report, +100 first in city)
- Badges: Penjaga Baru, Detektif Digital, Jenderal Komunitas, etc.
- Anonymous city-level leaderboard

---

## 🏗️ Project Structure

```
guardguard/
├── backend/                 # Node.js + Express AI gateway
│   ├── src/
│   │   ├── routes/
│   │   │   ├── scan.ts      # POST /scan
│   │   │   ├── pinjol.ts    # GET  /pinjol/check
│   │   │   └── reports.ts   # POST /reports, GET /reports/alerts
│   │   ├── services/
│   │   │   ├── llm.ts       # OpenRouter via LangChain
│   │   │   ├── vision.ts    # Screenshot OCR (multimodal)
│   │   │   ├── ojk.ts       # OJK whitelist + Kominfo blocklist
│   │   │   └── embeddings.ts # Semantic hoax similarity search
│   │   ├── chains/
│   │   │   ├── hoaxChain.ts # Embed → search → analyze
│   │   │   └── pinjolChain.ts # OJK + Kominfo + AI
│   │   └── index.ts
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── mobile/                  # React Native + Expo
│   ├── app/
│   │   ├── _layout.tsx
│   │   ├── (tabs)/
│   │   │   ├── index.tsx    # Periksa
│   │   │   ├── scanner.tsx  # Scanner
│   │   │   ├── komunitas.tsx # Komunitas
│   │   │   └── belajar.tsx  # Belajar
│   │   └── check/[id].tsx
│   ├── components/
│   │   ├── VerdictCard.tsx
│   │   ├── DebunkCard.tsx
│   │   ├── AlertCard.tsx
│   │   └── LessonCard.tsx
│   ├── services/
│   │   ├── api.ts
│   │   └── share.ts
│   ├── stores/
│   │   ├── scan.ts
│   │   ├── auth.ts
│   │   └── gamification.ts
│   └── constants/Colors.ts
├── supabase/
│   └── migrations/001_initial.sql
└── docker-compose.yml
```

---

## 🤖 AI Architecture

```
User Input (text/image)
       │
       ▼
  [Mobile App]
       │ POST /scan
       ▼
  [Express API]
       │
   ┌───┴───────────────────┐
   │                       │
   ▼                       ▼
embeddings.ts           vision.ts
(similarity search)   (OCR if image)
   │                       │
   └──────────┬────────────┘
              │ context + text
              ▼
           llm.ts
    (OpenRouter / Gemma 4)
              │
              ▼
    StructuredOutputParser
              │
              ▼
       VerdictResult {
         verdict: AMAN|MENCURIGAKAN|HOAX
         confidence: 0-100
         alasan: string[]
         ringkasan_debunk: string
         kategori: string
       }
```

---

## 🔐 Security & Privacy

- **No raw content stored** — only SHA-256 hashes of scans
- **Anonymous analytics** — city-level only, no personal data
- All secrets in `.env` files only (never committed to git)
- Supabase RLS policies enforce row-level access control
- OpenRouter API key validated on every request

---

## 📊 API Reference

### POST /scan
```json
// Text scan
{ "content": "Selamat! Kamu menang undian Rp 500 juta..." }

// Image scan — multipart/form-data with "image" field

// Response
{
  "id": "uuid",
  "verdict": "HOAX",
  "confidence": 95,
  "alasan": ["Pola undian palsu", "Tidak ada lembaga resmi", "Meminta kontak lebih lanjut"],
  "ringkasan_debunk": "Pemerintah dan bank tidak pernah memberikan hadiah melalui SMS/WA.",
  "kategori": "penipuan",
  "model_used": "google/gemma-4-31b-it:free",
  "similar_hoaxes_found": 2,
  "scan_type": "text",
  "duration_ms": 2340
}
```

### GET /pinjol/check?q=<name>&type=entity|url
```json
{
  "input": "KreditCepat",
  "input_type": "entity",
  "ojk": { "terdaftar": false },
  "kominfo": { "blocked": false },
  "ai_analysis": { "suspicious": true, "reason": "...", "confidence": 78 },
  "verdict": "TIDAK_TERDAFTAR",
  "verdict_label": "❌ Tidak Terdaftar OJK",
  "verdict_color": "red"
}
```

### POST /reports
```json
{ "jenis_penipuan": "phishing", "deskripsi": "...", "kota": "Jakarta" }
```

---

## 🚀 Deployment

### Backend — Railway / Render / Fly.io
```bash
# Set environment variables in dashboard, then:
docker build -t guardguard-api ./backend
docker run -p 3000:3000 guardguard-api
```

### Mobile — Expo EAS Build
```bash
npm install -g eas-cli
eas build --platform android --profile preview
```

---

## 📝 License

MIT — Open source for the benefit of Indonesian digital literacy.

---

*GuardGuard — Lindungi diri dan komunitas dari hoax & penipuan digital.* 🛡️
