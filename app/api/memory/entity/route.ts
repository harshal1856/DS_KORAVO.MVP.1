import { NextRequest, NextResponse } from 'next/server';

const SAGE_URL = process.env.SAGE_ENGINE_URL || 'http://localhost:8000';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const clientId = searchParams.get('client_id') || 'default';
  const entityId = searchParams.get('entity_id');

  if (!entityId) {
    return NextResponse.json(
      { error: 'entity_id is required' },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      `${SAGE_URL}/memory/entity/${clientId}/${encodeURIComponent(entityId)}`
    );

    if (!response.ok) {
      return NextResponse.json({
        entity_id: entityId,
        entity_type: 'Unknown',
        total_observations: 0,
        total_lessons: 0,
        notebook_mentions: 0,
        memories: [],
        lessons: [],
        recent_notes: [],
      });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Memory entity error:', error);
    return NextResponse.json({
      entity_id: entityId,
      entity_type: 'Unknown',
      total_observations: 0,
      total_lessons: 0,
      notebook_mentions: 0,
      memories: [],
      lessons: [],
      recent_notes: [],
    });
  }
}
