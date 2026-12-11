# CEMEL AI

CEMEL AI is an independent AI platform created and developed by CT — CEMEL Team.

## Official product identity
- Product: CEMEL AI
- Developer: CT
- Team: CEMEL Team
- Branded model designation: CEMEL-1 FLASH
- Underlying inference model: GLM-4.7-Flash through Cloudflare Workers AI

## Live services
- Website: https://cemelai.pages.dev
- API: https://cemel-ai.cresantolasam13.workers.dev
- Legacy CROVE Pages and Worker endpoints remain as compatibility redirects/fallbacks.

## Project architecture
- Shared web app for the website and installable PWA
- Android app wrapper built with Capacitor
- Cloudflare Pages frontend with a Pages Worker API proxy
- Cloudflare Workers AI backend

The existing Android application ID is intentionally retained to preserve the installed app upgrade path. The user-facing app name and launcher icon are CEMEL AI.
