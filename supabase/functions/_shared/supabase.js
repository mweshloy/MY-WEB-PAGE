export function requiredEnvironment(name) {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing Edge Function secret: ${name}`);
  return value;
}

export async function serviceRequest(path, { method = 'GET', body, headers = {} } = {}) {
  const supabaseUrl = requiredEnvironment('SUPABASE_URL').replace(/\/+$/, '');
  const serviceKey = requiredEnvironment('SUPABASE_SERVICE_ROLE_KEY');
  const requestHeaders = new Headers(headers);
  requestHeaders.set('apikey', serviceKey);
  requestHeaders.set('Authorization', `Bearer ${serviceKey}`);
  if (body !== undefined) requestHeaders.set('Content-Type', 'application/json');

  const response = await fetch(`${supabaseUrl}${path.startsWith('/') ? path : `/${path}`}`, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const responseText = await response.text();
  let result = null;
  if (responseText) {
    try {
      result = JSON.parse(responseText);
    } catch {
      result = responseText;
    }
  }

  if (!response.ok) {
    const message = result && typeof result === 'object'
      ? result.message || result.msg || result.error_description || result.error
      : result;
    throw new Error(String(message || `Supabase request failed (${response.status}).`).slice(0, 400));
  }

  return result;
}
