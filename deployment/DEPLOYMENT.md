# Deployment: free portfolio + Digital Twin chat

## Recommended setup

| Layer              | Recommended service                               |                                                      Cost | Role                                     |
| ------------------ | ------------------------------------------------- | --------------------------------------------------------: | ---------------------------------------- |
| Portfolio frontend | Vercel Hobby                                      |                       Free for eligible personal projects | Serves the static website over HTTPS/CDN |
| Domain             | Porkbun or Namecheap                              |                                             Paid annually | Your permanent public address            |
| Vector database    | Qdrant Cloud Free                                 |                                                 Free tier | Persistent remote RAG collection         |
| Digital Twin API   | Render Free Web Service (Docker) for a trial/demo |                                    Free, with limitations | Runs your existing FastAPI agent         |
| LLM                | Existing NVIDIA API Catalog key                   | Subject to NVIDIA's current model availability and quotas | Generates the agent's answers            |

**Important reality check:** a free static website can be fast and reliable, but a free always-on agent backend is a different problem. Render's free web services spin down after 15 minutes without inbound traffic and can take about a minute to wake up. Free instances also have resource and ephemeral-filesystem limitations. This is suitable for a portfolio demonstration, not a dependable production SLA. For a genuinely production-grade always-available chat experience, budget for a small always-on backend later. Model inference and any provider quotas are separate from hosting costs. See the official Render free-instance limitations: https://render.com/docs/free.

Qdrant Cloud's free tier is intended for testing and prototypes, not a highly available production cluster. It provides a persistent external vector store so the agent's indexed knowledge does not disappear when the API container restarts. See https://qdrant.tech/pricing/.

## A. Deploy the website to Vercel (free)

1. Extract this ZIP.
2. Create a new GitHub repository, for example `shakiru-portfolio`, and push the contents of the `website/` folder to its root. Do not push your Digital Twin `.env` file or API keys.
3. Sign in to https://vercel.com/ and import that repository.
4. Framework preset: **Other**. Root directory: `./` (the repository root). Build command: leave empty. Output directory: leave empty / `.` if prompted. The site is static HTML, CSS and JavaScript.
5. Deploy. Vercel gives you a temporary `*.vercel.app` URL.
6. The portfolio itself works without the agent API, but the chat will show a configuration notice until the backend URL is added in `config.js`.

Vercel Hobby is free for personal projects and supports custom domains. Check current usage limits and eligibility: https://vercel.com/docs/plans/hobby.

## B. Buy and connect a domain

Domain names are not free; you pay the registrar yearly. Good candidates to check (availability is not confirmed):

- `shakirusikiru.com` — strongest general-purpose personal brand option.
- `shakirusikiru.dev` — developer-focused.
- `shakirusikiru.ai` — AI-focused, but usually materially more expensive.

Check availability and renewal prices before paying. Compare registrars:

- Porkbun: https://porkbun.com/products/domains
- Namecheap: https://www.namecheap.com/domains/

Prefer a registrar with transparent renewal pricing and WHOIS privacy where supported. Do not choose based only on a first-year promotional price.

In Vercel: Project → Settings → Domains → add your purchased domain. Follow the exact DNS records Vercel shows. If you buy through Vercel, follow its built-in checkout and domain setup. Enable/retain HTTPS; do not manually guess DNS records.

After DNS is active, choose one canonical host (for example `https://shakirusikiru.com`) and redirect the `www` or apex alternate to it. Add both actual origins to the backend's `CORS_ORIGINS`.

## C. Set up persistent Qdrant Cloud

1. Create a Qdrant Cloud account: https://cloud.qdrant.io/.
2. Create a Free cluster and copy its HTTPS endpoint and API key.
3. Keep both values private. The endpoint and key belong only in the backend environment.
4. Your backend's `python -m twin.ingest --if-empty` entrypoint will build the collection when it is empty. The included knowledge files are already in your agent project. Set `INGEST_GITHUB=1` if you want the configured public GitHub README ingestion to run on first ingest.
5. Do not use the local `data/qdrant` directory for a cloud-hosted backend whose filesystem can be discarded on redeploy/restart.

Your current agent configuration already has a Qdrant Cloud keepalive task when `QDRANT_URL` is set. The free Qdrant cluster may still have free-tier resource/availability limits.

## D. Deploy the existing FastAPI agent

Use your existing `digital_twin_mod` project and Dockerfile; the website does not replace it.

