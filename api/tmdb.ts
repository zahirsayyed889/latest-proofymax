import type { VercelRequest, VercelResponse } from '@vercel/node';

const ALLOWED_PREFIXES = [
  '/movie/',
  '/tv/',
  '/search/',
  '/trending/',
  '/discover/',
  '/genre/',
  '/person/',
];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const TMDB_KEY = process.env.TMDB_API_KEY;
  if (!TMDB_KEY) {
    return res.status(500).json({
      error: 'TMDB_API_KEY is not configured in Vercel Environment Variables',
      missingKey: true,
    });
  }

  const rawEndpoint = req.query.endpoint;
  const endpoint = Array.isArray(rawEndpoint) ? rawEndpoint[0] : rawEndpoint;
  if (!endpoint) {
    return res.status(400).json({ error: 'Missing endpoint parameter' });
  }

  const isAllowed = ALLOWED_PREFIXES.some((prefix) => endpoint.startsWith(prefix));
  if (!isAllowed) {
    return res.status(400).json({ error: 'Endpoint not permitted' });
  }

  try {
    const sep = endpoint.includes('?') ? '&' : '?';
    const upstreamUrl = `https://api.themoviedb.org/3${endpoint}${sep}api_key=${TMDB_KEY}`;

    const upstream = await fetch(upstreamUrl, {
      signal: AbortSignal.timeout(9000),
      headers: { Accept: 'application/json' },
    });
    const text = await upstream.text();

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(upstream.status).send(text);
  } catch (err) {
    return res.status(502).json({
      error: err instanceof Error ? err.message : 'Failed to fetch from TMDB',
    });
  }
}
