import { requiredEnvironment } from './supabase.js';

export async function sendResendEmail({ from, to, subject, html, text, replyTo }) {
  const headers = {
    Authorization: `Bearer ${requiredEnvironment('RESEND_API_KEY')}`,
    'Content-Type': 'application/json'
  };
  const payload = { from, to, subject, html, text };
  if (replyTo) payload.reply_to = replyTo;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    throw new Error(`Resend could not send the email (HTTP ${response.status}).`);
  }
}
