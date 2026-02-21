import { NextResponse } from 'next/server';

const SAGE_URL = process.env.SAGE_ENGINE_URL || 'http://localhost:8000';

export async function GET() {
  try {
    const response = await fetch(`${SAGE_URL}/graph/communities`);

    if (!response.ok) {
      return NextResponse.json({ communities: [] });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Graph communities error:', error);
    return NextResponse.json({ communities: [] });
  }
}
