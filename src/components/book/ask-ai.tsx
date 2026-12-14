"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import {
  ArrowDownSIcon,
  AskAiIcon,
  CheckIcon,
  CloseIcon,
  CornerDownLeftIcon,
  DeleteBinIcon,
  FileCopyIcon,
  FileTextIcon,
  LayoutColumnIcon,
  SearchIcon,
  SettingsIcon,
  StopFillIcon,
} from "@/components/icons";
import { BodyLink } from "@/components/book/body-link";
import { useReducedMotion } from "@/components/book/stage";
import { Swap } from "@/components/book/swap";
import { Button } from "@/components/ui/button";
import {
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
  Kbd,
} from "@/components/ui/input-group";
import {
  AI_PROVIDER_PRESETS,
  type AiProviderId,
  type AskClientConfig,
  DEFAULT_ASK_CONFIG,
} from "@/lib/ai-providers";
import { CURRICULUM } from "@/lib/curriculum";
import { cn } from "@/lib/utils";

const SUGGESTED_QUESTIONS = [
  "What decides time to first token?",
  "Why is decode memory bound?",
  "When does dedicated beat paying per token?",
  "What does disaggregation actually buy?",
];

const ASK_CONFIG_KEY = "mi:ask-config";

interface AskAiMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  reads?: Array<{ tool: string; path: string | null }>;
  provider?: string;
  model?: string;
}

interface AskAiContextValue {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const AskAiContext = React.createContext<AskAiContextValue | null>(null);

const CHIP_CLASS =
  "border-hairline bg-muted/50 text-muted-foreground inline-flex h-[22px] min-w-0 max-w-full items-center truncate rounded-md border px-1.5 font-mono text-[11.5px] transition-colors duration-100";

function resolveSourceLabel(path: string): string | null {
  const parts = path.replace(/^\/chapters\//, "").split("#")[0].split("/");
  const ch = CURRICULUM.find((c) => c.slug === parts[0]);
  if (!ch) return null;
  if (!parts[1]) return ch.title;
  const sec = ch.sections.find((s) => s.id === parts[1]);
  return sec ? sec.title : ch.title;
}

function ConfirmClearButton({ onConfirm }: { onConfirm: () => void }) {
  const [armed, setArmed] = React.useState(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const reset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    setArmed(false);
  };

  return (
    <button
      type="button"
      onClick={() => {
        if (armed) {
          reset();
          onConfirm();
          return;
        }
        setArmed(true);
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          setArmed(false);
        }, 2500);
      }}
      onBlur={reset}
      aria-label={
        armed ? "Click again to clear conversation" : "Clear conversation"
      }
      title={armed ? "Click again to clear" : "Clear conversation"}
      className={cn(
        "flex size-8 items-center justify-center rounded-md transition-colors outline-none",
        armed
          ? "text-destructive bg-destructive/10 hover:bg-destructive/15"
          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
      )}
    >
      <DeleteBinIcon className="size-4" />
    </button>
  );
}

