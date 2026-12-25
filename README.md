# Master Inference

An interactive guide to **inference engineering** — how generative AI models are actually served in production: the prefill/decode split, attention kernels, KV cache and paged attention, quantization and speculative decoding, serving engines (vLLM, SGLang), GPU economics, and multi-cloud capacity.

The book ships with driveable simulations (roofline, KV-cache calculator, autoscaling, cold start, latency percentiles, token streaming) instead of static diagrams, plus an Ask AI drawer that answers from the book's own content.

Live site: [interference.eniyos.in](https://interference.eniyos.in) (hosted on Vercel)

## Stack

- **Next.js 16** (App Router, Turbopack) with React 19 and TypeScript
- **Tailwind CSS 4** with a custom book theme in `src/app/globals.css`
- **Motion** for chapter transitions and simulator animation
- Content lives in `src/data/chapters/*.tsx`; there is no CMS

## Local development

```bash
npm ci
npm run dev          # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Turbopack dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint (`eslint.config.mjs`, Next core-web-vitals + TypeScript) |
| `npm test` | Run the Vitest test suite |
| `npx tsc --noEmit` | Typecheck only |

## Ask AI

`POST /api/ask` answers questions about the guide. With no configuration it runs built-in retrieval over the curriculum and glossary, so the feature works offline and costs nothing.

To forward questions to a real model, set any of the following on the server (see `.env.example`):

| Variable | Use |
| --- | --- |
| `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY`, `AI_PROVIDER` | Any OpenAI-compatible endpoint (Ollama, vLLM, SGLang, LM Studio, NIM, Together…) |
| `OLLAMA_HOST`, `OLLAMA_MODEL` | Ollama shorthand |
| `HF_TOKEN`, `GROQ_API_KEY`, `OPENROUTER_API_KEY` | Hosted open-weight providers |
| `OPENAI_BASE_URL`, `OPENAI_MODEL`, `OPENAI_API_KEY` | OpenAI or any OpenAI-compatible base URL shorthand |
| `AI_ALLOW_LOCAL_HOSTS` | Set to `1` when self-hosting so the app may reach local model servers |
| `AI_TRUSTED_PROXY_HOPS` | Number of trusted proxies in front of the app for per-caller rate limiting |

Visitors can also point the drawer at their own endpoint from the UI. Because that base URL is client-supplied, the server refuses private, loopback, link-local, and cloud-metadata addresses unless `AI_ALLOW_LOCAL_HOSTS` is set (link-local and metadata addresses stay blocked even then).

Rate limiting covers provider-backed answers only — the built-in RAG path is never throttled. Each caller gets 12 requests refilling at 12/min when `AI_TRUSTED_PROXY_HOPS` names the proxies in front of the app (1 behind Vercel, Netlify, Fly, or a single nginx), since forwarding headers are client-writable and untrustworthy by default. Without it, provider-backed answers share one 60/min bucket for the whole site.

Be aware that a visitor's API key saved through the drawer lives in that browser's `localStorage`, not on the server.

Server-configured upstream requests time out after 30 seconds. An unreachable or failed server provider falls back to Guide RAG; a provider the client explicitly selected returns HTTP 502 in non-streaming mode and an SSE `error` event when streaming.

Malformed or invalid requests return HTTP 400: invalid JSON or field types, an empty or over-2000-character question, an invalid endpoint URL, or a blocked endpoint. Provider-backed requests over the rate limit return HTTP 429 with a `Retry-After` header.

Other endpoints: `GET /api/mcp` returns the MCP tool manifest and `POST /api/mcp` speaks JSON-RPC 2.0 (`initialize`, `ping`, `notifications/initialized`, `tools/list`, `tools/call`; notifications without an `id` return HTTP 202 with an empty body); `GET /openapi.json`, `GET /llms.txt`, `GET /sitemap.xml`, `GET /robots.txt`.

## Production / deployment

Canonical production deployment is Vercel (project `master-inference`) at https://interference.eniyos.in: `NEXT_PUBLIC_SITE_URL` is set in the project environment, and pushes to `main` deploy production automatically. Because the variable is read at build time, change it in the hosting environment before the next build.

To build and serve it yourself with Node 24:

```bash
npm ci
NEXT_PUBLIC_SITE_URL=https://your-domain.example npm run build
npm start
```

| Variable | Use |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public origin used for `metadataBase`, canonical/Open Graph URLs, the sitemap, robots.txt, and the OpenRouter referer. Read at build time only, so set it in the build environment before `npm run build` (defaults to `https://interference.eniyos.in`). |
| `AI_TRUSTED_PROXY_HOPS` | Set to `1` behind a single proxy or platform edge (Vercel, Netlify, Fly, Cloudflare, nginx) so per-caller rate limiting reads the client address that many hops in from the right. If unset, forwarding headers are ignored and provider-backed answers share one 60/min bucket for everyone. |
| Server AI keys (`AI_*`, `OLLAMA_*`, `HF_TOKEN`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `OPENAI_*`) | Optional. Leaving all of them unset keeps Ask AI on the built-in Guide RAG, which costs nothing and is never rate-limited. When any is set, anonymous visitors can spend that server key (up to 900 output tokens per request), so set provider-side spend caps. |

Deployment notes:

- **Provider posture:** the default production posture is no server AI env vars — visitors bring their own key in the Ask AI drawer, or use the built-in RAG. If you configure a server provider key, set provider-side budget/spend caps and `AI_TRUSTED_PROXY_HOPS`.
- **Rate limiter caveat:** the token bucket lives in memory in each server process. Serverless or multi-instance deployments get one bucket per instance, so it slows casual abuse but is not a shared global quota; use the hosting platform's firewall/rate limits or a shared store if you need hard guarantees.
- **Headers:** production responses include CSP, HSTS (`max-age=63072000; includeSubDomains; preload`), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`, and `X-Powered-By` is disabled. Serve the app over HTTPS only.

## Layout

```
src/app/            routes: home, chapters (incl. glossary and reading), about, developers, privacy
src/app/api/        ask (RAG + provider proxy), mcp (JSON-RPC)
src/components/book/        reader chrome, Ask AI drawer, footer
src/components/simulators/  the interactive figures
src/data/chapters/  book content
src/lib/            curriculum, glossary, AI providers, retrieval, rate limiting, site metadata, sound design
```

## Conventions

- Content changes belong in `src/data/chapters`, not in components.
- Simulators are client components; keep them free of build-time data fetching.
- Click, scroll, and slider sounds are synthesized with the Web Audio API (`src/lib/sounds.ts`, voice specs in `src/lib/sound-design.ts`) — no audio assets. A header toggle or the `M` key toggles sound (on by default), stored in `localStorage` under `mi-sound-enabled`.
- Reading position, theme, and sound preference persist in `localStorage` only; there are no trackers or accounts.

## License

MIT — see [LICENSE](LICENSE).
