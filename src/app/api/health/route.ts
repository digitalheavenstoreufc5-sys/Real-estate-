export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(
    {
      ok: true,
      service: 'real-estate-pro',
      sha: process.env.VERCEL_GIT_COMMIT_SHA || null,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
