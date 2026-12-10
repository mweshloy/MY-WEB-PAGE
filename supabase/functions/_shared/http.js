export function getCorsHeaders(request) {
  const origin = request.headers.get('origin') || '';
  const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (!origin || !allowedOrigins.includes(origin)) return null;

  return new Headers({
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Content-Type': 'application/json; charset=utf-8',
    'Vary': 'Origin'
  });
}

export function jsonResponse(request, payload, status = 200) {
  const headers = getCorsHeaders(request) || new Headers({ 'Content-Type': 'application/json; charset=utf-8' });
  return new Response(JSON.stringify(payload), { status, headers });
}

export function optionsResponse(request) {
  const headers = getCorsHeaders(request);
  return headers
    ? new Response(null, { status: 204, headers })
    : jsonResponse(request, { error: 'Origin not allowed.' }, 403);
}
