import { NextRequest, NextResponse } from 'next/server';

const SAGE_URL = process.env.SAGE_ENGINE_URL || 'http://localhost:8000';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const clientId = searchParams.get('client_id') || 'default';
  const hours = searchParams.get('hours') || '24';

  try {
    const response = await fetch(
      `${SAGE_URL}/memory/notebook/${clientId}?hours=${hours}`
    );

    if (!response.ok) {
      return NextResponse.json({
        notes: [],
        lessons: [],
        total_lessons: 0,
      });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Memory notebook error:', error);
    return NextResponse.json({
      notes: [],
      lessons: [],
      total_lessons: 0,
    });
  }
}
