export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(
    { ok: true, service: 'real-estate-pro' },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
