"""
SAGE LangGraph Pipeline
=======================
Stateful, cyclical reasoning pipeline.
9 agents, each adding to state, building toward an executive briefing.
"""

from typing import TypedDict, Optional, Annotated
from operator import add
import json
import os
import asyncio
import time
from datetime import datetime
from pathlib import Path

# Load .env BEFORE anything reads env vars
from dotenv import load_dotenv
load_dotenv(Path(__file__).parent.parent / ".env", override=True)

try:
    from langgraph.graph import StateGraph, END
    from langgraph.checkpoint.memory import MemorySaver
    LANGGRAPH_AVAILABLE = True
except ImportError:
    LANGGRAPH_AVAILABLE = False

try:
    from langchain_openai import ChatOpenAI
    from langchain_core.messages import HumanMessage, SystemMessage
    LANGCHAIN_AVAILABLE = True
except ImportError as _e:
    LANGCHAIN_AVAILABLE = False
    print(f"⚠  LangChain import failed: {_e}")

from .memory_layer import sage_memory
from .graph_rag import business_graph


class SAGEState(TypedDict):
    client_id: str
    query_type: str
    query_context: str
    entity_focus: Optional[str]
    community_summaries: list[dict]
    anomaly_nodes: list[dict]
    causal_chains: list[dict]
    relevant_memories: list[dict]
    relevant_lessons: list[dict]
    reasoning_steps: Annotated[list[dict], add]
    hypothesis: Optional[str]
    confidence: float
    loop_count: int
    max_loops: int
    anomalies: list[dict]
    patterns: list[dict]
    suppression_flags: list[str]
    recommended_actions: list[dict]
    context_briefing: Optional[dict]
    llm_narration: Optional[str]
    processing_ms: int


# ── LLM Init ──────────────────────────────────────────────────────────────────
llm = None
llm_sonnet = None

if LANGCHAIN_AVAILABLE:
    api_key = os.environ.get("OPENAI_API_KEY", "")
    if api_key and not api_key.startswith("your_"):
        try:
            llm = ChatOpenAI(model="gpt-4o-mini", api_key=api_key,
                             max_tokens=800, temperature=0.3)
            llm_sonnet = ChatOpenAI(model="gpt-4o", api_key=api_key,
                                    max_tokens=1200, temperature=0.3)
            print(f"✓ OpenAI LLM initialized (key: {api_key[:12]}...)")
        except Exception as e:
            print(f"⚠  OpenAI init failed: {e}")
    else:
        print(f"⚠  OPENAI_API_KEY not set correctly in sage-engine/.env")


def _call_llm(messages: list, fallback: str) -> str:
    """Safely call LLM, return fallback string on any error."""
    if not llm:
        return fallback
    try:
        resp = llm.invoke(messages)
        return resp.content
    except Exception as e:
        print(f"  ⚠  LLM call failed: {e}")
        return fallback


def _call_llm_sonnet(messages: list, fallback: str) -> str:
    """Safely call GPT-4o, return fallback on error."""
    if not llm_sonnet:
        return fallback
    try:
        resp = llm_sonnet.invoke(messages)
        return resp.content
    except Exception as e:
        print(f"  ⚠  GPT-4o call failed: {e}")
        return fallback


# ── Agent 1: Data Trust ────────────────────────────────────────────────────────
def data_trust_agent(state: SAGEState) -> dict:
    stats = business_graph.get_graph_stats()
    issues = []
    findings = []

    if stats["total_nodes"] == 0:
        issues.append("NO_DATA: Graph is empty — please ingest CSV files first")
    elif stats["total_nodes"] < 5:
        issues.append(f"LOW_DATA: Only {stats['total_nodes']} entities in graph")
    else:
        findings.append(f"✓ Graph loaded: {stats['total_nodes']} entities, {stats['total_edges']} relationships")

    if stats.get("node_types"):
        for ntype, count in stats["node_types"].items():
            findings.append(f"  {ntype}: {count} nodes")

    if stats.get("communities", 0) > 0:
        findings.append(f"✓ {stats['communities']} business clusters detected")

    if stats.get("anomaly_nodes", 0) > 0:
        findings.append(f"⚠  {stats['anomaly_nodes']} high-risk entities flagged")

    penalty = len(issues) * 0.15
    return {
        "reasoning_steps": [{
            "agent": "DataTrust",
            "gap": 1,
            "status": "WARN" if issues else "PASS",
            "findings": issues + findings,
            "confidence_impact": -penalty,
            "timestamp": datetime.utcnow().isoformat()
        }],
        "confidence": max(0.1, 1.0 - penalty),
        "suppression_flags": issues
    }


