import type { GifResult } from '@lisko/shared';

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

const TIMEOUT_MS = 8_000;

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  /** Exactly as registered in Google Cloud: `${PUBLIC_URL}/api/v1/auth/google/callback`. */
  redirectUri: string;
}

export interface Integrations {
  google: GoogleConfig | null;
  giphyApiKey: string | null;
  fetch: FetchLike;
}

/** Both integrations stay off, and hidden in the app, until their environment variables are set. */
export function readIntegrations(env: NodeJS.ProcessEnv = process.env): Integrations {
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret, PUBLIC_URL: publicUrl } = env;
  return {
    google:
      clientId && clientSecret && publicUrl
        ? { clientId, clientSecret, redirectUri: `${publicUrl.replace(/\/+$/, '')}/api/v1/auth/google/callback` }
        : null,
    giphyApiKey: env.GIPHY_API_KEY || null,
    fetch: (url, init) => fetch(url, init),
  };
}

export function googleAuthUrl(config: GoogleConfig, state: string): string {
  const query = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: 'openid profile',
    state,
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${query}`;
}

/** Trades the one-time code for the player's Google id and first name; null when Google refuses. */
export async function exchangeGoogleCode(
  config: GoogleConfig,
  code: string,
  fetchImpl: FetchLike
): Promise<{ sub: string; name: string } | null> {
  const res = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: 'authorization_code',
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) return null;
  const { id_token: idToken } = (await res.json()) as { id_token?: string };
  const payload = idToken?.split('.')[1];
  if (!payload) return null;
  // The token came straight from Google over TLS, so its signature needs no separate check.
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Record<string, unknown>;
  const issuerOk = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com';
  if (!issuerOk || claims.aud !== config.clientId || Number(claims.exp) * 1000 <= Date.now()) return null;
  if (typeof claims.sub !== 'string' || !claims.sub) return null;
  return { sub: claims.sub, name: String(claims.given_name ?? claims.name ?? '') };
}

/** Proxied so the API key stays on the server. An empty query returns trending GIFs. */
export async function searchGifs(apiKey: string, query: string, fetchImpl: FetchLike): Promise<GifResult[]> {
  const params = new URLSearchParams({ api_key: apiKey, limit: '18', rating: 'pg-13', ...(query ? { q: query } : {}) });
  const res = await fetchImpl(`https://api.giphy.com/v1/gifs/${query ? 'search' : 'trending'}?${params}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`GIPHY answered ${res.status}`);
  const body = (await res.json()) as { data?: Array<{ id?: string; title?: string }> };
  return (body.data ?? []).flatMap((g) => (g.id && /^[A-Za-z0-9]{1,40}$/.test(g.id) ? [{ id: g.id, title: g.title ?? 'GIF' }] : []));
}
