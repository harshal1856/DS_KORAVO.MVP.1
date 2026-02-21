import { NextRequest } from 'next/server';

const SAGE_URL = process.env.SAGE_ENGINE_URL || 'http://localhost:8000';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const clientId = searchParams.get('client_id') || 'default';
  const queryContext = searchParams.get('query_context') || 'anomaly_scan';

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const response = await fetch(
          `${SAGE_URL}/reason/stream/${clientId}?query_context=${encodeURIComponent(queryContext)}`,
          {
            headers: {
              Accept: 'text/event-stream',
            },
          }
        );

        if (!response.ok || !response.body) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'error', message: 'SAGE stream failed' })}\n\n`)
          );
          controller.close();
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const text = decoder.decode(value, { stream: true });
          controller.enqueue(encoder.encode(text));
        }

        controller.close();
      } catch (error) {
        console.error('SAGE stream error:', error);
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: 'error', message: 'Stream connection failed' })}\n\n`
          )
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