# ── Agent 2: Memory Recall ─────────────────────────────────────────────────────
def memory_recall_agent(state: SAGEState) -> dict:
    memories = []
    lessons = sage_memory.get_relevant_lessons(state["query_context"], state["client_id"], limit=5)

    if state.get("entity_focus") and state["entity_focus"] in business_graph.G.nodes:
        entity_type = business_graph.G.nodes[state["entity_focus"]].get("type", "Unknown")
        memories = sage_memory.recall(
            state["entity_focus"], entity_type,
            state["query_context"], state["client_id"], limit=8
        )

    findings = [
        f"Memory store: {len(memories)} entity observations recalled",
        f"Lesson book: {len(lessons)} relevant lessons found",
    ]
    for l in lessons[:2]:
        findings.append(f"  Lesson [{l['lesson_type']}]: {l['lesson'][:100]}")

    return {
        "reasoning_steps": [{
            "agent": "MemoryRecall",
            "gap": 1,
            "status": "PASS",
            "findings": findings,
            "confidence_impact": 0.05 if lessons else 0,
            "timestamp": datetime.utcnow().isoformat()
        }],
        "relevant_memories": memories,
        "relevant_lessons": lessons
    }


# ── Agent 3: Graph Analysis ────────────────────────────────────────────────────
def graph_analysis_agent(state: SAGEState) -> dict:
    communities = business_graph.get_community_for_query(state["query_context"])
    # Use lower threshold to catch more anomalies
    anomalies = business_graph.get_anomaly_nodes(risk_threshold=0.3)

    causal_chains = []
    if state.get("entity_focus"):
        causal_chains = business_graph.causal_trace(state["entity_focus"], hops=3)

    total_rev = sum(c.get("total_revenue_value", 0) for c in communities)
    total_waste = sum(abs(c.get("total_waste_value", 0)) for c in communities)
    waste_pct = (total_waste / max(total_rev, 1)) * 100

    findings = [
        f"Analyzed {len(communities)} business clusters",
        f"Revenue tracked: ₹{total_rev:,.0f}",
        f"Waste tracked: ₹{total_waste:,.0f} ({waste_pct:.1f}% of revenue)",
        f"Risk entities found: {len(anomalies)} (risk threshold: 0.3)",
    ]

    for c in communities[:3]:
        rev = c.get("total_revenue_value", 0)
        wst = abs(c.get("total_waste_value", 0))
        findings.append(
            f"  Cluster {c['community_id']}: {c['dominant_pattern']} "
            f"({c['size']} nodes, ₹{rev:,.0f} rev, {len(c.get('high_risk_entities', []))} risks)"
        )

    if anomalies:
        findings.append(f"Top risk: {anomalies[0]['entity_id']} "
                        f"(score: {anomalies[0]['risk_score']:.2f}, type: {anomalies[0]['entity_type']})")

    return {
        "reasoning_steps": [{
            "agent": "GraphAnalysis",
            "gap": 3,
            "status": "WARN" if anomalies else "PASS",
            "findings": findings,
            "confidence_impact": 0.1,
            "timestamp": datetime.utcnow().isoformat()
        }],
        "community_summaries": communities,
        "anomaly_nodes": anomalies[:20],
        "causal_chains": causal_chains
    }


