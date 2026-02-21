"""
KORAVO SAGE Engine
==================
FastAPI microservice for the SAGE intelligence layer.
No Docker required - runs entirely in-memory!

Endpoints:
- POST /ingest: Ingest CSV data and build business graph
- POST /reason: Run full SAGE reasoning cycle
- GET /reason/stream/{client_id}: SSE stream of reasoning steps
- GET /graph/*: Graph statistics and visualization data
- GET /memory/*: Entity memory and lesson retrieval
"""

import os
from pathlib import Path

# Load environment variables from .env file
from dotenv import load_dotenv
env_path = Path(__file__).parent / ".env"
load_dotenv(env_path)

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import pandas as pd
import json
import time
import uuid
import asyncio

from sage.lang_graph_pipeline import (
    run_sage_pipeline, run_sage_pipeline_streaming, SAGEState, llm_sonnet
)
from sage.graph_rag import business_graph
from sage.memory_layer import sage_memory

app = FastAPI(
    title="KORAVO SAGE Engine",
    version="2.0.0",
    description="Stateful Adaptive Graph Engine for F&B Intelligence"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class IngestPayload(BaseModel):
    client_id: str
    inventory_rows: list[dict] = []
    sales_rows: list[dict] = []
    financial_rows: list[dict] = []
    exceptions_rows: list[dict] = []


class ReasoningRequest(BaseModel):
    client_id: str
    query_type: str = "anomaly_scan"
    query_context: str = "Find all anomalies and risks in the business"
    entity_focus: Optional[str] = None
    max_loops: int = 2


@app.get("/health")
async def health():
    """Health check endpoint"""
    return {
        "status": "ok",
        "version": "2.0.0",
        "sage": "LIVE",
        "graph_nodes": business_graph.G.number_of_nodes(),
        "lessons_count": len(sage_memory.lesson_book)
    }


@app.post("/ingest")
async def ingest(payload: IngestPayload):
    """Ingest data and rebuild business graph"""
    t0 = time.time()

    def to_df(rows, cols=None):
        if not rows:
            return pd.DataFrame(columns=cols or [])
        return pd.DataFrame(rows)

    stats = business_graph.build_from_dataframes(
        inventory_df=to_df(payload.inventory_rows),
        sales_df=to_df(payload.sales_rows),
        financial_df=to_df(payload.financial_rows),
        exceptions_df=to_df(payload.exceptions_rows)
    )

    return {
        "status": "success",
        "graph_stats": stats,
        "processing_ms": int((time.time() - t0) * 1000)
    }


@app.post("/reason")
async def reason(req: ReasoningRequest):
    """Run full SAGE reasoning cycle"""
    t0 = time.time()

    initial_state: SAGEState = {
        "client_id": req.client_id,
        "query_type": req.query_type,
        "query_context": req.query_context,
        "entity_focus": req.entity_focus,
        "community_summaries": [],
        "anomaly_nodes": [],
        "causal_chains": [],
        "relevant_memories": [],
        "relevant_lessons": [],
        "reasoning_steps": [],
        "hypothesis": None,
        "confidence": 1.0,
        "loop_count": 0,
        "max_loops": req.max_loops,
        "anomalies": [],
        "patterns": [],
        "suppression_flags": [],
        "recommended_actions": [],
        "context_briefing": None,
        "llm_narration": None,
        "processing_ms": 0
    }

    thread_id = str(uuid.uuid4())
    final_state = await run_sage_pipeline(initial_state)

    briefing = final_state.get("context_briefing", {})
    narration = await narrate_briefing(briefing, final_state)

    return {
        "status": "success",
        "context_briefing": briefing,
        "narration": narration,
        "reasoning_steps": final_state.get("reasoning_steps", []),
        "confidence": final_state.get("confidence", 0),
        "processing_ms": int((time.time() - t0) * 1000),
        "thread_id": thread_id
    }


@app.get("/reason/stream/{client_id}")
async def reason_stream(client_id: str, query_context: str = "Find all anomalies and risks"):
    """Server-sent events stream of reasoning steps — uses thread pool for LLM calls"""

    async def event_generator():
        initial_state: SAGEState = {
            "client_id": client_id,
            "query_type": "anomaly_scan",
            "query_context": query_context,
            "entity_focus": None,
            "community_summaries": [],
            "anomaly_nodes": [],
            "causal_chains": [],
            "relevant_memories": [],
            "relevant_lessons": [],
            "reasoning_steps": [],
            "hypothesis": None,
            "confidence": 1.0,
            "loop_count": 0,
            "max_loops": 2,
            "anomalies": [],
            "patterns": [],
            "suppression_flags": [],
            "recommended_actions": [],
            "context_briefing": None,
            "llm_narration": None,
            "processing_ms": 0
        }

        final_state = {}

        async for event in run_sage_pipeline_streaming(initial_state):
            if event["type"] == "state":
                final_state = event.get("state", {})
                continue
            yield f"data: {json.dumps(event)}\n\n"

        # Generate narration from final state
        briefing = final_state.get("context_briefing", {})
        narration = await narrate_briefing(briefing, final_state)
        yield f"data: {json.dumps({'type': 'narration', 'narration': narration})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@app.get("/graph/stats")
async def graph_stats():
    """Get current graph statistics"""
    return business_graph.get_graph_stats()


@app.get("/graph/visualization")
async def graph_visualization():
    """Get graph data for Sigma.js visualization"""
    return business_graph.export_for_visualization()


@app.get("/graph/communities")
async def graph_communities():
    """Get all community summaries"""
    return {"communities": list(business_graph.community_summaries.values())}


@app.get("/graph/anomalies")
async def graph_anomalies(threshold: float = 0.5):
    """Get anomaly nodes above threshold"""
    return {"anomalies": business_graph.get_anomaly_nodes(threshold)}


@app.get("/graph/causal/{entity_id}")
async def graph_causal_trace(entity_id: str, hops: int = 3):
    """Get causal chain for an entity"""
    return {"causal_chain": business_graph.causal_trace(entity_id, hops)}


@app.get("/memory/entity/{client_id}/{entity_id}")
async def entity_memory(client_id: str, entity_id: str):
    """Get complete memory profile for an entity"""
    entity_type = "Unknown"
    if entity_id in business_graph.G.nodes:
        entity_type = business_graph.G.nodes[entity_id].get("type", "Unknown")
    return sage_memory.get_entity_summary(entity_id, entity_type, client_id)


@app.get("/memory/notebook/{client_id}")
async def business_notebook(client_id: str, hours: int = 24):
    """Get SAGE's business notebook"""
    return {
        "notes": sage_memory.get_business_notebook(client_id, hours),
        "lessons": sage_memory.lesson_book[-20:],
        "total_lessons": len(sage_memory.lesson_book)
    }


@app.get("/memory/lessons/{client_id}")
async def get_lessons(client_id: str, limit: int = 20):
    """Get all lessons for a client"""
    lessons = [l for l in sage_memory.lesson_book if l["client_id"] == client_id]
    return {"lessons": lessons[-limit:], "total": len(lessons)}


NARRATION_SYSTEM = """
You are KORAVO's voice for F&B executives. You receive a ContextBriefing
from SAGE — a graph intelligence system that has already done all the reasoning.

YOUR JOB: Narrate only. Do not reason. Do not add data not in the briefing.

Rules:
1. Write in confident, executive-level language
2. Use F&B business terms: wastage, cover count, GP margin, stock turn, yield, mise en place
3. Lead with the most critical finding
4. Quantify everything you can (numbers, percentages, values)
5. Actions must be specific: who does what, when, where
6. If suppression_flags exist, mention them as caveats
7. Max 200 words

Return JSON:
{
    "headline": "string (max 80 chars)",
    "summary": "string (max 200 words)",
    "impact": "string (quantified)",
    "urgency": "CRITICAL|HIGH|MEDIUM|LOW",
    "actions": ["string", "string", "string"],
    "confidence_rationale": "string (why this confidence level)"
}
"""


async def narrate_briefing(briefing: dict, full_state: dict = {}) -> dict:
    """Generate LLM narration from SAGE ContextBriefing"""
    if not briefing:
        return {
            "headline": "No data available",
            "summary": "Ingest data to begin analysis.",
            "impact": "N/A",
            "urgency": "LOW",
            "actions": [],
            "confidence_rationale": "No graph data"
        }

    # Extract key metrics for fallback
    graph_ev = briefing.get("graph_evidence", {})
    communities = graph_ev.get("top_communities", [])
    total_revenue = sum(c.get("total_revenue_value", 0) for c in communities)
    total_waste = sum(abs(c.get("total_waste_value", 0)) for c in communities)
    anomaly_count = len(briefing.get("anomalies", []))
    pattern_count = len(briefing.get("patterns", []))
    action_count = len(briefing.get("recommended_actions", []))
    
    # Try LLM narration in thread pool
    if llm_sonnet:
        print("→ Generating executive narration with GPT-4o...")
        try:
            from langchain_core.messages import HumanMessage, SystemMessage
            loop = asyncio.get_event_loop()

            def _do_narrate():
                resp = llm_sonnet.invoke([
                    SystemMessage(content=NARRATION_SYSTEM),
                    HumanMessage(content=f"Narrate this SAGE ContextBriefing:\n{json.dumps(briefing, indent=2, default=str)}")
                ])
                return resp.content

            raw = await loop.run_in_executor(None, _do_narrate)
            clean = raw.replace("```json", "").replace("```", "").strip()
            print("→ Narration generated successfully")
            return json.loads(clean)
        except Exception as e:
            print(f"⚠ Narration error: {e}")

    # Fallback narration built from data (no LLM needed)
    hypothesis = briefing.get("hypothesis") or "Analysis complete"

    if anomaly_count > 0:
        urgency = "CRITICAL" if anomaly_count > 5 else "HIGH"
        headline = f"{anomaly_count} Risk Items Detected"
    elif pattern_count > 0:
        urgency = "HIGH"
        headline = f"{pattern_count} Business Patterns Identified"
    elif total_waste > total_revenue * 0.05:
        urgency = "HIGH"
        headline = f"Wastage Alert: {(total_waste/max(total_revenue,1)*100):.1f}% of Revenue"
    else:
        urgency = "MEDIUM"
        headline = "Operations Running Normally"

    summary = (
        hypothesis if len(hypothesis) > 20
        else f"SAGE analyzed {graph_ev.get('communities_analyzed', 0)} business clusters "
             f"tracking ₹{total_revenue:,.0f} in revenue. "
             f"{anomaly_count} anomalies and {pattern_count} patterns detected."
    )

    return {
        "headline": headline[:80],
        "summary": summary,
        "impact": f"₹{total_waste:,.0f} waste tracked, {action_count} recommended actions",
        "urgency": urgency,
        "actions": [a.get("action", "") for a in briefing.get("recommended_actions", [])[:3]],
        "confidence_rationale": f"Based on {graph_ev.get('communities_analyzed', 0)} clusters, {briefing.get('confidence', 0):.0%} confidence"
    }


if __name__ == "__main__":
    import uvicorn
    print("\n" + "="*50)
    print("  KORAVO SAGE Engine v2.0")
    print("  No Docker required!")
    print("="*50)
    print(f"\n→ Server starting at http://localhost:8000")
    print(f"→ Health check: http://localhost:8000/health")
    print(f"\nPress Ctrl+C to stop\n")
    uvicorn.run(app, host="0.0.0.0", port=8000)
