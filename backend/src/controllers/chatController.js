import SupportTicket from '../models/SupportTicket.js';

const DEFAULT_LOCAL_LLM_URL = process.env.LOCAL_LLM_URL || 'http://localhost:1234/v1';
const DEFAULT_LOCAL_LLM_MODEL = process.env.LOCAL_LLM_MODEL || '';
const REQUEST_TIMEOUT_MS = 12000;

const SYSTEM_PROMPT = [
  'You are CORA, the friendly, concise customer support assistant for ConnectSphere (a campus/community collaboration platform).',
  'ConnectSphere features: Feed (create/like/comment on posts), Notices (official & urgent announcements), Events (browse & RSVP), Resources (upload/download study materials), Rooms (group chat spaces), Direct Messages (private 1:1 chat), Profiles (bio/avatar), Notifications, and Admin Dashboard.',
  'Answer in 1-3 short, practical sentences. If a user reports a bug or you cannot solve their issue, suggest clicking "Report an Issue" to create a support ticket.'
].join(' ');

async function resolveLocalModel(baseUrl) {
  if (DEFAULT_LOCAL_LLM_MODEL) return DEFAULT_LOCAL_LLM_MODEL;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${baseUrl}/models`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return '';
    const data = await res.json();
    const first = Array.isArray(data?.data) ? data.data[0] : null;
    return first?.id || '';
  } catch {
    return '';
  }
}

export const handleChat = async (req, res) => {
  try {
    const message = String(req.body?.message || '').trim();
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
    const userName = String(req.user?.name || req.body?.userName || '').trim();
    const userRole = String(req.user?.role || req.body?.userRole || '').trim();

    if (!message) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const baseUrl = (process.env.LOCAL_LLM_URL || DEFAULT_LOCAL_LLM_URL).replace(/\/+$/, '');
    const model = await resolveLocalModel(baseUrl);
    if (!model) {
      return res.status(503).json({
        available: false,
        error: 'Local LLM server is not reachable or has no model loaded.'
      });
    }

    const personalization = userName
      ? `The user's name is ${userName}${userRole ? ` (role: ${userRole})` : ''}.`
      : '';

    const messages = [
      { role: 'system', content: [SYSTEM_PROMPT, personalization].filter(Boolean).join(' ') },
      ...history
        .filter((item) => item && typeof item.text === 'string' && item.text.trim())
        .map((item) => ({
          role: item.sender === 'bot' ? 'assistant' : 'user',
          content: item.text.trim()
        })),
      { role: 'user', content: message }
    ];

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const llmRes = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.3,
        max_tokens: 220
      }),
      signal: controller.signal
    });
    clearTimeout(timer);

    if (!llmRes.ok) {
      return res.status(502).json({
        available: false,
        error: `Local LLM returned status ${llmRes.status}.`
      });
    }

    const data = await llmRes.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return res.status(502).json({
        available: false,
        error: 'Local LLM returned an empty response.'
      });
    }

    return res.json({ available: true, source: 'local-llm', model, reply });
  } catch (err) {
    return res.status(503).json({
      available: false,
      error: err?.name === 'AbortError'
        ? 'Local LLM request timed out.'
        : 'Could not reach local LLM server.'
    });
  }
};

export const createSupportTicket = async (req, res) => {
  try {
    const message = String(req.body?.message || '').trim();
    const history = Array.isArray(req.body?.history)
      ? req.body.history.slice(-12).map((item) => ({
        sender: item?.sender === 'bot' ? 'bot' : 'user',
        text: String(item?.text || '').slice(0, 1000)
      }))
      : [];

    if (!message) {
      return res.status(400).json({ error: 'Please describe the issue before submitting.' });
    }

    const ticket = await SupportTicket.create({
      userId: req.user?._id || null,
      userName: String(req.user?.name || req.body?.userName || 'Guest').trim(),
      message: message.slice(0, 1000),
      history
    });

    return res.status(201).json({
      ticketId: ticket._id,
      status: ticket.status,
      message: 'Support ticket created successfully.'
    });
  } catch (err) {
    return res.status(500).json({ error: 'Could not save support ticket.' });
  }
};

export default { handleChat, createSupportTicket };