# ── Agent 4: Hypothesis ────────────────────────────────────────────────────────
def hypothesis_agent(state: SAGEState) -> dict:
    communities = state.get("community_summaries", [])
    anomalies = state.get("anomaly_nodes", [])

    total_rev = sum(c.get("total_revenue_value", 0) for c in communities)
    total_waste = sum(abs(c.get("total_waste_value", 0)) for c in communities)
    waste_pct = (total_waste / max(total_rev, 1)) * 100

    # Build a strong default hypothesis from data
    if anomalies:
        top = anomalies[0]
        default_hyp = (
            f"Critical: {top['entity_id']} ({top['entity_type']}) has risk score "
            f"{top['risk_score']:.0%}. {len(anomalies)} total risk entities across "
            f"{len(communities)} clusters. Waste at {waste_pct:.1f}% of revenue."
        )
    else:
        default_hyp = (
            f"Business operating across {len(communities)} clusters with ₹{total_rev:,.0f} "
            f"tracked revenue. Waste ratio: {waste_pct:.1f}%. No critical anomalies detected — "
            f"focus on optimization opportunities."
        )

    result = {
        "hypothesis": default_hyp,
        "confidence": 0.7,
        "key_entities": [a["entity_id"] for a in anomalies[:5]]
    }

    # Call LLM for richer hypothesis
    print(f"  → [HypothesisAgent] Calling GPT-4o-mini... (llm={'ready' if llm else 'NOT READY'})")
    
    prompt = f"""You are SAGE, an F&B business intelligence engine. Analyze this graph data.

QUERY: {state.get('query_context', 'anomaly scan')}

BUSINESS CLUSTERS ({len(communities)} total):
{json.dumps([{
    'id': c['community_id'],
    'size': c['size'],
    'pattern': c['dominant_pattern'],
    'risk': c['risk_level'],
    'revenue': c.get('total_revenue_value', 0),
    'waste': abs(c.get('total_waste_value', 0)),
    'node_types': c.get('node_types', {}),
    'high_risk_count': len(c.get('high_risk_entities', []))
} for c in communities[:5]], indent=2)}

HIGH-RISK ENTITIES ({len(anomalies)} found):
{json.dumps([{
    'id': a['entity_id'],
    'type': a['entity_type'],
    'risk': round(a['risk_score'], 2),
    'props': a.get('properties', {})
} for a in anomalies[:8]], indent=2)}

MEMORY LESSONS APPLIED:
{json.dumps([l.get('lesson', '')[:100] for l in state.get('relevant_lessons', [])[:3]], indent=2)}

Write a 2-3 sentence business hypothesis. Be specific with entity names, numbers, and ₹ values.
Identify the #1 risk or opportunity.

Respond ONLY as JSON: {{"hypothesis": "...", "confidence": 0.0-1.0, "key_entities": ["id1", "id2"]}}"""

    raw = _call_llm([HumanMessage(content=prompt)],
                    fallback=json.dumps(result))
    print(f"  → [HypothesisAgent] Response: {raw[:120]}...")

    try:
        parsed = json.loads(raw.replace("```json", "").replace("```", "").strip())
        result = parsed
    except Exception as e:
        print(f"  ⚠  Hypothesis parse error: {e}")

    return {
        "reasoning_steps": [{
            "agent": "HypothesisFormation",
            "gap": 3,
            "status": "PASS",
            "findings": [
                f"Hypothesis: {result.get('hypothesis', '')[:120]}",
                f"Confidence: {result.get('confidence', 0.7):.0%}",
                f"Key entities: {', '.join(result.get('key_entities', [])[:3]) or 'none flagged'}"
            ],
            "confidence_impact": 0,
            "timestamp": datetime.utcnow().isoformat()
        }],
        "hypothesis": result.get("hypothesis", default_hyp),
        "confidence": (state["confidence"] + result.get("confidence", 0.7)) / 2
    }


# ── Agent 5: Intent Validation ────────────────────────────────────────────────
def intent_validation_agent(state: SAGEState) -> dict:
    flags = []
    if state["confidence"] < 0.4:
        flags.append(f"LOW_CONFIDENCE: {state['confidence']:.0%} — monitor only")
    if not state.get("community_summaries"):
        flags.append("NO_GRAPH_DATA: Ingest data before running analysis")

    return {
        "reasoning_steps": [{
            "agent": "IntentValidation",
            "gap": 4,
            "status": "WARN" if flags else "PASS",
            "findings": flags or ["✓ Analysis validated — safe to proceed"],
            "confidence_impact": -0.05 * len(flags),
            "timestamp": datetime.utcnow().isoformat()
        }],
        "suppression_flags": state.get("suppression_flags", []) + flags,
        "confidence": max(0.1, state["confidence"] - 0.05 * len(flags))
    }


