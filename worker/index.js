/**
 * Cloudflare Worker entrypoint for a-admin.
 *
 * Responsibilities:
 *  1. Verify Cloudflare Zero Trust Access JWT (`Cf-Access-Jwt-Assertion`) using
 *     Web Crypto (zero external dependencies) before serving any asset or API call.
 *  2. Serve `/env.json` dynamically with same-origin paths so staging and
 *     production use HTTPS without rebuilding `release/` or triggering CORS.
 *  3. Reverse-proxy admin backend routes (`/daqiu.php*`, `/fileapi/*`, `/ueapi/*`)
 *     to `env.BACKEND_ORIGIN` with correlation IDs and optional origin secret.
 *  4. Fall through to Workers Static Assets (`env.ASSETS`) for the built SPA.
 */

const JWKS_CACHE_TTL_MS = 5 * 60 * 1000;
const CLOCK_SKEW_SECONDS = 60;

const PROXY_PREFIXES = ['/daqiu.php', '/fileapi/', '/ueapi/'];

const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host',
]);

/** @type {Map<string, { fetchedAt: number, keys: Map<string, CryptoKey> }>} */
const jwksCache = new Map();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. Enforce Cloudflare Access JWT verification (fail-closed by default).
    const authResult = await verifyCloudflareAccess(request, env);
    if (!authResult.ok) {
      return new Response(authResult.message, {
        status: authResult.status,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }

    // 2. Serve runtime /env.json dynamically for the frontend.
    if (url.pathname === '/env.json' && (request.method === 'GET' || request.method === 'HEAD')) {
      const payload = {
        host: env.API_HOST || '/daqiu.php',
        fileapi: env.FILE_API || '/fileapi/',
        ueapi: env.UE_API || '/ueapi/',
      };
      return new Response(request.method === 'HEAD' ? null : JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }

    // 3. Proxy admin API / upload routes to the private blackadmin origin.
    if (shouldProxyPath(url.pathname)) {
      return proxyToBackend(request, url, env, authResult.email);
    }

    // 4. Serve static frontend assets from ./release.
    const assetRequest = url.pathname === '/'
      ? new Request(new URL('/index.html', url.origin), request)
      : request;
    const assetResponse = await env.ASSETS.fetch(assetRequest);
    return withSecurityHeaders(assetResponse);
  },
};

/**
 * Match `/daqiu.php`, `/daqiu.php/...`, `/fileapi/...`, `/ueapi/...`.
 * @param {string} pathname
 * @returns {boolean}
 */
function shouldProxyPath(pathname) {
  return PROXY_PREFIXES.some((prefix) => {
    if (prefix.endsWith('/')) {
      return pathname.startsWith(prefix) || pathname === prefix.slice(0, -1);
    }
    return pathname === prefix || pathname.startsWith(`${prefix}/`);
  });
}

/**
 * Proxy request to BACKEND_ORIGIN while preserving Authorization, Cookies,
 * multipart upload streams, and X-Request-Id correlation.
 *
 * @param {Request} request
 * @param {URL} url
 * @param {Record<string, string>} env
 * @param {string | null} accessEmail
 * @returns {Promise<Response>}
 */
async function proxyToBackend(request, url, env, accessEmail) {
  const backendOrigin = (env.BACKEND_ORIGIN || '').trim().replace(/\/+$/, '');
  if (!backendOrigin || backendOrigin.includes('yourdomain.com')) {
    return new Response('BACKEND_ORIGIN is not configured.', {
      status: 502,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  let targetUrl;
  try {
    targetUrl = new URL(`${url.pathname}${url.search}`, backendOrigin);
  } catch {
    return new Response('Invalid BACKEND_ORIGIN configuration.', {
      status: 502,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  const upstreamHeaders = new Headers();
  for (const [key, value] of request.headers.entries()) {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      upstreamHeaders.set(key, value);
    }
  }

  upstreamHeaders.set('X-Forwarded-Proto', url.protocol.replace(':', ''));
  upstreamHeaders.set('X-Forwarded-Host', url.host);
  if (!upstreamHeaders.has('X-Request-Id')) {
    upstreamHeaders.set('X-Request-Id', crypto.randomUUID());
  }
  if (env.ORIGIN_SECRET) {
    upstreamHeaders.set('X-Origin-Secret', env.ORIGIN_SECRET);
  }
  if (env.CF_ACCESS_SERVICE_CLIENT_ID && env.CF_ACCESS_SERVICE_CLIENT_SECRET) {
    upstreamHeaders.set('CF-Access-Client-Id', env.CF_ACCESS_SERVICE_CLIENT_ID);
    upstreamHeaders.set('CF-Access-Client-Secret', env.CF_ACCESS_SERVICE_CLIENT_SECRET);
  }
  if (accessEmail) {
    upstreamHeaders.set('X-Access-Authenticated-Email', accessEmail);
  }

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const upstreamResponse = await fetch(targetUrl.toString(), {
    method: request.method,
    headers: upstreamHeaders,
    body: hasBody ? request.body : undefined,
    redirect: 'manual',
  });

  const responseHeaders = new Headers(upstreamResponse.headers);
  // Prevent internal backend hostnames from leaking in Location redirects.
  const location = responseHeaders.get('Location');
  if (location && location.startsWith(backendOrigin)) {
    responseHeaders.set('Location', `${url.origin}${location.slice(backendOrigin.length)}`);
  }

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders,
  });
}

/**
 * Verify Cloudflare Access JWT from `Cf-Access-Jwt-Assertion` header
 * (or `CF_Authorization` cookie fallback).
 *
 * @param {Request} request
 * @param {Record<string, string>} env
 * @returns {Promise<{ ok: true, email: string | null } | { ok: false, status: number, message: string }>}
 */
async function verifyCloudflareAccess(request, env) {
  if (env.ALLOW_UNAUTHENTICATED_DEV === 'true') {
    const host = new URL(request.url).hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return { ok: true, email: 'dev@localhost' };
    }
  }

  const teamDomain = (env.CF_ACCESS_TEAM_DOMAIN || '').trim().replace(/\/+$/, '');
  const expectedAud = (env.CF_ACCESS_AUD || '').trim();

  if (
    !teamDomain ||
    !expectedAud ||
    teamDomain.includes('YOUR_TEAM') ||
    expectedAud.startsWith('REPLACE_WITH_')
  ) {
    return {
      ok: false,
      status: 500,
      message: 'Cloudflare Access verification is not configured (set CF_ACCESS_TEAM_DOMAIN and CF_ACCESS_AUD).',
    };
  }

  const token =
    request.headers.get('Cf-Access-Jwt-Assertion') ||
    extractCookie(request.headers.get('Cookie'), 'CF_Authorization');

  if (!token) {
    return { ok: false, status: 401, message: 'Missing Cloudflare Access assertion token.' };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, message: 'Malformed Cloudflare Access token.' };
  }

  let header;
  let payload;
  try {
    header = JSON.parse(decodeBase64UrlToString(parts[0]));
    payload = JSON.parse(decodeBase64UrlToString(parts[1]));
  } catch {
    return { ok: false, status: 401, message: 'Invalid Cloudflare Access token encoding.' };
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return { ok: false, status: 401, message: 'Unsupported JWT algorithm or missing kid.' };
  }

  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp + CLOCK_SKEW_SECONDS < now) {
    return { ok: false, status: 401, message: 'Cloudflare Access token has expired.' };
  }
  if (typeof payload.nbf === 'number' && payload.nbf - CLOCK_SKEW_SECONDS > now) {
    return { ok: false, status: 401, message: 'Cloudflare Access token is not yet valid.' };
  }

  const issuer = typeof payload.iss === 'string' ? payload.iss.replace(/\/+$/, '') : '';
  if (issuer !== teamDomain) {
    return { ok: false, status: 403, message: 'Cloudflare Access token issuer mismatch.' };
  }

  const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!audiences.includes(expectedAud)) {
    return { ok: false, status: 403, message: 'Cloudflare Access token audience mismatch.' };
  }

  let publicKey;
  try {
    publicKey = await getAccessPublicKey(teamDomain, header.kid);
  } catch {
    return { ok: false, status: 503, message: 'Unable to fetch Cloudflare Access signing keys.' };
  }

  if (!publicKey) {
    return { ok: false, status: 401, message: 'Unknown Cloudflare Access signing key.' };
  }

  const signingInput = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = decodeBase64UrlToBytes(parts[2]);
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    publicKey,
    signature,
    signingInput
  );

  if (!valid) {
    return { ok: false, status: 401, message: 'Invalid Cloudflare Access token signature.' };
  }

  return {
    ok: true,
    email: typeof payload.email === 'string' ? payload.email : null,
  };
}

