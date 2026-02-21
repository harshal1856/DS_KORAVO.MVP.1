import { NextRequest, NextResponse } from 'next/server';

const SAGE_URL = process.env.SAGE_ENGINE_URL || 'http://localhost:8000';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const response = await fetch(`${SAGE_URL}/ingest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: body.client_id || 'default',
        inventory_rows: body.inventory_rows || [],
        sales_rows: body.sales_rows || [],
        financial_rows: body.financial_rows || [],
        exceptions_rows: body.exceptions_rows || [],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      return NextResponse.json(
        { error: 'Data ingestion failed', details: error },
        { status: response.status }
      );
    }

    const result = await response.json();
    return NextResponse.json(result);
  } catch (error) {
    console.error('Ingest error:', error);
    return NextResponse.json(
      { error: 'Failed to connect to SAGE engine' },
      { status: 503 }
    );
  }
}
