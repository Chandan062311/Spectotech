## Integrity Navigator

Integrity Navigator from **chandan_ai_labs** is a Next.js (App Router) experience that productizes our hallucination-detection research. It combines live signal simulation and Retrieval-Augmented Generation (RAG) chat backed by OpenRouter and the *Graph Signal Processing Framework for Hallucination Detection* paper.

### Key Features
- Animated triple-monitor UI built with Tailwind CSS, Framer Motion, and Recharts
- `/api/detect` keyword detector that returns logical/factual/semantic/substitution profiles with scores and rationale
- `/api/chat` OpenRouter bridge that chunks `data/graphsignal.txt` and forwards top excerpts with the user question
- Inline visualization of spectral metrics plus a signal history log, chat transcript, and technology overview tab for reviewers

### Prerequisites
- Node.js 18.17+ (Next.js 16 requirement)
- npm (repo is configured with a lockfile)
- OpenRouter account and API key for live chat completions

### Setup
1. Install dependencies:

	```bash
	npm install
	```

2. Convert or update the source paper text if needed. The repository currently uses `data/graphsignal.txt`, generated via `pdftotext ../Downloads/graphsignal.pdf data/graphsignal.txt`. Re-run the conversion whenever the PDF changes.

3. Create `.env.local` with your OpenRouter credentials:

	```bash
	OPENROUTER_API_KEY=sk-or-...
	# Optional overrides
OPENROUTER_MODEL=deepseek/deepseek-chat
	OPENROUTER_SITE_URL=http://localhost:3000
OPENROUTER_APP_TITLE=Integrity Navigator
	```

### Available Scripts
- `npm run dev` — start the Next.js dev server at `http://localhost:3000`
- `npm run lint` — run ESLint across the project (includes TypeScript type checks)
- `npm run build` — create an optimized production build
- `npm start` — serve the production build

### API Endpoints
- `POST /api/detect` — `{ text: string }` → `{ type, score, reason, keywords }`
- `POST /api/chat` — `{ question: string }` → `{ answer, references[] }` (requires OpenRouter credentials)

### Troubleshooting
- Missing `OPENROUTER_API_KEY` returns a `503` from `/api/chat`
- If Recharts animations break type-checking, see the inline `@ts-expect-error` comment around the `shape` prop in `app/page.tsx`
- Re-run `npm install` after updating Tailwind or Framer Motion versions to align PostCSS plugins
