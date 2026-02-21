# KORAVO v2 — F&B Adaptive Intelligence Platform

**Graph memory. Stateful reasoning. Adaptive intelligence.**

Built for F&B executives who need answers, not approximations.

## Architecture

```
YOUR DATA
    ↓
[SAGE LAYER — the actual intelligence]
├── GraphRAG  → community-level business graph reasoning
├── LangGraph → stateful, cyclical, self-correcting agent loops
├── Mem0      → persistent entity memory · learns · improves
└── DSPy      → compiled reasoning programs
    ↓
[ContextBriefing] — structured, confidence-scored package
    ↓
[LLM of choice] — Claude / GPT — only narrates the briefing
    ↓
INSIGHT CARD → shown to F&B executive
```

## Tech Stack

- **Frontend**: Next.js 14 (App Router) · TypeScript · Tailwind CSS · Framer Motion
- **Charts**: Recharts · Custom D3
- **Graph Viz**: Sigma.js + Graphology
- **SAGE Engine**: Python 3.11 · FastAPI
  - LangGraph 0.2+ (stateful agent orchestration)
  - GraphRAG (community graph reasoning)
  - Mem0 1.0+ (persistent entity memory)
- **LLM**: Anthropic Claude (claude-sonnet-4-6)
- **Vector Store**: Qdrant
- **Database**: Supabase (PostgreSQL)
- **Deploy**: Vercel (frontend) · Railway (SAGE Python)

## Quick Start

### 1. Prerequisites

- Node.js 20+
- Python 3.11+
- Docker (for Qdrant)

### 2. Setup

```bash
# Clone and install frontend
npm install

# Setup Python environment
cd sage-engine
python -m venv venv
source venv/bin/activate  # or `venv\Scripts\activate` on Windows
pip install -r requirements.txt
cd ..

# Copy environment files
cp .env.local.example .env.local
cp sage-engine/.env.example sage-engine/.env

# Edit .env files with your API keys
```

### 3. Start Services

```bash
# Terminal 1: Qdrant vector database
docker run -p 6333:6333 qdrant/qdrant

# Terminal 2: SAGE Engine
cd sage-engine
uvicorn main:app --reload --port 8000

# Terminal 3: Next.js frontend
npm run dev
```

### 4. Verify

```bash
# Check SAGE Engine
curl http://localhost:8000/health
# → {"status":"ok","version":"2.0.0","sage":"LIVE"}

# Open frontend
open http://localhost:3000
```

## Demo Flow

1. **Ingest**: Drop the sample CSV files from `public/demo-data/`
2. **SAGE Page**: Watch reasoning trace run in real-time
3. **Memory**: View entity memory profiles and lessons
4. **Graph**: Explore business communities and anomalies
5. **Insights**: Click guided queries for instant analysis
6. **Reports**: Generate executive PDF briefs

## Environment Variables

### Frontend (.env.local)

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
SAGE_ENGINE_URL=http://localhost:8000
```

### SAGE Engine (sage-engine/.env)

```env
ANTHROPIC_API_KEY=
QDRANT_URL=http://localhost:6333
```

## Deployment

### Vercel (Frontend)

```bash
vercel --prod
```

### Railway (SAGE Engine)

```bash
# Create new Railway project
railway login
railway init

# Deploy
railway up
```

### Environment Setup

1. Add `SAGE_ENGINE_URL` to Vercel environment variables
2. Add `ANTHROPIC_API_KEY` and `QDRANT_URL` to Railway

## Project Structure

```
koravo/
├── app/                    # Next.js App Router
│   ├── (dashboard)/        # Dashboard pages
│   │   ├── page.tsx        # Command HQ
│   │   ├── ingest/         # Data ingestion
│   │   ├── sage/           # SAGE reasoning viewer
│   │   ├── memory/         # Memory browser
│   │   ├── graph/          # Graph explorer
│   │   ├── insights/       # Guided insights
│   │   └── reports/        # PDF reports
│   └── api/                # API routes
├── components/             # React components
│   ├── layout/             # Sidebar, TopBar
│   ├── ui/                 # Card, Badge, Button
│   ├── sage/               # Reasoning components
│   ├── memory/             # Memory components
│   └── ingest/             # Upload components
├── lib/                    # Utilities
├── styles/                 # CSS
├── sage-engine/            # Python SAGE service
│   ├── sage/               # Core modules
│   │   ├── memory_layer.py # Mem0 integration
│   │   ├── graph_rag.py    # GraphRAG
│   │   └── lang_graph_pipeline.py
│   └── main.py             # FastAPI app
└── public/demo-data/       # Sample CSVs
```

## What Makes This 100× Better

| Capability | Raw LLM | KORAVO SAGE |
|------------|---------|-------------|
| Memory across sessions | ❌ None | ✅ Mem0 per entity |
| Business relationships | ❌ None | ✅ GraphRAG communities |
| Self-correction | ❌ One-shot | ✅ LangGraph loops |
| Causal reasoning | ❌ Guesses | ✅ Graph traversal |
| Improves over time | ❌ Resets | ✅ Writes & applies lessons |
| Hallucination risk | High | Low — LLM only narrates |

---

**KORAVO** — Built for F&B executives who need intelligence, not interfaces.