/**
 * Fetch and cache Cloudflare Access JWKS keys, refreshing once on key rotation.
 * @param {string} teamDomain
 * @param {string} kid
 * @returns {Promise<CryptoKey | null>}
 */
async function getAccessPublicKey(teamDomain, kid) {
  const cached = jwksCache.get(teamDomain);
  const now = Date.now();

  if (cached && now - cached.fetchedAt < JWKS_CACHE_TTL_MS) {
    const hit = cached.keys.get(kid);
    if (hit) {
      return hit;
    }
  }

  const certsUrl = `${teamDomain}/cdn-cgi/access/certs`;
  const resp = await fetch(certsUrl, { cf: { cacheTtl: 300, cacheEverything: true } });
  if (!resp.ok) {
    throw new Error(`Failed to load Access JWKS: ${resp.status}`);
  }

  const data = await resp.json();
  const keys = new Map();
  for (const jwk of data.keys || []) {
    if (jwk.kty === 'RSA' && jwk.kid) {
      const cryptoKey = await crypto.subtle.importKey(
        'jwk',
        jwk,
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['verify']
      );
      keys.set(jwk.kid, cryptoKey);
    }
  }

  jwksCache.set(teamDomain, { fetchedAt: now, keys });
  return keys.get(kid) || null;
}

/**
 * Add baseline security headers to static asset responses.
 * @param {Response} response
 * @returns {Response}
 */
function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * @param {string | null} cookieHeader
 * @param {string} name
 * @returns {string | null}
 */
function extractCookie(cookieHeader, name) {
  if (!cookieHeader) {
    return null;
  }
  const prefix = `${name}=`;
  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length);
    }
  }
  return null;
}

/**
 * @param {string} input
 * @returns {Uint8Array}
 */
function decodeBase64UrlToBytes(input) {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * @param {string} input
 * @returns {string}
 */
function decodeBase64UrlToString(input) {
  return new TextDecoder().decode(decodeBase64UrlToBytes(input));
}
