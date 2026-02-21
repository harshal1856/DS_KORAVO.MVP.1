# KORAVO - Quick Start Guide (No Docker Required!)

## What You Need

### 1. Software (you probably have these):
- **Node.js 18+** → Download from https://nodejs.org
- **Python 3.10+** → Download from https://python.org

### 2. API Keys:

**Required:**
- **OpenAI API Key** 
  - Go to: https://platform.openai.com/api-keys
  - Cost: ~$0.002 per analysis

**Optional (for persistent memory):**
- **Qdrant Cloud** (free tier)
  - Go to: https://cloud.qdrant.io
  - Create a free cluster
  - Get URL + API Key from dashboard

---

## Setup Steps

### Step 1: Add your API Key

Open `sage-engine\.env` and add your keys:
```
OPENAI_API_KEY=sk-your-actual-key-here

# Optional: Qdrant Cloud for persistent memory
QDRANT_URL=https://your-cluster.cloud.qdrant.io:6333
QDRANT_API_KEY=your-qdrant-api-key
```

### Step 2: Install & Start SAGE Engine (Python)

Open **PowerShell/Terminal #1**:
```powershell
cd sage-engine
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

You should see:
```
✓ SAGE Memory initialized (in-memory mode - no Docker needed)
INFO:     Uvicorn running on http://0.0.0.0:8000
```

### Step 3: Install & Start Frontend (Next.js)

Open **PowerShell/Terminal #2**:
```powershell
npm install
npm run dev
```

You should see:
```
▲ Next.js 14.2.5
- Local: http://localhost:3000
```

### Step 4: Open the App

Go to: **http://localhost:3000**

---

## How to Use

1. **Upload Data** → Go to "Data Ingest" and drop the sample CSVs from `public/demo-data/`

2. **Run Analysis** → Click "Run Analysis" on the dashboard or go to "SAGE Reasoning"

3. **Explore** → Check Memory, Graph, and Insights pages

---

## Sample Data Files

Ready-to-use test files in `public/demo-data/`:
- `inventory_sample.csv` - SKUs with shelf life
- `sales_sample.csv` - Sales transactions  
- `financial_sample.csv` - Revenue & wastage
- `exceptions_sample.csv` - Operational exceptions

---

## Troubleshooting

**"Cannot connect to SAGE"**
→ Make sure the Python server is running on port 8000

**"Module not found"**
→ Run `pip install -r requirements.txt` again

**"API key invalid"**
→ Check your key at https://platform.openai.com/api-keys

---

## System Requirements

Works on low-end systems:
- i3 processor ✓
- 4GB RAM ✓
- No Docker needed ✓
- No GPU needed ✓