# ── Agent 6: Pattern Detector ─────────────────────────────────────────────────
def pattern_detector_agent(state: SAGEState) -> dict:
    patterns = []
    communities = state.get("community_summaries", [])
    anomalies = state.get("anomaly_nodes", [])

    # Detect wastage patterns
    for c in communities:
        rev = c.get("total_revenue_value", 0)
        wst = abs(c.get("total_waste_value", 0))
        wtr = wst / max(rev, 1)
        if wst > 1000 and wtr > 0.05:
            patterns.append({
                "pattern": "HIGH_WASTAGE",
                "label": f"Wastage at {wtr:.1%} of revenue in Cluster {c['community_id']}",
                "confidence": min(0.5 + wtr, 0.99),
                "evidence": f"₹{wst:,.0f} waste vs ₹{rev:,.0f} revenue",
                "community_id": c["community_id"],
                "status": "TRIGGERED"
            })

    # Detect exception patterns
    for c in communities:
        exc_count = c.get("node_types", {}).get("Exception", 0)
        if exc_count >= 2:
            patterns.append({
                "pattern": "EXCEPTION_CLUSTER",
                "label": f"Exception cluster in Cluster {c['community_id']}: {exc_count} exceptions",
                "confidence": 0.85,
                "evidence": f"{exc_count} exception nodes clustered together",
                "community_id": c["community_id"],
                "status": "TRIGGERED"
            })

    # Detect high risk SKU concentration
    sku_risks = [a for a in anomalies if a["entity_type"] == "SKU"]
    if len(sku_risks) >= 3:
        patterns.append({
            "pattern": "SKU_RISK_CLUSTER",
            "label": f"{len(sku_risks)} SKUs at elevated risk",
            "confidence": 0.88,
            "evidence": f"Top: {', '.join(a['entity_id'] for a in sku_risks[:3])}",
            "status": "TRIGGERED"
        })

    # LLM-enhanced pattern detection if we have data
    if communities and llm:
        print(f"  → [PatternDetector] Checking for additional patterns...")
        prompt = f"""You are SAGE pattern detector. Review business clusters for F&B patterns.

CLUSTERS: {json.dumps([{
    'id': c['community_id'], 'pattern': c['dominant_pattern'],
    'revenue': c.get('total_revenue_value',0),
    'waste': abs(c.get('total_waste_value',0)),
    'nodes': c.get('node_types',{})
} for c in communities], indent=2)}

ALREADY DETECTED: {[p['pattern'] for p in patterns]}

List any additional business patterns you see (discount abuse, stockout risk, supplier issues, etc).
Be concise. Return JSON array: [{{"pattern": "NAME", "label": "description", "evidence": "data point", "confidence": 0.0-1.0}}]
If nothing new, return []"""
        
        raw = _call_llm([HumanMessage(content=prompt)], fallback="[]")
        try:
            extra = json.loads(raw.replace("```json","").replace("```","").strip())
            if isinstance(extra, list):
                for p in extra[:3]:
                    p["status"] = "DETECTED"
                    patterns.append(p)
        except Exception:
            pass

    findings = [f"Detected {len(patterns)} patterns"]
    for p in patterns:
        findings.append(f"  [{p.get('status','?')}] {p.get('label', p.get('pattern','?'))} "
                        f"(conf: {p.get('confidence',0):.0%})")

    return {
        "reasoning_steps": [{
            "agent": "PatternDetector",
            "gap": 5,
            "status": "WARN" if patterns else "PASS",
            "findings": findings,
            "confidence_impact": 0.05,
            "timestamp": datetime.utcnow().isoformat()
        }],
        "patterns": patterns
    }


