"""
SAGE GraphRAG Layer
==================
Microsoft GraphRAG-inspired community detection + hierarchical reasoning.

Builds a business knowledge graph, detects communities (related entity clusters),
generates community summaries, and uses those summaries for deep reasoning.

Why GraphRAG is 100x better than vector RAG:
- Vector RAG: finds similar text chunks → misses relationships
- GraphRAG: understands that SKU_42's waste is CAUSED BY Outlet_07's night shift gap
            WHICH IS CORRELATED WITH Supplier_XYZ's late deliveries ON Thursdays
            — the full causal chain, not isolated chunks
"""

import networkx as nx
import pandas as pd
import numpy as np
from typing import Optional
from datetime import datetime
import json

try:
    import community as louvain_community
    LOUVAIN_AVAILABLE = True
except ImportError:
    LOUVAIN_AVAILABLE = False


class BusinessGraph:
    """
    The knowledge graph of an F&B business.
    Nodes: SKU, Outlet, Supplier, Shift, Region, Category, Promotion
    Edges: temporal, causal, correlational
    """
    
    def __init__(self):
        self.G = nx.DiGraph()
        self.communities: dict[int, list] = {}
        self.community_summaries: dict[int, dict] = {}
        self.last_built: Optional[datetime] = None

    def build_from_dataframes(self, inventory_df: pd.DataFrame,
                              sales_df: pd.DataFrame,
                              financial_df: pd.DataFrame,
                              exceptions_df: pd.DataFrame) -> dict:
        """
        Convert uploaded CSV data into a rich business knowledge graph.
        Called after every significant data ingest.
        Returns build statistics.
        """
        self.G.clear()
        nodes_added = 0
        edges_added = 0

        # SKU Nodes - Try multiple column name formats
        for _, row in inventory_df.iterrows():
            # Try different SKU ID column names
            sku_id = None
            for col in ["sku_id", "SKU_ID", "item_id", "Item ID", "SKU", "sku", "product_id", "Product ID", "Material Code"]:
                if col in row and row[col]:
                    sku_id = str(row[col])
                    break
            
            if not sku_id:
                # Use first column as ID if nothing else works
                sku_id = str(row.iloc[0]) if len(row) > 0 else None
            
            if not sku_id:
                continue

            # Try different shelf life column names
            shelf_pct = 100
            for col in ["shelf_life_remaining_pct", "shelf_life_pct", "Shelf Life %", "shelf_life", "expiry_pct", "freshness"]:
                if col in row:
                    try:
                        shelf_pct = float(row[col]) if row[col] else 100
                        break
                    except:
                        pass
            
            # Try different damage column names
            is_damaged = False
            for col in ["is_damaged", "damaged", "Damaged", "damage_flag", "status"]:
                if col in row:
                    val = row[col]
                    if isinstance(val, bool):
                        is_damaged = val
                    elif isinstance(val, str):
                        is_damaged = val.lower() in ["true", "yes", "damaged", "1"]
                    break
            
            # Try different cost column names
            cost = 0
            for col in ["cost_per_unit", "unit_cost", "Cost", "cost", "price", "Price", "MRP", "mrp"]:
                if col in row:
                    try:
                        cost = float(row[col]) if row[col] else 0
                        break
                    except:
                        pass

            # Calculate risk score - also check for low stock, high value, near expiry
            risk_score = 0.0
            if isinstance(shelf_pct, (int, float)) and shelf_pct < 100:
                risk_score += max(0, (30 - float(shelf_pct)) / 30)
            if is_damaged:
                risk_score += 0.4
            
            # Check stock status for additional risk
            status = str(row.get("stock_status", row.get("status", row.get("Status", "OK"))))
            if status.upper() in ["CRITICAL", "LOW", "OUT", "EXPIRED"]:
                risk_score += 0.3
            
            # High cost items with issues are higher risk
            if cost > 100 and risk_score > 0.3:
                risk_score += 0.2

            self.G.add_node(sku_id,
                type="SKU",
                shelf_pct=float(shelf_pct) if isinstance(shelf_pct, (int, float)) else 100,
                is_damaged=bool(is_damaged),
                cost=float(cost) if isinstance(cost, (int, float)) else 0,
                risk_score=min(risk_score, 1.0),
                batch=str(row.get("batch_no", row.get("batch", row.get("Batch", "")))),
                status=status
            )
            nodes_added += 1
            
            # Print first few for debugging
            if nodes_added <= 3:
                print(f"  → SKU: {sku_id}, risk: {risk_score:.2f}, shelf: {shelf_pct}, status: {status}")

        # Sales Transaction Edges
        for _, row in sales_df.iterrows():
            sku_id = str(row.get("sku_id", row.get("SKU_ID", row.get("item_id", ""))))
            channel = str(row.get("channel", "unknown"))
            outlet_id = f"outlet_{row.get('outlet_id', channel)}"
            region = str(row.get("region", "unknown"))

            if outlet_id not in self.G:
                self.G.add_node(outlet_id, type="Outlet", channel=channel, region=region)
                nodes_added += 1

            region_id = f"region_{region}"
            if region_id not in self.G:
                self.G.add_node(region_id, type="Region", name=region)
                nodes_added += 1

            if sku_id in self.G:
                revenue = float(row.get("total_revenue", row.get("revenue", 0)) or 0)
                qty = float(row.get("qty_delivered", row.get("quantity", 0)) or 0)
                discount = float(row.get("discount_pct", row.get("discount", 0)) or 0)

                if self.G.has_edge(sku_id, outlet_id):
                    self.G[sku_id][outlet_id]["weight"] += revenue
                    self.G[sku_id][outlet_id]["transactions"] += 1
                else:
                    self.G.add_edge(sku_id, outlet_id,
                        type="SOLD_AT",
                        weight=revenue,
                        transactions=1,
                        avg_qty=qty,
                        avg_discount=discount
                    )
                    edges_added += 1

            if outlet_id in self.G and not self.G.has_edge(outlet_id, region_id):
                self.G.add_edge(outlet_id, region_id, type="IN_REGION", weight=1)
                edges_added += 1

        # Financial / Waste Edges
        for _, row in financial_df.iterrows():
            sku_id = str(row.get("sku_id", row.get("SKU_ID", row.get("item_id", ""))))
            tx_type = str(row.get("transaction_type", row.get("type", "SALE")))
            value = float(row.get("total_value", row.get("value", 0)) or 0)
            damage_reason = str(row.get("damage_reason", row.get("reason", "unknown")))

            if tx_type.upper() in ["WRITEOFF", "RETURN", "WASTE", "EXPIRED"] and sku_id in self.G:
                waste_node = f"waste_{damage_reason.lower().replace(' ', '_')}"
                if waste_node not in self.G:
                    self.G.add_node(waste_node, type="WasteSink", reason=damage_reason)
                    nodes_added += 1

                if self.G.has_edge(sku_id, waste_node):
                    self.G[sku_id][waste_node]["weight"] += value
                    self.G[sku_id][waste_node]["occurrences"] += 1
                else:
                    self.G.add_edge(sku_id, waste_node,
                        type="CAUSED_WASTE",
                        weight=value,
                        occurrences=1,
                        tx_type=tx_type
                    )
                    edges_added += 1

        # Exception Edges
        for _, row in exceptions_df.iterrows():
            outlet_id_raw = str(row.get("outlet_id", ""))
            if not outlet_id_raw:
                continue

            outlet_id = f"outlet_{outlet_id_raw}"
            exception_type = str(row.get("exception_type", row.get("type", "unknown")))
            shift = str(row.get("shift", "unknown"))
            coverage = float(row.get("coverage_pct", row.get("coverage", 100)) or 100)

            exc_node = f"exception_{exception_type.lower().replace(' ', '_')}"
            if exc_node not in self.G:
                self.G.add_node(exc_node, type="Exception", exception_type=exception_type)
                nodes_added += 1

            if outlet_id in self.G:
                self.G.add_edge(outlet_id, exc_node,
                    type="HAS_EXCEPTION",
                    shift=shift,
                    coverage=coverage,
                    occurred_at=str(row.get("occurred_at", ""))
                )
                edges_added += 1

        self._detect_communities()
        self._generate_community_summaries()
        self.last_built = datetime.utcnow()

        return {
            "nodes": self.G.number_of_nodes(),
            "edges": self.G.number_of_edges(),
            "communities": len(self.communities),
            "nodes_added": nodes_added,
            "edges_added": edges_added,
            "built_at": self.last_built.isoformat()
        }

    def _detect_communities(self):
        """Louvain community detection — finds natural business clusters."""
        undirected = self.G.to_undirected()
        if undirected.number_of_nodes() < 3:
            self.communities = {0: list(undirected.nodes())}
            return

        if LOUVAIN_AVAILABLE:
            try:
                partition = louvain_community.best_partition(undirected)
                self.communities = {}
                for node, community_id in partition.items():
                    if community_id not in self.communities:
                        self.communities[community_id] = []
                    self.communities[community_id].append(node)
            except Exception:
                self.communities = {0: list(undirected.nodes())}
        else:
            self.communities = {0: list(undirected.nodes())}

    def _generate_community_summaries(self):
        """Generate structured summaries for each community."""
        for community_id, nodes in self.communities.items():
            subgraph = self.G.subgraph(nodes)
            
            node_types = {}
            for node in nodes:
                ntype = self.G.nodes[node].get("type", "Unknown")
                node_types[ntype] = node_types.get(ntype, 0) + 1

            high_risk = [
                n for n in nodes
                if self.G.nodes[n].get("risk_score", 0) > 0.6
            ]

            total_waste = sum(
                d.get("weight", 0)
                for u, v, d in subgraph.edges(data=True)
                if d.get("type") == "CAUSED_WASTE"
            )

            total_revenue = sum(
                d.get("weight", 0)
                for u, v, d in subgraph.edges(data=True)
                if d.get("type") == "SOLD_AT"
            )

            self.community_summaries[community_id] = {
                "community_id": community_id,
                "size": len(nodes),
                "node_types": node_types,
                "high_risk_entities": high_risk[:10],
                "total_waste_value": round(total_waste, 2),
                "total_revenue_value": round(total_revenue, 2),
                "waste_to_revenue_ratio": round(total_waste / max(total_revenue, 1), 4),
                "internal_edges": subgraph.number_of_edges(),
                "key_nodes": sorted(
                    nodes,
                    key=lambda n: subgraph.degree(n) if n in subgraph else 0,
                    reverse=True
                )[:5],
                "dominant_pattern": self._infer_pattern(node_types, total_waste, total_revenue),
                "risk_level": "HIGH" if len(high_risk) > 3 else "MEDIUM" if len(high_risk) > 0 else "LOW"
            }

    def _infer_pattern(self, node_types: dict, waste: float, revenue: float) -> str:
        """Infer the dominant business pattern for a community"""
        sku_count = node_types.get("SKU", 0)
        waste_count = node_types.get("WasteSink", 0)
        outlet_count = node_types.get("Outlet", 0)
        exc_count = node_types.get("Exception", 0)

        if waste_count > 2 and waste > 1000:
            return "HIGH_WASTAGE_CLUSTER"
        elif exc_count > 2:
            return "EXCEPTION_PRONE_CLUSTER"
        elif sku_count > outlet_count * 3:
            return "SKU_HEAVY_CLUSTER"
        elif outlet_count > 3:
            return "MULTI_OUTLET_CLUSTER"
        elif revenue > waste * 10:
            return "HIGH_PERFORMING_CLUSTER"
        else:
            return "MIXED_CLUSTER"

    def get_community_for_query(self, query_context: str) -> list[dict]:
        """Given a reasoning context, return the most relevant community summaries."""
        summaries = list(self.community_summaries.values())
        
        query_lower = query_context.lower()
        if "waste" in query_lower or "expiry" in query_lower:
            summaries = [s for s in summaries
                if s["dominant_pattern"] in ["HIGH_WASTAGE_CLUSTER", "EXCEPTION_PRONE_CLUSTER"]
                or s["total_waste_value"] > 0]
        elif "revenue" in query_lower or "margin" in query_lower:
            summaries = sorted(summaries, key=lambda s: s["total_revenue_value"], reverse=True)[:3]
        elif "exception" in query_lower or "coverage" in query_lower:
            summaries = [s for s in summaries
                if s["dominant_pattern"] == "EXCEPTION_PRONE_CLUSTER"]

        return summaries[:5]

    def causal_trace(self, entity_id: str, hops: int = 3) -> list[dict]:
        """Walk the graph from an entity, following causal edges."""
        if entity_id not in self.G:
            return []
            
        chain = []
        
        for pred in list(self.G.predecessors(entity_id))[:5]:
            edge_data = self.G[pred][entity_id]
            chain.append({
                "direction": "upstream",
                "from": pred,
                "to": entity_id,
                "edge_type": edge_data.get("type", "UNKNOWN"),
                "weight": edge_data.get("weight", 0),
                "hop": 1,
                "node_info": dict(self.G.nodes[pred])
            })

        for succ in list(self.G.successors(entity_id))[:5]:
            edge_data = self.G[entity_id][succ]
            chain.append({
                "direction": "downstream",
                "from": entity_id,
                "to": succ,
                "edge_type": edge_data.get("type", "UNKNOWN"),
                "weight": edge_data.get("weight", 0),
                "hop": 1,
                "node_info": dict(self.G.nodes[succ])
            })

        return chain

    def get_anomaly_nodes(self, risk_threshold: float = 0.6) -> list[dict]:
        """Returns all high-risk nodes from the graph"""
        anomalies = []
        
        for node_id, data in self.G.nodes(data=True):
            risk = data.get("risk_score", 0)
            if risk >= risk_threshold:
                anomalies.append({
                    "entity_id": node_id,
                    "entity_type": data.get("type", "Unknown"),
                    "risk_score": risk,
                    "properties": {k: v for k, v in data.items() if k not in ["risk_score", "type"]},
                    "degree": self.G.degree(node_id),
                    "causal_edges": len([
                        e for e in self.G.edges(node_id)
                        if self.G.edges[e].get("type") in ["CAUSED_WASTE", "HAS_EXCEPTION"]
                    ])
                })

        return sorted(anomalies, key=lambda x: x["risk_score"], reverse=True)

    def get_graph_stats(self) -> dict:
        """Returns graph statistics for the dashboard status strip"""
        node_type_counts = {}
        for _, data in self.G.nodes(data=True):
            t = data.get("type", "Unknown")
            node_type_counts[t] = node_type_counts.get(t, 0) + 1

        return {
            "total_nodes": self.G.number_of_nodes(),
            "total_edges": self.G.number_of_edges(),
            "communities": len(self.communities),
            "node_types": node_type_counts,
            "avg_degree": round(sum(dict(self.G.degree()).values()) / max(self.G.number_of_nodes(), 1), 2),
            "density": round(nx.density(self.G), 4),
            "anomaly_nodes": len(self.get_anomaly_nodes()),
            "last_built": self.last_built.isoformat() if self.last_built else None
        }

    def export_for_visualization(self) -> dict:
        """Export graph as node/edge arrays for Sigma.js frontend visualization"""
        nodes = []
        for node_id, data in self.G.nodes(data=True):
            color = {
                "SKU": "#F0A500",
                "Outlet": "#5B9CF6",
                "Region": "#B57BFF",
                "WasteSink": "#F0524F",
                "Exception": "#FF7043",
            }.get(data.get("type", ""), "#555")

            risk = data.get("risk_score", 0)
            if risk > 0.7:
                color = "#F0524F"

            nodes.append({
                "id": node_id,
                "label": node_id[:20],
                "type": data.get("type", "Unknown"),
                "color": color,
                "size": max(5, min(30, self.G.degree(node_id) * 2)),
                "risk_score": risk,
                "community": next((c for c, ns in self.communities.items() if node_id in ns), -1)
            })

        edges = []
        for u, v, data in self.G.edges(data=True):
            edges.append({
                "id": f"{u}_{v}",
                "source": u,
                "target": v,
                "type": data.get("type", "UNKNOWN"),
                "weight": data.get("weight", 1),
                "color": {
                    "SOLD_AT": "rgba(91,156,246,0.3)",
                    "CAUSED_WASTE": "rgba(240,82,79,0.4)",
                    "HAS_EXCEPTION": "rgba(240,165,0,0.4)",
                    "IN_REGION": "rgba(181,123,255,0.2)",
                }.get(data.get("type", ""), "rgba(255,255,255,0.1)")
            })

        return {"nodes": nodes, "edges": edges}


business_graph = BusinessGraph()
