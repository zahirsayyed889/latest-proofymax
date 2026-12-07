import dns from 'node:dns';
import https from 'node:https';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const ALLOWED_TMDB_PREFIXES = [
  '/movie/',
  '/tv/',
  '/search/',
  '/trending/',
  '/discover/',
  '/genre/',
  '/person/',
];

const resolver = new dns.Resolver();
resolver.setServers(['1.1.1.1', '8.8.8.8']);

const dnsCache = new Map<string, { addrs: string[]; expiresAt: number }>();

function resolveIpv4Public(hostname: string): Promise<string[]> {
  const cached = dnsCache.get(hostname);
  if (cached && cached.expiresAt > Date.now() && cached.addrs.length > 0) {
    return Promise.resolve(cached.addrs);
  }
  return new Promise((resolve, reject) => {
    resolver.resolve4(hostname, (err, addresses) => {
      if (err || !addresses || addresses.length === 0) {
        reject(err || new Error(`DNS lookup failed for ${hostname}`));
        return;
      }
      dnsCache.set(hostname, { addrs: addresses, expiresAt: Date.now() + 10 * 60 * 1000 });
      resolve(addresses);
    });
  });
}

const tmdbAgent = new https.Agent({
  keepAlive: true,
  maxSockets: 16,
  lookup(hostname, options, callback) {
    resolveIpv4Public(hostname)
      .then((addrs) => {
        if (options && typeof options === 'object' && options.all) {
          const cb = callback as unknown as (
            err: NodeJS.ErrnoException | null,
            addresses: Array<{ address: string; family: number }>
          ) => void;
          cb(
            null,
            addrs.map((address) => ({ address, family: 4 }))
          );
          return;
        }
        const ip = addrs[Math.floor(Math.random() * addrs.length)];
        callback(null, ip, 4);
      })
      .catch(() => {
        dns.lookup(hostname, options as dns.LookupOneOptions, callback as never);
      });
  },
});

function fetchTmdbUpstream(upstreamUrl: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      upstreamUrl,
      {
        agent: tmdbAgent,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'ProofyMax-Dev/4.0',
        },
        timeout: 9000,
      },
      (upstreamRes) => {
        const chunks: Buffer[] = [];
        upstreamRes.on('data', (chunk: Buffer) => chunks.push(chunk));
        upstreamRes.on('end', () => {
          resolve({
            status: upstreamRes.statusCode || 502,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('TMDB request timed out'));
    });
    req.on('error', (err) => {
      reject(err);
    });
  });
}

function devTmdbProxyPlugin(apiKey?: string): Plugin {
  return {
    name: 'proofymax-dev-tmdb-proxy',
    configureServer(server) {
      server.middlewares.use('/api/tmdb', async (req, res) => {
        try {
          const reqUrl = new URL(req.url || '/', 'http://localhost');
          const endpoint = reqUrl.searchParams.get('endpoint') || '';

          if (!endpoint || !ALLOWED_TMDB_PREFIXES.some((p) => endpoint.startsWith(p))) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Invalid or missing TMDB endpoint' }));
            return;
          }

          if (!apiKey) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                error: 'TMDB_API_KEY not configured in .env.local or Vercel environment variables',
                missingKey: true,
              })
            );
            return;
          }

          const sep = endpoint.includes('?') ? '&' : '?';
          const upstreamUrl = `https://api.themoviedb.org/3${endpoint}${sep}api_key=${apiKey}`;
          const { status, body } = await fetchTmdbUpstream(upstreamUrl);

          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(body);
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: (err as Error).message || 'TMDB upstream error' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const tmdbKey = env.TMDB_API_KEY || process.env.TMDB_API_KEY;

  return {
    plugins: [react(), devTmdbProxyPlugin(tmdbKey)],
    build: {
      target: 'es2022',
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom'],
            icons: ['lucide-react'],
          },
        },
      },
    },
    server: {
      port: 5174,
    },
  };
});
