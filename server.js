import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import OpenAI from 'openai';
import { SYSTEM_PROMPT, buildUserPrompt } from './prompt.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT || 3000);
const maxOutputTokens = Number(process.env.MAX_OUTPUT_TOKENS || 12000);
const rateLimitPerHour = Number(process.env.RATE_LIMIT_PER_HOUR || 20);
const accessToken = process.env.APP_ACCESS_TOKEN || '';
const model = process.env.OPENAI_MODEL || 'gpt-4.1';

const client = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      "script-src": ["'self'"],
      "style-src": ["'self'", "'unsafe-inline'"],
      "img-src": ["'self'", "data:"]
    }
  }
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Simple in-memory rate limiter. For high traffic, replace with Redis or platform-level rate limiting.
const requestCounts = new Map();
function rateLimit(req, res, next) {
  const ip = req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const item = requestCounts.get(ip) || { count: 0, resetAt: now + windowMs };
  if (now > item.resetAt) {
    item.count = 0;
    item.resetAt = now + windowMs;
  }
  item.count += 1;
  requestCounts.set(ip, item);

  if (item.count > rateLimitPerHour) {
    return res.status(429).json({ error: '요청이 너무 많습니다. 잠시 후 다시 시도하세요.' });
  }
  next();
}

function requireAccessCode(req, res, next) {
  if (!accessToken) return next();
  const provided = req.headers['x-app-token'];
  if (provided !== accessToken) {
    return res.status(401).json({ error: '접근 코드가 올바르지 않습니다.' });
  }
  next();
}

function sanitizeInput(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function normalizePayload(body) {
  return {
    topic: sanitizeInput(body.topic, 4000),
    background: sanitizeInput(body.background, 4000),
    issues: sanitizeInput(body.issues, 3000),
    goal: sanitizeInput(body.goal, 3000),
    depth: ['compact', 'standard', 'detailed'].includes(body.depth) ? body.depth : 'standard'
  };
}

function extractOutputText(response) {
  if (response.output_text) return response.output_text;
  const chunks = [];
  for (const item of response.output || []) {
    if (item.type === 'message') {
      for (const content of item.content || []) {
        if (content.type === 'output_text' && content.text) chunks.push(content.text);
      }
    }
  }
  return chunks.join('\n');
}

app.get('/healthz', (req, res) => {
  res.status(200).json({ ok: true, service: 'mprs-debate-app' });
});

app.get('/api/config', (req, res) => {
  res.json({
    requiresAccessCode: Boolean(accessToken),
    hasOpenAIKey: Boolean(process.env.OPENAI_API_KEY),
    model,
    maxOutputTokens,
    rateLimitPerHour
  });
});

app.post('/api/prompt', requireAccessCode, (req, res) => {
  const payload = normalizePayload(req.body || {});
  if (!payload.topic) {
    return res.status(400).json({ error: '토론 주제를 입력하세요.' });
  }

  const prompt = `${SYSTEM_PROMPT}\n\n${buildUserPrompt(payload)}`;
  res.json({ prompt });
});

app.post('/api/debate', rateLimit, requireAccessCode, async (req, res) => {
  const payload = normalizePayload(req.body || {});
  if (!payload.topic) {
    return res.status(400).json({ error: '토론 주제를 입력하세요.' });
  }

  if (!client) {
    return res.status(500).json({ error: '서버에 OPENAI_API_KEY가 설정되어 있지 않습니다. .env 또는 배포 환경 변수를 확인하세요.' });
  }

  try {
    const response = await client.responses.create({
      model,
      instructions: SYSTEM_PROMPT,
      input: buildUserPrompt(payload),
      temperature: 0.35,
      max_output_tokens: maxOutputTokens,
      store: false
    });

    const text = extractOutputText(response);
    if (!text) {
      return res.status(502).json({ error: '모델 응답에서 텍스트를 찾지 못했습니다.', raw: response });
    }

    res.json({ result: text, model: response.model || model, id: response.id });
  } catch (error) {
    console.error(error);
    const message = error?.response?.data?.error?.message || error?.message || '생성 중 오류가 발생했습니다.';
    res.status(500).json({ error: message });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, () => {
  console.log(`MPRS debate app running at http://localhost:${port}`);
});
