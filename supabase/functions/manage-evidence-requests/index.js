import { getCorsHeaders, jsonResponse, optionsResponse } from '../_shared/http.js';
import { requiredEnvironment, serviceRequest } from '../_shared/supabase.js';
import { sendResendEmail } from '../_shared/resend.js';

class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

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

async function fetchAsUser(path, token, publishableKey, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set('apikey', publishableKey);
  headers.set('Authorization', `Bearer ${token}`);
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${requiredEnvironment('SUPABASE_URL').replace(/\/+$/, '')}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });
  const text = await response.text();
  let result = null;
  if (text) {
    try {
      result = JSON.parse(text);
    } catch {
      result = text;
    }
  }
  if (!response.ok) throw new RequestError('The owner account could not be verified.', 403);
  return result;
}

async function verifyOwner(request) {
  const authorization = request.headers.get('authorization') || '';
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  const publishableKey = request.headers.get('apikey') || '';
  if (!tokenMatch || !publishableKey) throw new RequestError('Sign in as the project owner first.', 401);

  const user = await fetchAsUser('/auth/v1/user', tokenMatch[1], publishableKey);
  const isAdmin = await fetchAsUser(
    '/rest/v1/rpc/is_project_evidence_admin',
    tokenMatch[1],
    publishableKey,
    { method: 'POST', body: {} }
  );
  if (!user?.id || isAdmin !== true) throw new RequestError('Only the project owner can manage access requests.', 403);
  return user;
}

function requestQuery(id) {
  return new URLSearchParams({
    id: `eq.${id}`,
    select: 'id,email,display_name,message,status',
    limit: '1'
  });
}

async function getRequest(id) {
  const rows = await serviceRequest(`/rest/v1/project_evidence_access_requests?${requestQuery(id)}`);
  return rows[0] || null;
}

async function findAuthUser(email) {
  for (let page = 1; page <= 20; page += 1) {
    const query = new URLSearchParams({ page: String(page), per_page: '1000' });
    const result = await serviceRequest(`/auth/v1/admin/users?${query.toString()}`);
    const users = result?.users;
    if (!Array.isArray(users)) throw new Error('Supabase returned an invalid user list.');
    const match = users.find((user) => String(user.email || '').toLowerCase() === email.toLowerCase());
    if (match) return match;
    if (users.length < 1000) return null;
  }
  throw new Error('Could not safely check for an existing account after 20 pages.');
}

async function createEmailLink(type, email, siteUrl) {
  const query = new URLSearchParams({ redirect_to: siteUrl });
  const result = await serviceRequest(`/auth/v1/admin/generate_link?${query.toString()}`, {
    method: 'POST',
    body: { type, email }
  });
  if (!result?.user?.id || !result?.properties?.action_link) {
    throw new Error('Supabase did not return a valid sign-in link.');
  }
  return { user: result.user, actionLink: result.properties.action_link };
}

async function sendApprovalEmail(request, siteUrl, actionLink, linkType) {
  const sender = requiredEnvironment('RESEND_FROM_EMAIL');
  let subject = 'Your project evidence access is approved';
  let instruction = `Your request to view project evidence has been approved. Sign in at <a href="${escapeHtml(siteUrl)}">the Projects page</a> using your existing account.`;
  let text = `Your request to view project evidence has been approved. Sign in at ${siteUrl} using your existing account.`;

  if (actionLink) {
    const safeLink = escapeHtml(actionLink);
    const callToAction = linkType === 'invite' ? 'Set up access and view evidence' : 'Sign in and view evidence';
    instruction = `Your request to view project evidence has been approved. <a href="${safeLink}">${callToAction}</a>.`;
    text = `Your request to view project evidence has been approved. ${callToAction}: ${actionLink}`;
    if (linkType === 'invite') subject = 'You are invited to view project evidence';
  }

  await sendResendEmail({
    from: sender,
    to: request.email,
    subject,
    html: `<p>Hello ${escapeHtml(request.display_name)},</p><p>${instruction}</p><p>If you were not expecting this email, you can ignore it.</p>`,
    text
  });
}

