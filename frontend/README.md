# Rizzumé frontend

React 19, TypeScript, Vite, Tailwind CSS 4, Framer Motion and React Router. Google Sans Flex is self-hosted through `@fontsource/google-sans-flex`, so the interface does not depend on an external font request.

## Run locally

Start the FastAPI backend from the repository root, then install and start the frontend:

```sh
cd frontend
npm ci
npm run dev
```

The Vite server binds to `0.0.0.0` and proxies `/api` to `http://127.0.0.1:8000` by default. Set `VITE_API_PROXY_TARGET` to use a different backend. For a deployed same-origin API, leave `VITE_API_BASE_URL` blank; set it only when the API is hosted on another origin.

## Routes

- `/` — product overview
- `/analyze` — individual resume-to-role analysis
- `/job` — job description analysis
- `/screen` — batch candidate screening and comparison
- `/dashboard` — recent workspace activity
- `/history` — searchable saved sessions
- `/history/:sessionId` — saved individual or screening report with exports

All document processing, guest authentication, history ownership and report generation remain in the existing FastAPI backend. The frontend does not use mock analysis data or paid API dependencies.

## Checks

```sh
npm run lint
npm run build
```
