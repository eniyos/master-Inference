export type AiProviderId =
  | "auto"
  | "ollama"
  | "vllm"
  | "sglang"
  | "lmstudio"
  | "huggingface"
  | "groq"
  | "openrouter"
  | "custom";

export interface AiProviderPreset {
  id: AiProviderId;
  label: string;
  baseUrl: string;
  defaultModel: string;
  requiresKey: boolean;
  note: string;
}

export interface AskClientConfig {
  provider: AiProviderId;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export const DEFAULT_ASK_CONFIG: AskClientConfig = {
  provider: "auto",
  baseUrl: "",
  model: "",
  apiKey: "",
};

export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  {
    id: "auto",
    label: "Auto (Env or Guide RAG)",
    baseUrl: "",
    defaultModel: "",
    requiresKey: false,
    note: "Uses server env vars (AI_BASE_URL, HF_TOKEN, GROQ_API_KEY, etc.) if set; otherwise runs the built-in Guide RAG.",
  },
  {
    id: "ollama",
    label: "Ollama (Local)",
    baseUrl: "http://localhost:11434/v1",
    defaultModel: "llama3.2",
    requiresKey: false,
    note: "Local open-weight models via Ollama’s OpenAI-compatible endpoint (OLLAMA_ORIGINS not required via /api/ask).",
  },
  {
    id: "vllm",
    label: "vLLM (Open-source server)",
    baseUrl: "http://localhost:8000/v1",
    defaultModel: "Qwen/Qwen2.5-7B-Instruct",
    requiresKey: false,
    note: "Self-hosted vLLM OpenAI-compatible server.",
  },
  {
    id: "sglang",
    label: "SGLang (Open-source server)",
    baseUrl: "http://localhost:30000/v1",
    defaultModel: "Qwen/Qwen2.5-7B-Instruct",
    requiresKey: false,
    note: "Self-hosted SGLang runtime endpoint.",
  },
  {
    id: "lmstudio",
    label: "LM Studio (Local)",
    baseUrl: "http://localhost:1234/v1",
    defaultModel: "local-model",
    requiresKey: false,
    note: "LM Studio local developer server.",
  },
  {
    id: "huggingface",
    label: "Hugging Face Router",
    baseUrl: "https://router.huggingface.co/v1",
    defaultModel: "Qwen/Qwen2.5-72B-Instruct",
    requiresKey: true,
    note: "Open-weight models on Hugging Face Inference Providers with an HF token.",
  },
  {
    id: "groq",
    label: "Groq (Open weights)",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    requiresKey: true,
    note: "Fast Llama / Qwen / Mixtral inference via Groq.",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "meta-llama/llama-3.3-70b-instruct:free",
    requiresKey: true,
    note: "Open-weight and free-tier models via OpenRouter.",
  },
  {
    id: "custom",
    label: "Custom OpenAI-compatible",
    baseUrl: "",
    defaultModel: "",
    requiresKey: false,
    note: "Any OpenAI /v1/chat/completions endpoint.",
  },
];

export interface ResolvedBackend {
  kind: "openai-compatible" | "rag";
  providerLabel: string;
  baseUrl?: string;
  model: string;
  apiKey?: string;
}

const BLOCKED_HOSTS = new Set([
  "169.254.169.254",
  "metadata.google.internal",
  "metadata.goog",
]);

export function validateEndpointUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const host = u.hostname.toLowerCase();
    if (BLOCKED_HOSTS.has(host) || host.startsWith("169.254.")) return null;
    return u.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export function buildChatCompletionsUrl(baseUrl: string): string {
  const clean = baseUrl.trim().replace(/\/+$/, "");
  if (clean.endsWith("/chat/completions")) return clean;
  if (clean.endsWith("/v1")) return `${clean}/chat/completions`;
  return `${clean}/v1/chat/completions`;
}

export function resolveServerEnvBackend(): ResolvedBackend {
  const aiBase = process.env.AI_BASE_URL?.trim();
  const aiKey = process.env.AI_API_KEY?.trim();
  const aiModel = process.env.AI_MODEL?.trim();
  const aiProvider = process.env.AI_PROVIDER?.trim();

  if (aiBase) {
    return {
      kind: "openai-compatible",
      providerLabel: aiProvider || "OpenAI-compatible API",
      baseUrl: aiBase,
      model: aiModel || "Qwen/Qwen2.5-7B-Instruct",
      apiKey: aiKey,
    };
  }

  if (process.env.OLLAMA_HOST?.trim()) {
    return {
      kind: "openai-compatible",
      providerLabel: "Ollama",
      baseUrl: process.env.OLLAMA_HOST.trim(),
      model: aiModel || process.env.OLLAMA_MODEL?.trim() || "llama3.2",
    };
  }

  if (process.env.HF_TOKEN?.trim()) {
    return {
      kind: "openai-compatible",
      providerLabel: "Hugging Face",
      baseUrl: "https://router.huggingface.co/v1",
      model: aiModel || "Qwen/Qwen2.5-72B-Instruct",
      apiKey: process.env.HF_TOKEN.trim(),
    };
  }

  if (process.env.GROQ_API_KEY?.trim()) {
    return {
      kind: "openai-compatible",
      providerLabel: "Groq",
      baseUrl: "https://api.groq.com/openai/v1",
      model: aiModel || "llama-3.3-70b-versatile",
      apiKey: process.env.GROQ_API_KEY.trim(),
    };
  }

  if (process.env.OPENROUTER_API_KEY?.trim()) {
    return {
      kind: "openai-compatible",
      providerLabel: "OpenRouter",
      baseUrl: "https://openrouter.ai/api/v1",
      model: aiModel || "meta-llama/llama-3.3-70b-instruct:free",
      apiKey: process.env.OPENROUTER_API_KEY.trim(),
    };
  }

  if (process.env.OPENAI_BASE_URL?.trim()) {
    return {
      kind: "openai-compatible",
      providerLabel: "OpenAI-compatible API",
      baseUrl: process.env.OPENAI_BASE_URL.trim(),
      model: aiModel || process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
      apiKey: process.env.OPENAI_API_KEY?.trim(),
    };
  }

  return {
    kind: "rag",
    providerLabel: "Guide RAG",
    model: "master-inference-index",
  };
}