1. Ensure the backend project is in a GitHub repository and its Dockerfile, `pyproject.toml`, `uv.lock`, `src/`, `scripts/` and `knowledge/` are at the repository root as in the supplied ZIP.
2. Create a Render account at https://render.com/.
3. Choose **New → Web Service**, connect the backend repository and select **Docker** as the runtime. Use the free instance only for a demonstration. If the service cannot build or stay within the free resource limits, use a paid instance or a host with adequate RAM; do not remove retrieval safeguards just to force a deployment.
4. Add the variables from `backend-env.example` in Render's Environment tab. Required: `NVIDIA_API_KEY`, `OWNER_NAME`, `QDRANT_URL`, `QDRANT_API_KEY`, and `CORS_ORIGINS`. Add the optional contact/GitHub settings you want the agent to use.
5. Set `QDRANT_URL` to the Qdrant Cloud endpoint. Do not set it to `http://qdrant:6333` on Render; that hostname exists only inside your local Docker Compose network.
6. Set `CORS_ORIGINS` to the exact frontend origins, comma-separated, e.g. `https://yourdomain.com,https://www.yourdomain.com`. Include your Vercel deployment origin while testing if necessary. Do not use `*` for a public credentialed API.
7. Set `TRUST_PROXY=true` only because Render places the service behind its managed proxy; do not trust arbitrary forwarded headers on a direct deployment.
8. Deploy and wait for the build. The first boot may ingest the knowledge base and download/cache local FastEmbed models. Watch logs until the service starts.
9. Open `https://YOUR-API-HOST/healthz` (should return `{"status":"ok"}`) and `/readyz` (should return `{"status":"ready"}`). A healthy process alone is not enough; the readiness endpoint checks the indexed collection.
10. Test `POST /v1/chat` with a question and confirm that SSE tokens arrive. Also test a second question using the same `session_id`.

### Important backend notes from the supplied code

- The agent's `SessionStore` and rate limiter are in-memory. Run one API worker/replica unless you migrate session/checkpoint and rate-limit state to shared storage. The supplied Docker entrypoint uses one worker.
- The backend's default CORS origin is localhost. Production `CORS_ORIGINS` must be explicitly configured.
- Keep `NVIDIA_API_KEY`, `QDRANT_API_KEY` and `GITHUB_TOKEN` exclusively in the backend's secret settings.
- Render free filesystems are ephemeral. Qdrant Cloud protects the vector index, but the API image/cache can still cold-start and re-download data after restart/redeploy.
- Free backend sleep means the first visitor after inactivity may wait for startup. Displaying a short loading state in the chat is intentional.
- The agent's 120B primary model and fallback settings depend on NVIDIA endpoint access, model availability, context/tool-call support and rate limits. Validate with the included `scripts/check_models.py` before relying on the endpoint.

## E. Connect the chat widget to the deployed API

1. Open `website/config.js`.
2. Replace the empty value with the Render service origin, e.g.:

   ```js
   window.TWIN_API_BASE = "https://your-digital-twin-api.onrender.com";
   ```
3. Commit and push the change to the website repository. Vercel automatically redeploys.
4. Confirm backend CORS includes the website's exact domain.
5. Visit the website, open **Ask my digital twin**, and try:

   - “Give me a quick overview of your background.”
   - “Tell me about your computer vision work.”
   - “How did you build your digital twin?”
6. Confirm the assistant can answer follow-up questions in the same session and that tool activity/streamed text appears.

The widget sends requests directly to `/v1/chat` and consumes the existing Server-Sent Events format. It does not expose provider credentials or call NVIDIA from the browser.

## F. Update content later

- Update `knowledge/cv.md` and `knowledge/faq.md` in the backend repository when your documented experience changes.
- Re-index after changes using `python -m twin.ingest --github` (or omit `--github` if you do not want GitHub README ingestion).
- Update the résumé PDF in `website/assets/` when you publish a new résumé.
- Update project descriptions and links in `website/index.html`.
- Re-test the chat after model, prompt, retrieval or knowledge-base changes.

## G. Launch checklist

- [ ] Domain registered and renewal date saved.
- [ ] Vercel deployment serves the site over HTTPS.
- [ ] Canonical domain and `www` redirect configured.
- [ ] Backend API is deployed and `/readyz` returns ready.
- [ ] Qdrant Cloud collection contains the current knowledge base.
- [ ] `CORS_ORIGINS` contains only the exact frontend origins.
- [ ] API keys are stored as backend secrets, never in `config.js` or Git.
- [ ] Chat works for new and continuing sessions.
- [ ] Cold-start behavior and free-tier usage limitations are understood.
- [ ] Résumé, contact details and public links are current.
