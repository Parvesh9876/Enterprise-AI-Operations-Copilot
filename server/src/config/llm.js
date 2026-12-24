import Groq from 'groq-sdk';

let cachedGroqClient = null;
let cachedGroqKey = null;

export function getLlmConfig() {
  const provider = (process.env.LLM_PROVIDER || 'groq').trim().toLowerCase();

  if (provider === 'gemini') {
    const apiKey = process.env.GEMINI_API_KEY || '';
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const configured = Boolean(apiKey && !apiKey.startsWith('your_'));
    return { provider: 'gemini', apiKey, model, configured };
  }

  const apiKey = process.env.GROQ_API_KEY || '';
  const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  const configured = Boolean(apiKey && apiKey !== 'your_groq_api_key_here' && !apiKey.startsWith('your_'));
  return { provider: 'groq', apiKey, model, configured };
}

export function getGroqConfig() {
  return getLlmConfig();
}

export function getGroqClient() {
  const { apiKey, configured } = getLlmConfig();
  if (!configured) {
    const err = new Error(
      'GROQ_API_KEY is not configured. Set a valid key in server/.env to enable AI agent orchestration.'
    );
    err.statusCode = 503;
    err.code = 'LLM_NOT_CONFIGURED';
    throw err;
  }
  if (!cachedGroqClient || cachedGroqKey !== apiKey) {
    cachedGroqClient = new Groq({ apiKey });
    cachedGroqKey = apiKey;
  }
  return cachedGroqClient;
}

async function createGeminiCompletion({ apiKey, model, messages, tools, toolChoice, responseFormat }) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
  const body = {
    model,
    messages,
    temperature: 0.1
  };
  if (tools && tools.length > 0) {
    body.tools = tools;
    body.tool_choice = toolChoice;
  }
  if (responseFormat) {
    body.response_format = responseFormat;
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Gemini API HTTP ${res.status}: ${text.slice(0, 300)}`);
  }

  return res.json();
}

export async function createChatCompletion({ messages, tools, toolChoice = 'auto', responseFormat }) {
  const cfg = getLlmConfig();

  if (!cfg.configured) {
    const keyName = cfg.provider === 'gemini' ? 'GEMINI_API_KEY' : 'GROQ_API_KEY';
    const err = new Error(
      `${keyName} is not configured for LLM_PROVIDER=${cfg.provider}. Set a valid key in server/.env.`
    );
    err.statusCode = 503;
    err.code = 'LLM_NOT_CONFIGURED';
    throw err;
  }

  if (cfg.provider === 'gemini') {
    return createGeminiCompletion({
      apiKey: cfg.apiKey,
      model: cfg.model,
      messages,
      tools,
      toolChoice,
      responseFormat
    });
  }

  const client = getGroqClient();
  const payload = {
    model: cfg.model,
    messages,
    temperature: 0.1
  };
  if (tools && tools.length > 0) {
    payload.tools = tools;
    payload.tool_choice = toolChoice;
  }
  if (responseFormat) {
    payload.response_format = responseFormat;
  }

  return client.chat.completions.create(payload);
}