# ── Agent 7: Action Generator ─────────────────────────────────────────────────
def action_generator_agent(state: SAGEState) -> dict:
    actions = []
    anomalies = state.get("anomaly_nodes", [])
    patterns = state.get("patterns", [])
    communities = state.get("community_summaries", [])

    # Actions from anomalies
    for a in anomalies[:6]:
        eid = a["entity_id"]
        etype = a["entity_type"]
        props = a.get("properties", {})
        risk = a["risk_score"]

        if etype == "SKU":
            shelf = props.get("shelf_pct", 100)
            cost = props.get("cost", 0)
            status = props.get("status", "")
            if float(shelf) < 15 or status.upper() in ["CRITICAL", "EXPIRED"]:
                actions.append({
                    "action": f"URGENT MARKDOWN: {eid} — shelf at {shelf}%, apply 40% discount immediately",
                    "entity": eid, "priority": "CRITICAL",
                    "estimated_recovery": f"Save ~60% of ₹{cost:.0f} unit cost vs full writeoff",
                    "evidence": f"Risk score {risk:.0%}, shelf life {shelf}%"
                })
            elif props.get("is_damaged"):
                actions.append({
                    "action": f"ISOLATE & AUDIT: {eid} flagged as damaged — remove from active stock",
                    "entity": eid, "priority": "HIGH",
                    "estimated_recovery": "Prevent cross-contamination and customer complaints",
                    "evidence": f"Damage flag on SKU, risk {risk:.0%}"
                })
            else:
                actions.append({
                    "action": f"MONITOR: {eid} elevated risk ({risk:.0%}) — review stock rotation",
                    "entity": eid, "priority": "MEDIUM",
                    "estimated_recovery": "Early intervention prevents writeoff",
                    "evidence": f"Risk score {risk:.0%}"
                })

    # Actions from patterns
    for p in patterns:
        if p["pattern"] == "HIGH_WASTAGE":
            actions.append({
                "action": f"PROCUREMENT REVIEW: {p['label']} — audit order quantities and lead times",
                "entity": f"cluster_{p.get('community_id', '?')}",
                "priority": "CRITICAL",
                "estimated_recovery": p.get("evidence", "Significant waste reduction possible"),
                "evidence": p.get("evidence", "")
            })
        elif p["pattern"] == "EXCEPTION_CLUSTER":
            actions.append({
                "action": f"OPS REVIEW: {p['label']} — investigate root cause and assign ownership",
                "entity": f"cluster_{p.get('community_id', '?')}",
                "priority": "HIGH",
                "estimated_recovery": "Exception reduction by 40-60% with targeted fixes",
                "evidence": p.get("evidence", "")
            })
        elif p["pattern"] == "SKU_RISK_CLUSTER":
            actions.append({
                "action": f"BATCH AUDIT: {p['label']} — run expiry check across all flagged SKUs",
                "entity": "sku_batch_risk",
                "priority": "HIGH",
                "estimated_recovery": "Prevent cascade spoilage and margin erosion",
                "evidence": p.get("evidence", "")
            })

    # If no specific actions, generate from community insight
    if not actions and communities:
        best = max(communities, key=lambda c: c.get("total_revenue_value", 0))
        actions.append({
            "action": f"OPPORTUNITY: Cluster {best['community_id']} has highest revenue — prioritize stock reliability",
            "entity": f"cluster_{best['community_id']}",
            "priority": "MEDIUM",
            "estimated_recovery": f"Protect ₹{best.get('total_revenue_value',0):,.0f} revenue base",
            "evidence": f"Top revenue cluster: {best.get('dominant_pattern','')}"
        })

    findings = [f"Generated {len(actions)} actionable recommendations"]
    for a in actions[:4]:
        findings.append(f"  [{a['priority']}] {a['action'][:80]}")

    return {
        "reasoning_steps": [{
            "agent": "ActionGenerator",
            "gap": 5,
            "status": "PASS",
            "findings": findings,
            "confidence_impact": 0,
            "timestamp": datetime.utcnow().isoformat()
        }],
        "recommended_actions": actions
    }


# ── Agent 8: Briefing Builder ─────────────────────────────────────────────────
def briefing_builder_agent(state: SAGEState) -> dict:
    briefing = {
        "briefing_id": f"BRF_{int(time.time())}",
        "query_type": state["query_type"],
        "hypothesis": state.get("hypothesis", ""),
        "confidence": round(state["confidence"], 3),
        "graph_evidence": {
            "communities_analyzed": len(state.get("community_summaries", [])),
            "anomalies_found": len(state.get("anomaly_nodes", [])),
            "causal_chains": len(state.get("causal_chains", [])),
            "top_communities": state.get("community_summaries", [])[:3]
        },
        "memory_evidence": {
            "memories_recalled": len(state.get("relevant_memories", [])),
            "lessons_applied": len(state.get("relevant_lessons", [])),
            "top_lessons": [l.get("lesson", "")[:100] for l in state.get("relevant_lessons", [])[:3]]
        },
        "anomalies": state.get("anomaly_nodes", [])[:10],
        "patterns": state.get("patterns", []),
        "reasoning_chain": state.get("reasoning_steps", []),
        "suppression_flags": state.get("suppression_flags", []),
        "recommended_actions": state.get("recommended_actions", []),
        "loop_count": state["loop_count"],
        "generated_at": datetime.utcnow().isoformat(),
        "sage_version": "2.0"
    }

    return {
        "reasoning_steps": [{
            "agent": "BriefingBuilder",
            "gap": 6,
            "status": "PASS",
            "findings": [
                "✓ ContextBriefing assembled",
                f"  Confidence: {state['confidence']:.0%}",
                f"  Anomalies: {len(state.get('anomaly_nodes',[]))}, Patterns: {len(state.get('patterns',[]))}, Actions: {len(state.get('recommended_actions',[]))}",
                "  Ready for LLM executive narration"
            ],
            "confidence_impact": 0,
            "timestamp": datetime.utcnow().isoformat()
        }],
        "context_briefing": briefing
    }