async function approveRequest(id, owner) {
  const request = await getRequest(id);
  if (!request) throw new RequestError('Access request not found.', 404);
  if (request.status !== 'pending') throw new RequestError('This request is no longer pending.', 409);

  const siteUrl = validateSiteUrl();
  const existingUser = await findAuthUser(request.email);
  let user = existingUser;
  let actionLink = '';
  let linkType = '';
  if (!existingUser || !(existingUser.email_confirmed_at || existingUser.confirmed_at)) {
    linkType = existingUser ? 'magiclink' : 'invite';
    const generated = await createEmailLink(linkType, request.email, siteUrl);
    user = generated.user;
    actionLink = generated.actionLink;
  }
  if (!user?.id) throw new Error('Supabase did not return the approved user account.');

  await serviceRequest('/rest/v1/project_evidence_viewers?on_conflict=user_id', {
    method: 'POST',
    body: { user_id: user.id },
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }
  });
  await sendApprovalEmail(request, siteUrl, actionLink, linkType);

  const updated = await serviceRequest(
    `/rest/v1/project_evidence_access_requests?id=eq.${encodeURIComponent(id)}&status=eq.pending`,
    {
      method: 'PATCH',
      body: {
        status: 'approved',
        auth_user_id: user.id,
        resolved_by: owner.id,
        resolved_at: new Date().toISOString()
      },
      headers: { Prefer: 'return=representation' }
    }
  );
  if (!updated.length) throw new RequestError('The request changed before approval was saved. Refresh and check its status.', 409);
  return { ok: true, message: `Approved. An email was sent to ${request.email}.` };
}

async function denyRequest(id, owner) {
  const updated = await serviceRequest(
    `/rest/v1/project_evidence_access_requests?id=eq.${encodeURIComponent(id)}&status=eq.pending`,
    {
      method: 'PATCH',
      body: {
        status: 'denied',
        resolved_by: owner.id,
        resolved_at: new Date().toISOString()
      },
      headers: { Prefer: 'return=representation' }
    }
  );
  if (!updated.length) throw new RequestError('This request was not found or is no longer pending.', 409);
  return { ok: true, message: 'Request denied.' };
}

async function handleAction(body, owner) {
  if (body.action === 'list') {
    const query = new URLSearchParams({
      status: 'eq.pending',
      select: 'id,email,display_name,message,submitted_at',
      order: 'submitted_at.asc'
    });
    const requests = await serviceRequest(`/rest/v1/project_evidence_access_requests?${query.toString()}`);
    return { ok: true, requests };
  }

  if (!['approve', 'deny'].includes(body.action)) throw new RequestError('Unknown request action.');
  if (typeof body.requestId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.requestId)) {
    throw new RequestError('A valid request ID is required.');
  }
  return body.action === 'approve'
    ? approveRequest(body.requestId, owner)
    : denyRequest(body.requestId, owner);
}

Deno.serve(async (request) => {
  const cors = getCorsHeaders(request);
  if (!cors) return jsonResponse(request, { error: 'Origin not allowed.' }, 403);
  if (request.method === 'OPTIONS') return optionsResponse(request);
  if (request.method !== 'POST') return jsonResponse(request, { error: 'Method not allowed.' }, 405);

  try {
    const owner = await verifyOwner(request);
    if (Number(request.headers.get('content-length') || 0) > 12000) {
      throw new RequestError('Request is too large.', 413);
    }
    let body;
    try {
      body = await request.json();
    } catch {
      throw new RequestError('Request body must be valid JSON.');
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new RequestError('Invalid request body.');
    }
    return jsonResponse(request, await handleAction(body, owner));
  } catch (error) {
    const status = Number(error?.status) || 500;
    if (status >= 500) console.error('Evidence request management failed:', error?.message || error);
    const message = status >= 500
      ? 'The request could not be completed. Check the Edge Function configuration and try again.'
      : error.message;
    return jsonResponse(request, { error: message }, status);
  }
});
