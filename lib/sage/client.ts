import type { SAGEReasoningResult, GraphStats, EntitySummary } from './types';

const API_BASE = '/api';

export async function runSAGEReasoning(params: {
  client_id?: string;
  query_type?: string;
  query_context?: string;
  entity_focus?: string;
  max_loops?: number;
}): Promise<SAGEReasoningResult> {
  const response = await fetch(`${API_BASE}/sage/reason`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: params.client_id || 'default',
      query_type: params.query_type || 'anomaly_scan',
      query_context: params.query_context || 'Find all anomalies and risks',
      entity_focus: params.entity_focus || null,
      max_loops: params.max_loops || 2,
    }),
  });

  if (!response.ok) {
    throw new Error('SAGE reasoning failed');
  }

  return response.json();
}

export async function getGraphStats(): Promise<GraphStats> {
  const response = await fetch(`${API_BASE}/graph/stats`);
  if (!response.ok) {
    return {
      total_nodes: 0,
      total_edges: 0,
      communities: 0,
      node_types: {},
      avg_degree: 0,
      density: 0,
      anomaly_nodes: 0,
      last_built: null,
    };
  }
  return response.json();
}

export async function getGraphVisualization(): Promise<{ nodes: any[]; edges: any[] }> {
  const response = await fetch(`${API_BASE}/graph/visualization`);
  if (!response.ok) {
    return { nodes: [], edges: [] };
  }
  return response.json();
}

export async function getEntityMemory(
  clientId: string,
  entityId: string
): Promise<EntitySummary> {
  const response = await fetch(
    `${API_BASE}/memory/entity?client_id=${clientId}&entity_id=${encodeURIComponent(entityId)}`
  );
  if (!response.ok) {
    return {
      entity_id: entityId,
      entity_type: 'Unknown',
      total_observations: 0,
      total_lessons: 0,
      notebook_mentions: 0,
      memories: [],
      lessons: [],
      recent_notes: [],
    };
  }
  return response.json();
}

export async function getNotebook(clientId: string, hours: number = 24) {
  const response = await fetch(
    `${API_BASE}/memory/notebook?client_id=${clientId}&hours=${hours}`
  );
  if (!response.ok) {
    return { notes: [], lessons: [], total_lessons: 0 };
  }
  return response.json();
}

export async function ingestData(params: {
  client_id?: string;
  inventory_rows?: any[];
  sales_rows?: any[];
  financial_rows?: any[];
  exceptions_rows?: any[];
}) {
  const response = await fetch(`${API_BASE}/ingest/csv`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: params.client_id || 'default',
      inventory_rows: params.inventory_rows || [],
      sales_rows: params.sales_rows || [],
      financial_rows: params.financial_rows || [],
      exceptions_rows: params.exceptions_rows || [],
    }),
  });

  if (!response.ok) {
    throw new Error('Data ingestion failed');
  }

  return response.json();
}

export function createSAGEStream(
  clientId: string,
  queryContext: string
): EventSource {
  return new EventSource(
    `${API_BASE}/sage/stream?client_id=${clientId}&query_context=${encodeURIComponent(queryContext)}`
  );
}
