import { NextResponse } from 'next/server';

const SAGE_URL = process.env.SAGE_ENGINE_URL || 'http://localhost:8000';

export async function GET() {
  try {
    const response = await fetch(`${SAGE_URL}/graph/stats`);

    if (!response.ok) {
      return NextResponse.json(
        {
          total_nodes: 0,
          total_edges: 0,
          communities: 0,
          node_types: {},
          avg_degree: 0,
          density: 0,
          anomaly_nodes: 0,
          last_built: null,
        }
      );
    }

    const stats = await response.json();
    return NextResponse.json(stats);
  } catch (error) {
    console.error('Graph stats error:', error);
    return NextResponse.json({
      total_nodes: 0,
      total_edges: 0,
      communities: 0,
      node_types: {},
      avg_degree: 0,
      density: 0,
      anomaly_nodes: 0,
      last_built: null,
    });
  }
}
