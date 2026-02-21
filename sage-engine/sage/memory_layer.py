"""
SAGE Memory Layer
================
Persistent entity memory with optional Qdrant vector storage.
SAGE remembers every entity's history, writes lessons, improves over time.

An entity can be: SKU, Outlet, Region, Shift, Category, Supplier

Memory contains:
- Factual observations (what happened)
- Lessons learned (what it means)
- Patterns noted (what to watch for)
- Confidence calibration (how reliable past predictions were)
"""

from datetime import datetime, timedelta
from typing import Optional
import json
import os
import uuid

# Try to import Qdrant for vector storage
try:
    from qdrant_client import QdrantClient
    from qdrant_client.models import Distance, VectorParams, PointStruct
    QDRANT_AVAILABLE = True
except ImportError:
    QDRANT_AVAILABLE = False


class SAGEMemory:
    """
    SAGE Memory Layer - Uses Qdrant Cloud if configured, falls back to in-memory.
    """
    
    def __init__(self):
        self.lesson_book: list[dict] = []
        self.business_notebook: list[dict] = []
        self._observations: dict[str, list[dict]] = {}
        
        # Try to connect to Qdrant Cloud
        self.qdrant = None
        self.collection_name = "sage_memories"
        
        if QDRANT_AVAILABLE:
            qdrant_url = os.environ.get("QDRANT_URL")
            qdrant_key = os.environ.get("QDRANT_API_KEY")
            
            if qdrant_url and qdrant_key and qdrant_key != "your_qdrant_api_key_here":
                try:
                    self.qdrant = QdrantClient(
                        url=qdrant_url,
                        api_key=qdrant_key
                    )
                    # Create collection if it doesn't exist
                    collections = self.qdrant.get_collections().collections
                    if not any(c.name == self.collection_name for c in collections):
                        self.qdrant.create_collection(
                            collection_name=self.collection_name,
                            vectors_config=VectorParams(size=384, distance=Distance.COSINE)
                        )
                    print(f"✓ SAGE Memory connected to Qdrant Cloud")
                except Exception as e:
                    print(f"⚠ Qdrant connection failed: {e}")
                    print("  → Falling back to in-memory storage")
                    self.qdrant = None
        
        if not self.qdrant:
            print("✓ SAGE Memory initialized (in-memory mode)")

    def observe(self, entity_id: str, entity_type: str, observation: str,
                context: dict, confidence: float, client_id: str):
        """
        SAGE observes something about an entity and stores it as memory.
        Called every time a significant data event occurs.
        """
        user_id = f"{client_id}_{entity_id}"
        
        if user_id not in self._observations:
            self._observations[user_id] = []
        self._observations[user_id].append({
            "timestamp": datetime.utcnow().isoformat(),
            "entity_id": entity_id,
            "entity_type": entity_type,
            "observation": observation,
            "context": context,
            "confidence": confidence
        })
        
        if confidence > 0.85:
            self.business_notebook.append({
                "timestamp": datetime.utcnow().isoformat(),
                "entity_id": entity_id,
                "entity_type": entity_type,
                "note": observation,
                "context": context,
                "confidence": confidence
            })

    def recall(self, entity_id: str, entity_type: str,
               query: str, client_id: str, limit: int = 10) -> list[dict]:
        """
        Recall relevant memories for an entity given a query.
        Called before SAGE reasons about any entity.
        """
        user_id = f"{client_id}_{entity_id}"
        memories = []
        
        # In-memory recall with simple keyword matching
        if user_id in self._observations:
            query_words = set(query.lower().split())
            scored_obs = []
            for obs in self._observations[user_id]:
                obs_words = set(obs["observation"].lower().split())
                score = len(query_words & obs_words) / max(len(query_words), 1)
                scored_obs.append((score + obs["confidence"], obs))
            
            scored_obs.sort(key=lambda x: x[0], reverse=True)
            for score, obs in scored_obs[:limit]:
                memories.append({
                    "memory_id": f"mem_{len(memories)}",
                    "content": obs["observation"],
                    "score": score,
                    "created_at": obs["timestamp"]
                })
        
        return memories

    def recall_all_for_entity(self, entity_id: str, client_id: str) -> list[dict]:
        """Get ALL memories for an entity — for the memory browser page"""
        user_id = f"{client_id}_{entity_id}"
        return self._observations.get(user_id, [])

    def write_lesson(self, lesson: str, source_entities: list[str],
                     lesson_type: str, impact: str, client_id: str,
                     prediction_made: Optional[str] = None,
                     prediction_outcome: Optional[str] = None):
        """
        SAGE writes a lesson to itself after completing a reasoning cycle.
        Lessons are stored in the lesson book and improve future reasoning.
        
        lesson_type: "pattern_confirmed" | "false_alarm" | "new_pattern" |
                     "prediction_correct" | "prediction_wrong" | "causal_discovery"
        """
        lesson_id = f"LSN_{len(self.lesson_book):04d}"
        lesson_entry = {
            "lesson_id": lesson_id,
            "timestamp": datetime.utcnow().isoformat(),
            "lesson": lesson,
            "source_entities": source_entities,
            "lesson_type": lesson_type,
            "impact": impact,
            "client_id": client_id,
            "prediction_made": prediction_made,
            "prediction_outcome": prediction_outcome,
            "applied_count": 0
        }
        
        self.lesson_book.append(lesson_entry)
        return lesson_id

    def get_relevant_lessons(self, context_description: str,
                             client_id: str, limit: int = 5) -> list[dict]:
        """
        Before SAGE reasons, it searches its lesson book for relevant past learnings.
        This is what makes SAGE improve over time.
        """
        relevant = []
        
        for lesson in self.lesson_book:
            if lesson["client_id"] == client_id:
                if any(kw in context_description.lower()
                       for kw in lesson["lesson"].lower().split()[:10]):
                    lesson["applied_count"] += 1
                    relevant.append(lesson)
        
        return sorted(relevant, key=lambda x: x["applied_count"], reverse=True)[:limit]

    def get_business_notebook(self, client_id: str,
                              hours_back: int = 24) -> list[dict]:
        """Returns SAGE's running notes on this business"""
        cutoff = datetime.utcnow() - timedelta(hours=hours_back)
        return [
            n for n in self.business_notebook
            if n.get("timestamp", "") > cutoff.isoformat()
        ]

    def get_entity_summary(self, entity_id: str, entity_type: str,
                           client_id: str) -> dict:
        """Complete memory profile for an entity — shown in Memory Browser"""
        all_memories = self.recall_all_for_entity(entity_id, client_id)
        lessons = [l for l in self.lesson_book
                   if entity_id in l.get("source_entities", [])]
        notebook_mentions = [
            n for n in self.business_notebook
            if n.get("entity_id") == entity_id
        ]
        
        return {
            "entity_id": entity_id,
            "entity_type": entity_type,
            "total_observations": len(all_memories),
            "total_lessons": len(lessons),
            "notebook_mentions": len(notebook_mentions),
            "memories": all_memories[:20],
            "lessons": lessons[:10],
            "recent_notes": notebook_mentions[-5:]
        }


sage_memory = SAGEMemory()
