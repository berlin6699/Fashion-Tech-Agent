# AI Layout

AI Layout is a full-stack demo for an AI-powered editorial layout product. It turns fashion design concepts into a coherent eight-stage portfolio: cover, inspiration, concept moodboard, silhouette development, fabric experiments, fitting/render development, collection lineup, and editorial imagery.

## Product Preview

The screenshots below are captured from the running Docker deployment at `http://localhost:8080`.

### Home

![AI Layout home](docs/screenshots/01-home.png)

### Auth

![AI Layout login modal](docs/screenshots/02-login-modal.png)

### Workspace

![AI Layout dashboard](docs/screenshots/03-dashboard.png)

### Creation Flow

![AI Layout creation mode selection](docs/screenshots/04-create-mode.png)

![AI Layout concept input](docs/screenshots/05-create-concept.png)

### Templates, Usage, and Pricing

![AI Layout template library](docs/screenshots/06-template-library.png)

![AI Layout usage statistics](docs/screenshots/07-usage-statistics.png)

![AI Layout pricing](docs/screenshots/08-pricing.png)

## Stack

- Frontend: React, Vite, TypeScript, Tailwind CSS, lucide-react, React Router
- Backend: FastAPI, Pydantic, httpx
- AI backend: DeerFlow Gateway with automatic mock fallback
- Workflow skill: repo-versioned `fashion-portfolio-workflow` with 48 curated visual references
- Image backend: configurable OpenAI-compatible/SiliconFlow image generation endpoint

## Responsive Layout

The web workspace supports desktop, tablet, and mobile layouts:

- Desktop keeps the fixed workspace sidebar and multi-column editorial layout.
- Tablet and mobile switch to a sticky horizontal workspace navigation.
- Project and export tables remain readable through scoped horizontal scrolling.
- Creation, template, pricing, drawer, and spread-preview layouts collapse for smaller screens.

The main routes have been checked at `390x844`, `768x1024`, and `1366x900` without root-page horizontal overflow.

## Start Backend

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Health check:

```txt
http://localhost:8000/api/health
```

## Start Frontend

```bash
npm install
npm run dev
```

Frontend URL:

```txt
http://localhost:5173
```

## Docker Deployment

Recommended for server deployment:

```bash
cp .env.docker.example .env
docker compose up -d --build
```

Default public URL:

```txt
http://localhost:8080
```

The frontend container is an Nginx server. It serves the built React app and proxies these paths to the backend container:

```txt
/api
/uploads
/generated
```

Useful commands:

```bash
docker compose ps
docker compose logs -f backend
docker compose logs -f frontend
docker compose down
```

## DeerFlow

Backend environment variables live in `backend/.env.example`:

```env
DEERFLOW_ENABLED=true
DEERFLOW_BASE_URL=http://localhost:2026
DEERFLOW_ASSISTANT_ID=ai-layout
DEERFLOW_TIMEOUT_SECONDS=60
DEERFLOW_SKILL_SYNC_ENABLED=true
FASHION_WORKFLOW_SKILL_NAME=fashion-portfolio-workflow
DEER_FLOW_INTERNAL_AUTH_TOKEN=
```

The custom skill lives at `skills/custom/fashion-portfolio-workflow/`. Before the first AI request, the backend packages it as a `.skill` archive, uploads it to DeerFlow, installs it when missing, and enables it. `GET /api/health` reports both DeerFlow connectivity and skill readiness.

The analysis call creates a continuity ledger and eight-stage plan. The layout call receives that full analysis and returns eight stage-specific image prompts. The backend materializes each prompt through the configured image service. If DeerFlow or image generation is unavailable, the same eight-stage contract remains usable through structured mock results and stage-specific SVG previews.

Image generation variables:

```env
IMAGE_GENERATION_ENABLED=true
IMAGE_GENERATION_BASE_URL=https://api.siliconflow.cn/v1
IMAGE_GENERATION_API_KEY=
IMAGE_GENERATION_MODEL=Tongyi-MAI/Z-Image-Turbo
IMAGE_GENERATION_IMAGE_SIZE=1024x1024
```

For Docker, use `.env.docker.example`. If DeerFlow runs on the same server host outside this compose stack, keep:

```env
DEERFLOW_BASE_URL=http://host.docker.internal:2026
```

If DeerFlow runs as another service in the same Docker network, set the service URL, for example:

```env
DEERFLOW_BASE_URL=http://deerflow:2026
```

## Documentation

- Product documentation: `PRODUCT_DOCUMENTATION.md`
- Design page map: `../ai-layout-pages/frontend-page-map.md`
- Extracted design screens: `../ai-layout-pages/screens/`

## Mobile Apps

- Android: [ai-layout-android](https://github.com/berlin6699/ai-layout-android)
- iOS: [ai-layout-ios](https://github.com/berlin6699/ai-layout-ios)

Both mobile clients are standalone Expo + React Native projects. They share the server API contract but do not embed this web application.

## Main Routes

- `/`
- `/onboarding/concept`
- `/onboarding/style`
- `/onboarding/export`
- `/app/projects`
- `/app/create/mode`
- `/app/create/concept`
- `/app/create/analysis`
- `/app/create/style`
- `/app/create/fonts`
- `/app/create/preview`
- `/app/templates`
- `/app/exports`
- `/app/usage`
- `/pricing?cycle=monthly`
