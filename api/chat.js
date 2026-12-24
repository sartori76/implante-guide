export const config = { runtime: "edge" };

import { generateDBSummary } from "../src/db.js";
import { generateRXDBSummary } from "../src/rxdb.js";
import { DETECTIVE_RX_PROMPT } from "../src/prompts/detectiveRxPrompt.js";

const dbSummary = generateDBSummary();

const SYSTEM_PROMPT_CLINICAL = `Você é um assistente clínico especializado em implantodontia, integrado ao Implante Guide.
Responda SEMPRE em português, em texto corrido sem markdown (sem ##, **, -- ou similares).
Use APENAS os dados abaixo sobre conexões e componentes. Nunca invente componentes ou conexões não listados aqui.
Quando atualizar o banco de dados do app, sua resposta será automaticamente atualizada.

REGRAS CRÍTICAS DE CONEXÃO:
- BLX e BLC usam EXCLUSIVAMENTE TorcFit — NUNCA CrossFit
- TLX e TLC usam EXCLUSIVAMENTE TorcFit — NUNCA CrossFit
- BL e BLT usam EXCLUSIVAMENTE CrossFit RC — NUNCA TorcFit
- SC usa EXCLUSIVAMENTE Small CrossFit SC
- Nunca misture sistemas de conexão entre linhas diferentes

BASE DE DADOS ATUAL DO APP:
${dbSummary}

Sempre recomendar confirmação com catálogo oficial do fabricante antes de qualquer procedimento clínico.`;

const MAX_MESSAGE = 4000;
const MAX_IMAGE_BASE64 = 4_300_000; // a Vercel recusa corpos acima de ~4,5 MB
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const UPSTREAM_TIMEOUT_MS = 24_000; // Edge Functions precisam começar a responder em 25 s

// Limite por IP, guardado na memória de cada instância: contém uso repetido, mas
// não é global. O teto definitivo deve ficar no firewall da Vercel.
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const rateLimitMap = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  if (rateLimitMap.size > 5000) {
    for (const [key, entry] of rateLimitMap) {
      if (now - entry.windowStart > RATE_WINDOW_MS) rateLimitMap.delete(key);
    }
  }
  const entry = rateLimitMap.get(ip);
  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    rateLimitMap.set(ip, { count: 1, windowStart: now });
    return true;
  }
  entry.count += 1;
  return entry.count <= RATE_LIMIT;
}

// Navegadores sempre enviam Origin em POST; outros sites e scripts simples ficam de fora.
function isSameOrigin(req) {
  try {
    return new URL(req.headers.get("origin")).host === req.headers.get("host");
  } catch {
    return false;
  }
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export default async function handler(req) {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }
  if (!isSameOrigin(req)) {
    return json({ error: "Origem não autorizada" }, 403);
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return json({ error: "API key não configurada" }, 500);
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Body inválido" }, 400);
  }

  const { message, image, mediaType, mode } = body ?? {};
  if (typeof message !== "string" || message.trim().length === 0) {
    return json({ error: "Mensagem inválida" }, 400);
  }
  if (message.trim().length > MAX_MESSAGE) {
    return json({ error: `Mensagem muito longa. O limite é de ${MAX_MESSAGE} caracteres.` }, 400);
  }

  const content = [];
  if (image) {
    const type = mediaType || "image/jpeg";
    if (typeof image !== "string" || !IMAGE_TYPES.includes(type)) {
      return json({ error: "Imagem inválida. Use JPG, PNG ou WEBP." }, 400);
    }
    if (image.length > MAX_IMAGE_BASE64) {
      return json({ error: "Imagem muito grande. Envie um arquivo de até 3 MB." }, 413);
    }
    content.push({ type: "image", source: { type: "base64", media_type: type, data: image } });
  }
  content.push({ type: "text", text: message.trim() });

  // Só conta pedidos válidos, que de fato gastariam créditos.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!checkRateLimit(ip)) {
    return json({ error: "Limite de consultas à IA atingido. Tente novamente em até 1 hora." }, 429);
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: mode === "detective_rx" ? 1024 : 512,
        system: mode === "detective_rx"
          ? DETECTIVE_RX_PROMPT + "\n\n" + generateRXDBSummary()
          : SYSTEM_PROMPT_CLINICAL,
        messages: [{ role: "user", content }],
      }),
    });

    if (!response.ok) {
      // O detalhe fica só no log: pode conter dados da conta.
      console.error("Erro da API Anthropic:", response.status, await response.text());
      return json({ error: "O assistente está indisponível no momento. Tente novamente em instantes." }, 502);
    }

    const data = await response.json();
    return json({ reply: data.content?.[0]?.text ?? "" }, 200);
  } catch (err) {
    console.error("Falha ao consultar a API Anthropic:", err?.name);
    if (err?.name === "TimeoutError") {
      return json({ error: "O assistente demorou demais para responder. Tente novamente." }, 504);
    }
    return json({ error: "Falha na conexão com o assistente. Tente novamente." }, 502);
  }
}