function ReadTrace({
  reads,
  working,
}: {
  reads: Array<{ tool: string; path: string | null }>;
  working: boolean;
}) {
  const reduced = useReducedMotion();
  const [expanded, setExpanded] = React.useState<boolean | null>(null);
  const isOpen = expanded ?? working;
  const pages = reads.filter((r) => r.tool !== "list_pages");
  const label =
    pages.length > 0
      ? `Read ${pages.length} ${pages.length === 1 ? "page" : "pages"}`
      : "Read the index";

  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setExpanded((prev) => !(prev ?? working))}
        className="hover:bg-muted/50 -mx-1.5 flex w-fit items-center gap-2 rounded-md px-1.5 py-1 transition-colors duration-100 outline-none"
      >
        <LayoutColumnIcon className="text-muted-foreground size-4 shrink-0" />
        {working && !reduced ? (
          <span
            className="bg-clip-text text-[13px] font-medium whitespace-nowrap text-transparent"
            style={{
              backgroundImage:
                "linear-gradient(90deg, var(--muted-foreground) 35%, var(--foreground) 50%, var(--muted-foreground) 65%)",
              backgroundSize: "200% 100%",
              animation: "shimmer-text 1.4s linear infinite",
            }}
          >
            Reading the book
          </span>
        ) : (
          <span className="text-muted-foreground text-[13px] font-medium whitespace-nowrap">
            {working ? "Reading the book" : label}
          </span>
        )}
        <ArrowDownSIcon
          className={cn(
            "text-muted-foreground size-3.5 shrink-0 transition-transform duration-150",
            isOpen && "rotate-180"
          )}
        />
      </button>
      {isOpen ? (
        <div className="flex flex-col gap-1 py-1">
          {reads.map((r, i) => (
            <div
              key={i}
              className="flex h-6 items-center gap-2 px-1.5"
              style={
                reduced
                  ? undefined
                  : {
                      animation: `fade-up 300ms cubic-bezier(0.23,1,0.32,1) ${40 * i}ms both`,
                    }
              }
            >
              <SearchIcon className="text-muted-foreground/70 size-3.5 shrink-0" />
              {r.tool !== "list_pages" && r.path ? (
                <BodyLink
                  href={r.path}
                  className={cn(CHIP_CLASS, "hover:text-foreground")}
                >
                  {r.path}
                </BodyLink>
              ) : (
                <span className="text-muted-foreground text-[12.5px]">
                  the index
                </span>
              )}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SourcesRow({ text }: { text: string }) {
  const paths = [...new Set(text.match(/\/chapters\/[a-z0-9/-]+/g) ?? [])];
  if (paths.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-1">
      <span className="label-mono text-muted-foreground">Sources</span>
      {paths.map((p) => (
        <BodyLink
          key={p}
          href={p}
          className={cn(CHIP_CLASS, "hover:text-foreground font-sans")}
        >
          <FileTextIcon className="mr-1 size-3 shrink-0 opacity-70" />
          <span className="truncate">{resolveSourceLabel(p) ?? p}</span>
        </BodyLink>
      ))}
    </div>
  );
}

function renderInlineMarkdown(line: string) {
  const parts = line.split(/(\/chapters\/[a-z0-9/-]+|`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, pIdx) => {
    if (part.startsWith("/chapters/")) {
      const label = resolveSourceLabel(part) ?? part;
      return (
        <BodyLink
          key={pIdx}
          href={part}
          className="border-hairline bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground mr-0.5 inline-flex h-[18px] max-w-full -translate-y-px items-center gap-1 truncate rounded-[5px] border px-[5px] align-middle text-[11px] no-underline transition-colors duration-150"
        >
          <FileTextIcon className="size-3 shrink-0 opacity-70" />
          <span className="truncate">{label}</span>
        </BodyLink>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={pIdx}
          className="bg-muted/60 rounded px-1 py-0.5 font-mono text-[0.8125rem]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={pIdx}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={pIdx}>{part}</React.Fragment>;
  });
}

function AssistantRichText({ text }: { text: string }) {
  const blocks = text.split(/\n\n+/).filter(Boolean);
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {blocks.map((block, idx) => {
        const lines = block.split("\n").filter((l) => l.trim().length > 0);
        const isBullets =
          lines.length > 0 &&
          lines.every((l) => /^[-*]\s+/.test(l.trim()));
        if (isBullets) {
          return (
            <ul key={idx} className="space-y-1.5 pl-4 list-disc">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>
                  {renderInlineMarkdown(line.trim().replace(/^[-*]\s+/, ""))}
                </li>
              ))}
            </ul>
          );
        }

        if (lines.length === 1 && /^#{1,4}\s+/.test(lines[0])) {
          return (
            <div key={idx} className="font-semibold text-foreground pt-1">
              {renderInlineMarkdown(lines[0].replace(/^#{1,4}\s+/, ""))}
            </div>
          );
        }

        return (
          <p key={idx}>
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {lIdx > 0 ? <br /> : null}
                {renderInlineMarkdown(line)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

let cachedConfigRaw: string | null = null;
let cachedConfigVal: AskClientConfig = DEFAULT_ASK_CONFIG;
const askConfigListeners = new Set<() => void>();

function getAskConfigSnapshot(): AskClientConfig {
  if (typeof window === "undefined") return DEFAULT_ASK_CONFIG;
  try {
    const raw = window.localStorage.getItem(ASK_CONFIG_KEY);
    if (raw === cachedConfigRaw) return cachedConfigVal;
    cachedConfigRaw = raw;
    if (!raw) {
      cachedConfigVal = DEFAULT_ASK_CONFIG;
    } else {
      cachedConfigVal = {
        ...DEFAULT_ASK_CONFIG,
        ...(JSON.parse(raw) as Partial<AskClientConfig>),
      };
    }
    return cachedConfigVal;
  } catch {
    return DEFAULT_ASK_CONFIG;
  }
}

function subscribeAskConfig(cb: () => void): () => void {
  askConfigListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === ASK_CONFIG_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    askConfigListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function saveAskConfig(next: AskClientConfig): void {
  try {
    if (next.provider === "auto") {
      window.localStorage.removeItem(ASK_CONFIG_KEY);
      cachedConfigRaw = null;
      cachedConfigVal = DEFAULT_ASK_CONFIG;
    } else {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(ASK_CONFIG_KEY, serialized);
      cachedConfigRaw = serialized;
      cachedConfigVal = next;
    }
  } catch {
    // Ignore storage write failure
  }
  askConfigListeners.forEach((cb) => cb());
}

function ProviderSettingsPanel({
  config,
  onSave,
  onClose,
}: {
  config: AskClientConfig;
  onSave: (next: AskClientConfig) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = React.useState<AskClientConfig>(config);

  const activePreset =
    AI_PROVIDER_PRESETS.find((p) => p.id === draft.provider) ??
    AI_PROVIDER_PRESETS[0];

  const selectPreset = (id: AiProviderId) => {
    const preset = AI_PROVIDER_PRESETS.find((p) => p.id === id);
    setDraft((prev) => ({
      provider: id,
      baseUrl: preset?.baseUrl ?? prev.baseUrl,
      model: preset?.defaultModel ?? prev.model,
      apiKey: id === "auto" ? "" : prev.apiKey,
    }));
  };

  return (
    <div className="border-hairline bg-surface/80 mx-4 mb-2 rounded-lg border p-3 text-xs">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-medium text-foreground">
          Open-source AI API
        </span>
        <button
          type="button"
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground text-[11px]"
        >
          Done
        </button>
      </div>

      <label className="block">
        <span className="text-muted-foreground mb-1 block text-[11px]">
          Provider preset
        </span>
        <select
          value={draft.provider}
          onChange={(e) => selectPreset(e.target.value as AiProviderId)}
          className="border-input bg-background text-foreground h-8 w-full rounded-md border px-2 text-xs outline-none"
        >
          {AI_PROVIDER_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </label>

      <p className="text-muted-foreground mt-1.5 text-[11px] leading-snug">
        {activePreset.note}
      </p>

      {draft.provider !== "auto" ? (
        <div className="mt-2.5 space-y-2">
          <label className="block">
            <span className="text-muted-foreground mb-1 block text-[11px]">
              Base URL
            </span>
            <Input
              type="url"
              value={draft.baseUrl}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, baseUrl: e.target.value }))
              }
              placeholder="http://localhost:11434/v1"
              className="h-7 bg-background font-mono text-[11.5px]"
            />
          </label>
          <label className="block">
            <span className="text-muted-foreground mb-1 block text-[11px]">
              Model
            </span>
            <Input
              type="text"
              value={draft.model}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, model: e.target.value }))
              }
              placeholder="Qwen/Qwen2.5-7B-Instruct"
              className="h-7 bg-background font-mono text-[11.5px]"
            />
          </label>
          <label className="block">
            <span className="text-muted-foreground mb-1 block text-[11px]">
              API key {activePreset.requiresKey ? "(required)" : "(optional for local)"}
            </span>
            <Input
              type="password"
              value={draft.apiKey}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, apiKey: e.target.value }))
              }
              placeholder={
                activePreset.requiresKey ? "hf_... / sk-..." : "Leave blank for local"
              }
              className="h-7 bg-background font-mono text-[11.5px]"
            />
          </label>
        </div>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setDraft(DEFAULT_ASK_CONFIG);
            onSave(DEFAULT_ASK_CONFIG);
            onClose();
          }}
          className="text-muted-foreground hover:text-foreground text-[11px]"
        >
          Reset to Auto
        </button>
        <Button
          type="button"
          size="sm"
          className="h-7 rounded-md px-2.5 text-xs"
          onClick={() => {
            onSave(draft);
            onClose();
          }}
        >
          Save
        </Button>
      </div>
    </div>
  );
}

function AskAiDrawer() {
  const ctx = React.useContext(AskAiContext);
  const pathname = usePathname();
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [input, setInput] = React.useState("");
  const [messages, setMessages] = React.useState<AskAiMessage[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [streamingReads, setStreamingReads] = React.useState<
    Array<{ tool: string; path: string | null }>
  >([{ tool: "list_pages", path: null }]);
  const [error, setError] = React.useState<string | null>(null);
  const [lastQuery, setLastQuery] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const config = React.useSyncExternalStore(
    subscribeAskConfig,
    getAskConfigSnapshot,
    () => DEFAULT_ASK_CONFIG
  );
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const msgSeqRef = React.useRef(0);

  const persistConfig = (next: AskClientConfig) => {
    saveAskConfig(next);
  };

  const scrollBottom = () => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    });
  };

  const send = async (
    raw: string,
    overrideConfig?: AskClientConfig
  ) => {
    const q = raw.trim();
    if (!q || busy) return;
    setError(null);
    setLastQuery(q);
    setInput("");
    setStreamingReads([{ tool: "list_pages", path: null }]);

    const priorHistory = messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.text,
    }));

    msgSeqRef.current += 1;
    const seq = msgSeqRef.current;
    const userMsg: AskAiMessage = {
      id: `u-${seq}`,
      role: "user",
      text: q,
    };
    const assistantId = `a-${seq}`;
    setMessages((prev) => [...prev, userMsg]);
    setBusy(true);
    scrollBottom();

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const effectiveConfig = overrideConfig ?? config;

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({
          question: q,
          pathname,
          history: priorHistory,
          stream: true,
          config: effectiveConfig,
        }),
        signal: ctrl.signal,
      });

      const contentType = res.headers.get("content-type") ?? "";
      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errJson.error ?? `HTTP ${res.status}`);
      }

      if (!contentType.includes("text/event-stream") || !res.body) {
        const data = (await res.json()) as {
          answer: string;
          reads?: Array<{ tool: string; path: string | null }>;
          provider?: string;
          model?: string;
        };
        setMessages((prev) => [
          ...prev,
          {
            id: assistantId,
            role: "assistant",
            text: data.answer,
            reads: data.reads ?? [{ tool: "list_pages", path: null }],
            provider: data.provider,
            model: data.model,
          },
        ]);
        scrollBottom();
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let createdMsg = false;
      let msgReads: Array<{ tool: string; path: string | null }> = [
        { tool: "list_pages", path: null },
      ];
      let msgProvider: string | undefined;
      let msgModel: string | undefined;

      const ensureMessage = (initialText: string) => {
        if (createdMsg) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, text: m.text + initialText, reads: msgReads, provider: msgProvider, model: msgModel }
                : m
            )
          );
          return;
        }
        createdMsg = true;
        setMessages((prev) => [
          ...prev,
          {
            id: assistantId,
            role: "assistant",
            text: initialText,
            reads: msgReads,
            provider: msgProvider,
            model: msgModel,
          },
        ]);
      };

      const typeOut = async (text: string) => {
        const step = Math.max(2, Math.ceil(text.length / 80));
        for (let i = 0; i < text.length; i += step) {
          if (ctrl.signal.aborted) return;
          ensureMessage(text.slice(i, i + step));
          scrollBottom();
          await new Promise((r) => setTimeout(r, 16));
        }
      };

      while (true) {
        const { done, value } = await reader.read();        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          let evt = "message";
          const dataLines: string[] = [];
          for (const line of frame.split("\n")) {
            if (line.startsWith("event:")) evt = line.slice(6).trim();
            else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
          }
          if (dataLines.length === 0) continue;
          const payload = JSON.parse(dataLines.join("\n")) as {
            reads?: Array<{ tool: string; path: string | null }>;
            provider?: string;
            model?: string;
            text?: string;
            message?: string;
          };

          if (evt === "reads") {
            msgReads = payload.reads ?? msgReads;
            msgProvider = payload.provider;
            msgModel = payload.model;
            setStreamingReads(msgReads);
          } else if (evt === "delta" && typeof payload.text === "string") {
            if (payload.text.length > 240) {
              await typeOut(payload.text);
            } else {
              ensureMessage(payload.text);
              scrollBottom();
            }
          } else if (evt === "error") {
            throw new Error(payload.message ?? "Upstream API request failed.");
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError(
          (err as Error).message || "That did not go through. Try again in a moment."
        );
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  const activePreset = AI_PROVIDER_PRESETS.find((p) => p.id === config.provider);
  const lastAssistant = [...messages]
    .reverse()
    .find((m) => m.role === "assistant");
  const statusLabel =
    config.provider !== "auto"
      ? `${activePreset?.label.split(" ")[0] ?? config.provider} · ${
          config.model || activePreset?.defaultModel || "custom"
        }`
      : lastAssistant?.provider
        ? lastAssistant.provider === "Guide RAG"
          ? "Guide RAG · Open-source API"
          : `${lastAssistant.provider} · ${lastAssistant.model ?? ""}`
        : "Guide RAG · Open-source API";

  if (!ctx) return null;
  const { open, setOpen } = ctx;

  return (
    <aside
      aria-hidden={!open}
      inert={!open ? true : undefined}
      className={cn(
        "border-hairline bg-background fixed inset-y-0 right-0 z-40 flex w-full flex-col border-l sm:w-96",
        "transition-transform duration-200 ease-[var(--ease-out)] motion-reduce:transition-none",
        open ? "translate-x-0" : "pointer-events-none translate-x-full"
      )}
    >
      <div className="flex h-full w-full flex-col">
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <span className="text-base font-semibold">Chat</span>
          <span className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-expanded={settingsOpen}
              aria-label="Open-source AI API settings"
              title="Configure open-source AI API"
              className={cn(
                "flex size-8 items-center justify-center rounded-md transition-colors outline-none",
                settingsOpen || config.provider !== "auto"
                  ? "text-signal bg-signal/10 hover:bg-signal/15"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <SettingsIcon className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const text = messages.map((m) => m.text).join("\n\n");
                if (!text) return;
                navigator.clipboard.writeText(text);
                setCopied(true);
                if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
                copyTimerRef.current = setTimeout(() => setCopied(false), 1500);
              }}
              aria-label={copied ? "Copied" : "Copy conversation"}
              className="text-muted-foreground hover:text-foreground hover:bg-muted/50 flex size-8 items-center justify-center rounded-md transition-colors outline-none"
            >
              <Swap
                active={copied ? "done" : "idle"}
                variants={{
                  idle: <FileCopyIcon className="size-4" />,
                  done: <CheckIcon className="size-4" />,
                }}
              />
            </button>
            <ConfirmClearButton
              onConfirm={() => {
                abortRef.current?.abort();
                setMessages([]);
                setError(null);
              }}
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="text-muted-foreground hover:text-foreground hover:bg-muted/50 flex size-8 items-center justify-center rounded-md transition-colors outline-none"
            >
              <CloseIcon className="size-4" />
            </button>
          </span>
        </div>

        {settingsOpen ? (
          <ProviderSettingsPanel
            key={`${config.provider}:${config.baseUrl}:${config.model}`}
            config={config}
            onSave={persistConfig}
            onClose={() => setSettingsOpen(false)}
          />
        ) : null}

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-end gap-4 pb-1">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void send(q)}
                  className="text-foreground/90 hover:text-signal w-fit text-left text-[15px] transition-colors outline-none"
                >
                  {q}
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-5" role="log" aria-live="polite" aria-label="Conversation">
              {messages.map((msg) =>
                msg.role === "user" ? (
                  <div key={msg.id} className="flex justify-end">
                    <p className="bg-muted/40 max-w-[85%] rounded-lg px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.text}
                    </p>
                  </div>
                ) : (
                  <div key={msg.id} className="space-y-2">
                    {msg.reads && msg.reads.length > 0 ? (
                      <ReadTrace reads={msg.reads} working={false} />
                    ) : null}
                    <AssistantRichText text={msg.text} />
                    <SourcesRow text={msg.text} />
                  </div>
                )
              )}
              {busy ? (
                <ReadTrace reads={streamingReads} working={true} />
              ) : null}
              {error ? (
                <div className="space-y-2">
                  <p className="text-destructive text-xs leading-relaxed">
                    {error}
                  </p>
                  {lastQuery ? (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void send(lastQuery)}
                        className="border-hairline text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md border px-2 py-1 text-xs transition-colors outline-none"
                      >
                        Try again
                      </button>
                      {config.provider !== "auto" ? (
                        <button
                          type="button"
                          onClick={() => void send(lastQuery, DEFAULT_ASK_CONFIG)}
                          className="border-hairline text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md border px-2 py-1 text-xs transition-colors outline-none"
                        >
                          Use Guide RAG
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}
        </div>

        <div className="px-4 pb-3">
          {messages.length === 0 ? (
            <p className="text-muted-foreground mb-2.5 text-[13px]">
              <Kbd>⌘</Kbd> <Kbd>I</Kbd> opens and closes chat
            </p>
          ) : null}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <InputGroup className="has-[[data-slot=input-group-control]:focus-visible]:border-foreground/25 has-[[data-slot=input-group-control]:focus-visible]:ring-0">
              <InputGroupTextarea
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, 1000))}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                placeholder="Ask about the book"
                aria-label="Ask about the book"
                rows={1}
                className="max-h-40 min-h-16 px-3 [field-sizing:content] [overflow-wrap:anywhere]"
              />
              <InputGroupAddon
                align="block-end"
                className="justify-between px-3 pb-3"
              >
                <span className="num text-muted-foreground text-xs">
                  {input.length} / 1000
                </span>
                {busy ? (
                  <InputGroupButton
                    onClick={() => abortRef.current?.abort()}
                    aria-label="Stop answering"
                    variant="default"
                    className="size-8 rounded-md"
                  >
                    <StopFillIcon className="size-3.5" />
                  </InputGroupButton>
                ) : (
                  <InputGroupButton
                    type="submit"
                    disabled={input.trim().length === 0}
                    aria-label="Send"
                    variant="default"
                    className="size-8 rounded-md"
                  >
                    <CornerDownLeftIcon className="size-4" />
                  </InputGroupButton>
                )}
              </InputGroupAddon>
            </InputGroup>
          </form>
          <div className="flex items-center justify-center pt-2">
            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              className="text-muted-foreground/75 hover:text-foreground inline-flex items-center gap-1.5 font-mono text-[11px] transition-colors outline-none"
            >
              <span className="bg-signal size-1.5 rounded-full" />
              <span>{statusLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function AskAiProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "i" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <AskAiContext.Provider value={{ open, setOpen }}>
      <div
        className="flex min-h-dvh"
        style={{ "--ask-ai-w": open ? "24rem" : "0rem" } as React.CSSProperties}
      >
        <div className="@container min-w-0 flex-1">{children}</div>
        <div
          aria-hidden="true"
          className={cn(
            "shrink-0 max-lg:hidden lg:transition-[width] lg:duration-200 lg:ease-[var(--ease-out)] lg:motion-reduce:transition-none",
            open ? "w-96" : "w-0"
          )}
        />
      </div>
      <AskAiDrawer />
    </AskAiContext.Provider>
  );
}

export function AskAiTrigger() {
  const ctx = React.useContext(AskAiContext);
  if (!ctx) return null;

  return (
    <Button
      variant="outline"
      size="sm"
      className="h-9 gap-1.5 rounded-full max-sm:w-9 max-sm:px-0"
      aria-expanded={ctx.open}
      onClick={() => ctx.setOpen((prev) => !prev)}
      aria-label="Ask AI"
    >
      <AskAiIcon className="size-4" />
      <span className="max-sm:hidden">Ask AI</span>
    </Button>
  );
}