# ── Agent 9: Lesson Writer ────────────────────────────────────────────────────
def lesson_writer_agent(state: SAGEState) -> dict:
    key_entities = [a["entity_id"] for a in state.get("anomaly_nodes", [])[:5]]

    if state.get("hypothesis") and state["confidence"] > 0.5:
        communities = state.get("community_summaries", [])
        total_rev = sum(c.get("total_revenue_value", 0) for c in communities)
        
        lesson_text = (
            f"{state['hypothesis']} "
            f"[{len(state.get('anomaly_nodes',[]))} anomalies, "
            f"{len(state.get('patterns',[]))} patterns, "
            f"₹{total_rev:,.0f} revenue tracked, "
            f"conf: {state['confidence']:.0%}]"
        )

        sage_memory.write_lesson(
            lesson_text,
            source_entities=key_entities,
            lesson_type="pattern_confirmed" if state.get("patterns") else "causal_discovery",
            impact=f"₹{total_rev:,.0f} business context",
            client_id=state["client_id"]
        )

        for entity_id in key_entities[:3]:
            ntype = business_graph.G.nodes.get(entity_id, {}).get("type", "Unknown")
            risk = next(
                (a["risk_score"] for a in state.get("anomaly_nodes", [])
                 if a["entity_id"] == entity_id), 0
            )
            sage_memory.observe(
                entity_id, ntype,
                f"Flagged in {state['query_type']} analysis. Risk: {risk:.2f}.",
                context={"query_type": state["query_type"], "confidence": state["confidence"]},
                confidence=state["confidence"],
                client_id=state["client_id"]
            )

    return {
        "reasoning_steps": [{
            "agent": "LessonWriter",
            "gap": 6,
            "status": "PASS",
            "findings": [
                f"✓ Lesson written to SAGE memory",
                f"  Entities recorded: {len(key_entities)}",
                f"  Total lessons in book: {len(sage_memory.lesson_book)}"
            ],
            "confidence_impact": 0,
            "timestamp": datetime.utcnow().isoformat()
        }]
    }


# ── Pipeline Runner ───────────────────────────────────────────────────────────
AGENT_SEQUENCE = [
    ("DataTrust",        data_trust_agent),
    ("MemoryRecall",     memory_recall_agent),
    ("GraphAnalysis",    graph_analysis_agent),
    ("Hypothesis",       hypothesis_agent),
    ("IntentValidation", intent_validation_agent),
    ("PatternDetector",  pattern_detector_agent),
    ("ActionGenerator",  action_generator_agent),
    ("BriefingBuilder",  briefing_builder_agent),
    ("LessonWriter",     lesson_writer_agent),
]


async def run_sage_pipeline(initial_state: SAGEState) -> SAGEState:
    """Run full SAGE pipeline in a thread pool so LLM calls don't block event loop."""
    def _run_sync():
        state = dict(initial_state)
        for name, agent_fn in AGENT_SEQUENCE:
            print(f"\n[SAGE] Running agent: {name}")
            try:
                update = agent_fn(state)
                for k, v in update.items():
                    if k == "reasoning_steps":
                        state["reasoning_steps"] = state.get("reasoning_steps", []) + v
                    else:
                        state[k] = v
            except Exception as e:
                print(f"  ⚠  Agent {name} failed: {e}")
        return state

    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, _run_sync)


async def run_sage_pipeline_streaming(initial_state: SAGEState):
    """Generator version for SSE streaming — yields events as agents complete."""
    state = dict(initial_state)

    for name, agent_fn in AGENT_SEQUENCE:
        yield {"type": "agent_start", "agent": name}
        print(f"\n[SAGE] Streaming agent: {name}")
        try:
            # Run sync agent in thread pool so LLM calls don't block
            loop = asyncio.get_event_loop()
            update = await loop.run_in_executor(None, agent_fn, state)
            
            steps = update.get("reasoning_steps", [])
            for k, v in update.items():
                if k == "reasoning_steps":
                    state["reasoning_steps"] = state.get("reasoning_steps", []) + v
                else:
                    state[k] = v

            for step in steps:
                yield {"type": "step", "step": step}

        except Exception as e:
            print(f"  ⚠  Agent {name} failed: {e}")
            yield {"type": "step", "step": {
                "agent": name, "gap": 0, "status": "FAIL",
                "findings": [f"Agent error: {str(e)}"],
                "confidence_impact": 0,
                "timestamp": datetime.utcnow().isoformat()
            }}

    yield {"type": "briefing", "briefing": state.get("context_briefing", {})}
    yield {"type": "state", "state": state}
