/**
 * Nitin Systems - Server-Side Lead Proxy
 * Endpoint: /api/lead
 * Security: Hides Make.com webhook URL and origin_token server-side in Vercel env vars,
 * enforces origin allowlist, payload size caps, field validation, honeypot filtering,
 * and warm-instance rate limiting while preserving Make.com payload compatibility.
 */

const ALLOWED_ORIGINS = new Set([
  'https://www.nitinsystems.com',
  'https://nitinsystems.com'
]);

const ALLOWED_EVENTS = new Set([
  'audit_form_submission',
  'ai_agent_consultation',
  'ai_agent_consultation_update'
]);

const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_SUBMISSIONS_PER_WINDOW = 5;
const rateBuckets = new Map();

function isOriginAllowed(origin) {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown';
}

function isRateLimited(ip) {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    rateBuckets.set(ip, { windowStart: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_SUBMISSIONS_PER_WINDOW;
}

function cleanText(val, maxLen = 500) {
  if (val === undefined || val === null) return '';
  return String(val).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, maxLen);
}

function isValidWorkEmail(email) {
  if (!email || email.length < 6 || email.length > 254) return false;
  const lower = email.toLowerCase();
  if (lower.includes('not provided') || lower.endsWith('@example.com')) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lower);
}

export default async function handler(req, res) {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');

  if (origin && isOriginAllowed(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');

  if (req.method === 'OPTIONS') {
    return isOriginAllowed(origin) ? res.status(204).end() : res.status(403).end();
  }

  if (origin && !isOriginAllowed(origin)) {
    return res.status(403).json({ error: 'Origin not allowed.' });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    return res.status(429).json({ error: 'Too many submissions. Please try again shortly.' });
  }

  const webhookUrl = process.env.MAKE_LEAD_WEBHOOK_URL;
  if (!webhookUrl) {
    console.error('[Nitin Systems Lead Proxy] MAKE_LEAD_WEBHOOK_URL is not configured.');
    return res.status(503).json({ error: 'Lead dispatch service not configured.' });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      if (body.length > 32768) {
        return res.status(413).json({ error: 'Payload too large.' });
      }
      body = JSON.parse(body);
    } else if (body && typeof body === 'object') {
      if (JSON.stringify(body).length > 32768) {
        return res.status(413).json({ error: 'Payload too large.' });
      }
    } else {
      return res.status(400).json({ error: 'Invalid JSON body.' });
    }

    const rawLead = body.lead_data;
    if (!rawLead || typeof rawLead !== 'object') {
      return res.status(400).json({ error: 'Missing lead_data object.' });
    }

    // Server-side honeypot drop (returns clean 200 without burning Make.com operations)
    if (cleanText(rawLead.system_security_check, 100) !== '') {
      return res.status(200).json({ ok: true });
    }

    const event = ALLOWED_EVENTS.has(body.event) ? body.event : 'audit_form_submission';
    const workEmail = cleanText(rawLead.work_email, 254).toLowerCase();

    if (!isValidWorkEmail(workEmail)) {
      return res.status(400).json({ error: 'Valid work email is required.' });
    }

    const originToken = process.env.MAKE_ORIGIN_TOKEN || 'ns_enterprise_secure_token_2026';

    const sanitizedLeadData = {
      project_type: cleanText(rawLead.project_type, 200) || 'General Inquiry',
      service_interest: cleanText(rawLead.service_interest, 200) || 'general',
      full_name: cleanText(rawLead.full_name, 150) || 'Inbound Prospect',
      work_email: workEmail,
      company_name: cleanText(rawLead.company_name, 200) || 'Undisclosed',
      industry_type: cleanText(rawLead.industry_type, 150) || 'B2B Services',
      current_tech_stack: cleanText(rawLead.current_tech_stack, 400) || 'Undisclosed',
      operational_bottleneck: cleanText(rawLead.operational_bottleneck, 2500) || 'Not specified',
      system_security_check: '',
      origin_token: originToken
    };

    if (rawLead.previous_email !== undefined) {
      sanitizedLeadData.previous_email = cleanText(rawLead.previous_email, 254).toLowerCase();
    }
    if (rawLead.conversation_transcript !== undefined) {
      sanitizedLeadData.conversation_transcript = cleanText(rawLead.conversation_transcript, 10000);
    }

    const forwardPayload = {
      event,
      idempotency_key: cleanText(body.idempotency_key, 120) || `srv_${Date.now()}`,
      submitted_at: cleanText(body.submitted_at, 64) || new Date().toISOString(),
      source_page: cleanText(body.source_page, 500) || 'https://www.nitinsystems.com',
      lead_data: sanitizedLeadData
    };

    if (typeof body.is_update === 'boolean') {
      forwardPayload.is_update = body.is_update;
    }
    if (body.previous_email !== undefined) {
      forwardPayload.previous_email = cleanText(body.previous_email, 254).toLowerCase();
    }
    if (body.lead_source !== undefined) {
      forwardPayload.lead_source = cleanText(body.lead_source, 100);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const makeRes = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(forwardPayload),
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!makeRes.ok && makeRes.status !== 204) {
        console.error('[Nitin Systems Lead Proxy] Upstream returned non-OK status:', makeRes.status);
        return res.status(502).json({ error: 'Upstream delivery failed.' });
      }

      return res.status(200).json({ ok: true });
    } catch (upstreamErr) {
      clearTimeout(timeout);
      console.error('[Nitin Systems Lead Proxy] Upstream request error:', upstreamErr.message);
      return res.status(504).json({ error: 'Upstream delivery timeout.' });
    }
  } catch (err) {
    console.error('[Nitin Systems Lead Proxy Error]', err.message);
    return res.status(400).json({ error: 'Invalid submission payload.' });
  }
}
