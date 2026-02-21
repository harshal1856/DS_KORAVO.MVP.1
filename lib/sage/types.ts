export interface ReasoningStep {
  agent: string;
  gap: number;
  status: 'PASS' | 'WARN' | 'FAIL';
  findings: string[];
  confidence_impact: number;
  timestamp?: string;
}

export interface ContextBriefing {
  briefing_id: string;
  query_type: string;
  hypothesis: string;
  confidence: number;
  graph_evidence: {
    communities_analyzed: number;
    anomalies_found: number;
    causal_chains: number;
    top_communities: CommunityData[];
  };
  memory_evidence: {
    memories_recalled: number;
    lessons_applied: number;
    top_lessons: string[];
  };
  anomalies: AnomalyNode[];
  patterns: Pattern[];
  reasoning_chain: ReasoningStep[];
  suppression_flags: string[];
  recommended_actions: Action[];
  loop_count: number;
  generated_at: string;
  sage_version: string;
}

export interface Narration {
  headline: string;
  summary: string;
  impact: string;
  urgency: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  actions: string[];
  confidence_rationale: string;
}

export interface CommunityData {
  community_id: number;
  size: number;
  node_types: Record<string, number>;
  dominant_pattern: string;
  risk_level: 'HIGH' | 'MEDIUM' | 'LOW';
  total_waste_value: number;
  total_revenue_value: number;
  waste_to_revenue_ratio: number;
  key_nodes: string[];
  high_risk_entities: string[];
}

export interface AnomalyNode {
  entity_id: string;
  entity_type: string;
  risk_score: number;
  properties: Record<string, any>;
  degree: number;
  causal_edges: number;
}

export interface Pattern {
  pattern: string;
  label: string;
  confidence: number;
  evidence: string;
  community_id?: number;
  status: 'TRIGGERED' | 'MONITORING' | 'RESOLVED';
}

export interface Action {
  action: string;
  entity: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  estimated_recovery: string;
  evidence: string;
}

export interface Memory {
  memory_id: string;
  content: string;
  score: number;
  created_at: string;
}

export interface Lesson {
  lesson_id: string;
  lesson: string;
  lesson_type: string;
  impact: string;
  source_entities: string[];
  applied_count: number;
  timestamp: string;
}

export interface EntitySummary {
  entity_id: string;
  entity_type: string;
  total_observations: number;
  total_lessons: number;
  notebook_mentions: number;
  memories: Memory[];
  lessons: Lesson[];
  recent_notes: any[];
}

export interface GraphNode {
  id: string;
  label: string;
  type: string;
  color: string;
  size: number;
  risk_score: number;
  community: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  weight: number;
  color: string;
}

export interface GraphStats {
  total_nodes: number;
  total_edges: number;
  communities: number;
  node_types: Record<string, number>;
  avg_degree: number;
  density: number;
  anomaly_nodes: number;
  last_built: string | null;
}

export interface SAGEReasoningResult {
  status: string;
  context_briefing: ContextBriefing;
  narration: Narration;
  reasoning_steps: ReasoningStep[];
  confidence: number;
  processing_ms: number;
  thread_id: string;
}
