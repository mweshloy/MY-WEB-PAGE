import { getCorsHeaders, jsonResponse, optionsResponse } from '../_shared/http.js';
import { requiredEnvironment, serviceRequest } from '../_shared/supabase.js';
import { sendResendEmail } from '../_shared/resend.js';

const genericSuccess = {
  ok: true,
  message: 'Your request was sent. The owner will email you if it is approved.'
};

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  })[character]);
}

function validateSiteUrl() {
  const url = new URL(requiredEnvironment('SITE_URL'));
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('SITE_URL must use HTTP or HTTPS.');
  return url.href;
}

async function hashValue(value, secret) {
  const data = new TextEncoder().encode(`${secret}:${value}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function consumeLimit(scope, keyHash, limit, windowSeconds) {
  const allowed = await serviceRequest('/rest/v1/rpc/consume_project_evidence_request_limit', {
    method: 'POST',
    body: {
      p_scope: scope,
      p_key_hash: keyHash,
      p_limit: limit,
      p_window_seconds: windowSeconds
    }
  });
  return allowed === true;
}

function requestQuery(email) {
  return new URLSearchParams({
    email: `eq.${email}`,
    select: 'id,email,display_name,message,status,owner_notified_at',
    limit: '1'
  });
}

async function findExistingRequest(email) {
  const rows = await serviceRequest(`/rest/v1/project_evidence_access_requests?${requestQuery(email)}`);
  return rows[0] || null;
}

async function notifyOwner(request) {
  const ownerEmail = requiredEnvironment('OWNER_NOTIFICATION_EMAIL');
  const sender = requiredEnvironment('RESEND_FROM_EMAIL');
  const siteUrl = validateSiteUrl();
  const name = escapeHtml(request.display_name);
  const email = escapeHtml(request.email);
  const message = escapeHtml(request.message || 'No message provided.');
  const html = `<h2>Project evidence access request</h2><p><strong>Name:</strong> ${name}</p><p><strong>Email:</strong> ${email}</p><p><strong>Message:</strong><br>${message.replace(/\r?\n/g, '<br>')}</p><p><a href="${escapeHtml(siteUrl)}">Review requests on the Projects page</a></p>`;
  const text = `A request to view project evidence was submitted.\n\nName: ${request.display_name}\nEmail: ${request.email}\nMessage: ${request.message || 'No message provided.'}\n\nReview requests: ${siteUrl}`;

  await sendResendEmail({
    from: sender,
    to: ownerEmail,
    subject: 'New project evidence access request',
    html,
    text,
    replyTo: request.email
  });
  await serviceRequest(`/rest/v1/project_evidence_access_requests?id=eq.${encodeURIComponent(request.id)}`, {
    method: 'PATCH',
    body: { owner_notified_at: new Date().toISOString() },
    headers: { Prefer: 'return=minimal' }
  });
}

async function processRequest(requestBody, request) {
  const name = typeof requestBody.name === 'string' ? requestBody.name.trim() : '';
  const email = typeof requestBody.email === 'string' ? requestBody.email.trim().toLowerCase() : '';
  const message = typeof requestBody.message === 'string' ? requestBody.message.trim() : '';
  const honeypot = typeof requestBody.website === 'string' ? requestBody.website.trim() : '';

  if (honeypot) return genericSuccess;
  if (name.length < 1 || name.length > 80) throw Object.assign(new Error('Enter a name of 1 to 80 characters.'), { status: 400 });
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error('Enter a valid email address.'), { status: 400 });
  }
  if (message.length > 500) throw Object.assign(new Error('Message must be 500 characters or fewer.'), { status: 400 });

  const serviceKey = requiredEnvironment('SUPABASE_SERVICE_ROLE_KEY');
  const forwardedIp = request.headers.get('cf-connecting-ip')
    || request.headers.get('x-real-ip')
    || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown';
  const ipHash = await hashValue(forwardedIp, serviceKey);
  if (!await consumeLimit('ip', ipHash, 5, 3600)) {
    throw Object.assign(new Error('Too many requests from this network. Please try again later.'), { status: 429 });
  }

  let existing = await findExistingRequest(email);
  if (existing?.status === 'pending') {
    if (!existing.owner_notified_at) await notifyOwner(existing);
    return genericSuccess;
  }
  if (existing?.status === 'approved') return genericSuccess;

  const emailHash = await hashValue(email, serviceKey);
  if (!await consumeLimit('email', emailHash, 1, 86400)) {
    throw Object.assign(new Error('A request from this email was recently submitted. Please try again later.'), { status: 429 });
  }

  if (existing?.status === 'denied') {
    const reopened = await serviceRequest(
      `/rest/v1/project_evidence_access_requests?id=eq.${encodeURIComponent(existing.id)}&status=eq.denied`,
      {
        method: 'PATCH',
        body: {
          display_name: name,
          message,
          status: 'pending',
          submitted_at: new Date().toISOString(),
          resolved_at: null,
          resolved_by: null,
          auth_user_id: null,
          owner_notified_at: null
        },
        headers: { Prefer: 'return=representation' }
      }
    );
    existing = reopened[0] || await findExistingRequest(email);
    if (!existing || existing.status !== 'pending') return genericSuccess;
  } else if (!existing) {
    try {
      const created = await serviceRequest('/rest/v1/project_evidence_access_requests', {
        method: 'POST',
        body: { email, display_name: name, message },
        headers: { Prefer: 'return=representation' }
      });
      existing = created[0];
    } catch (error) {
      const racedRequest = await findExistingRequest(email);
      if (!racedRequest) throw error;
      existing = racedRequest;
    }
  }

  if (existing?.status === 'pending' && !existing.owner_notified_at) await notifyOwner(existing);
  return genericSuccess;
}

Deno.serve(async (request) => {
  const cors = getCorsHeaders(request);
  if (!cors) return jsonResponse(request, { error: 'Origin not allowed.' }, 403);
  if (request.method === 'OPTIONS') return optionsResponse(request);
  if (request.method !== 'POST') return jsonResponse(request, { error: 'Method not allowed.' }, 405);

  try {
    requiredEnvironment('RESEND_API_KEY');
    requiredEnvironment('RESEND_FROM_EMAIL');
    requiredEnvironment('OWNER_NOTIFICATION_EMAIL');
    validateSiteUrl();
    if (Number(request.headers.get('content-length') || 0) > 12000) {
      return jsonResponse(request, { error: 'Request is too large.' }, 413);
    }
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).length > 12000) {
      return jsonResponse(request, { error: 'Request is too large.' }, 413);
    }
    let body;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return jsonResponse(request, { error: 'Request body must be valid JSON.' }, 400);
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return jsonResponse(request, { error: 'Invalid request body.' }, 400);
    }
    return jsonResponse(request, await processRequest(body, request), 202);
  } catch (error) {
    const status = Number(error?.status) || 500;
    if (status >= 500) console.error('Evidence access request failed:', error?.message || error);
    const message = status >= 500
      ? 'The request could not be completed. Please try again later.'
      : error.message;
    return jsonResponse(request, { error: message }, status);
  }
});
