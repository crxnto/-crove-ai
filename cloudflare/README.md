# CEMEL AI Cloudflare Worker

The live API Worker source is tracked in `cloudflare/worker.js`.

## Optional OmniRoute connection

CEMEL supports an OpenAI-compatible OmniRoute gateway for text requests. Configure these as Worker environment variables/secrets; never commit keys to this repository.

- `OMNIROUTE_BASE_URL`: public HTTPS API root, normally ending in `/v1` (for example, `https://your-host.example/v1`).
- `OMNIROUTE_API_KEY`: the API key created by your own OmniRoute instance. Store as a Cloudflare Worker secret.
- `OMNIROUTE_MODEL`: optional default model; defaults to `auto`.
- Optional per-model overrides: `OMNIROUTE_MODEL_CEMEL`, `OMNIROUTE_MODEL_CELERIS`, `OMNIROUTE_MODEL_VERITAS`, and `OMNIROUTE_MODEL_SENTIS`.

Requests use `POST /v1/chat/completions` with Bearer authentication. If the gateway is not configured or its request fails, CEMEL falls back to Workers AI. Image analysis remains on the configured Workers AI vision model.

**Important:** OmniRoute is a self-hosted routing gateway, not a hosted free inference service. The operator must deploy the gateway and configure provider connections and their credentials. Any free-tier model access comes from those providers and remains subject to their limits. Use an endpoint you control; do not send user conversations to an unknown public gateway.
