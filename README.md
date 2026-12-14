# Master Inference

An interactive guide to **inference engineering** — how generative AI models are actually served in production: the prefill/decode split, attention kernels, KV cache and paged attention, quantization and speculative decoding, serving engines (vLLM, SGLang), GPU economics, and multi-cloud capacity.

The book ships with driveable simulations (roofline, KV-cache calculator, autoscaling, cold start, latency percentiles, token streaming) instead of static diagrams, plus an Ask AI drawer that answers from the book's own content.

Live site: [master-inference.com](https://master-inference.com)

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
| `npx tsc --noEmit` | Typecheck only |
| `npm run export:footer` | Re-export the panorama footer art from its source images |

## Ask AI

`POST /api/ask` answers questions about the guide. With no configuration it runs built-in retrieval over the curriculum and glossary, so the feature works offline and costs nothing.

To forward questions to a real model, set any of the following on the server (see `.env.example`):

| Variable | Use |
| --- | --- |
| `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY`, `AI_PROVIDER` | Any OpenAI-compatible endpoint (Ollama, vLLM, SGLang, LM Studio, NIM, Together…) |
| `OLLAMA_HOST`, `OLLAMA_MODEL` | Ollama shorthand |
| `HF_TOKEN`, `GROQ_API_KEY`, `OPENROUTER_API_KEY` | Hosted open-weight providers |
| `AI_ALLOW_LOCAL_HOSTS` | Set to `1` when self-hosting so the app may reach local model servers |

Visitors can also point the drawer at their own endpoint from the UI. Because that base URL is client-supplied, the server refuses private, loopback, link-local, and cloud-metadata addresses unless `AI_ALLOW_LOCAL_HOSTS` is set.

Rate limiting covers provider-backed answers only — the built-in RAG path is never throttled. Each caller gets 12 requests refilling at 12/min when `AI_TRUSTED_PROXY_HOPS` names the proxies in front of the app (1 behind Vercel, Netlify, Fly, or a single nginx), since forwarding headers are client-writable and untrustworthy by default. Without it, provider-backed answers share one 60/min bucket for the whole site.

Be aware that a visitor's API key saved through the drawer lives in that browser's `localStorage`, not on the server.

Other endpoints: `GET /api/mcp` (MCP tool manifest with JSON-RPC over POST), `GET /openapi.json`, `GET /llms.txt`, `GET /sitemap.xml`, `GET /robots.txt`.

## Layout

```
src/app/            routes: chapters, glossary, reading, about, developers, privacy
src/app/api/        ask (RAG + provider proxy), mcp (JSON-RPC)
src/components/book/        reader chrome, Ask AI drawer, footer
src/components/simulators/  the interactive figures
src/data/chapters/  book content
src/lib/            curriculum, glossary, providers, retrieval
```

## Conventions

- Content changes belong in `src/data/chapters`, not in components.
- Simulators are client components; keep them free of build-time data fetching.
- `sounds.ts` synthesizes UI audio with the Web Audio API — no audio assets.
- Reading position and theme persist in `localStorage` only; there are no trackers or accounts.

## License

MIT — see [LICENSE](LICENSE).
