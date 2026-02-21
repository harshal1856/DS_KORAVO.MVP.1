import { NextRequest, NextResponse } from 'next/server';

const SAGE_URL = process.env.SAGE_ENGINE_URL || 'http://localhost:8000';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const response = await fetch(`${SAGE_URL}/reason`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: body.client_id || 'default',
        query_type: body.query_type || 'anomaly_scan',
        query_context: body.query_context || 'Find all anomalies and risks',
        entity_focus: body.entity_focus || null,
        max_loops: body.max_loops || 2,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      return NextResponse.json(
        { error: 'SAGE reasoning failed', details: error },
        { status: response.status }
      );
    }

    const result = await response.json();
    return NextResponse.json(result);
  } catch (error) {
    console.error('SAGE reason error:', error);
    return NextResponse.json(
      { error: 'Failed to connect to SAGE engine' },
      { status: 503 }
    );
  }
}
