# BriefReady

Turn a pasted client project request into an editable brief, deliverables checklist, and prioritised client question list—separating what is **Confirmed**, what is **Unclear**, and what is **Missing** without inventing details.

**Live App:** ADD-LINK-AFTER-DEPLOY

Freelancers often get vague requests like "need a website for my bakery, something modern, soon." BriefReady shows what the client actually said, what is unclear, and what is missing, so you can ask the right questions before starting.

## Features

- **Single-paste intake (up to 8,000 characters):** Paste raw chat or email text, try one of the 4 built-in example requests, or submit with `Ctrl+Enter` / `Cmd+Enter`.
- **Pinned, read-only original request:** Displays the client's original wording alongside the review, highlighting verified confirmed phrases and unclear/vague spans.
- **Quote-verified extraction:** Every `Confirmed` or `Unclear` item must match an exact phrase in the request (`[start, end]` character offsets). Unverified claims are discarded, and displayed wording comes directly from the client's text.
- **Deterministic guards:**
  - Negated requests (e.g., `"No payments needed"`) are converted to `Constraint or exclusion`.
  - Questions and hedged sentences (`maybe`, `around`, `?`, etc.) are demoted to `Unclear`.
  - Subjective terms (`modern`, `simple`, `ASAP`, `cheap`, `flexible`, etc.) are flagged as `Unclear`.
  - Unstated kickoff decisions (`Pages and scope`, `Content and responsibilities`, `Definition of done`, `Deadline`, `Budget`, `Visual style`) are tracked as `Missing`.
- **Interactive findings review:** Filter by `All`, `Confirmed`, `Unclear`, or `Missing`; edit wording (with `Restore quote` to revert); switch `Confirmed`/`Unclear` labels (`Confirmed` is disabled for items without a client quote); remove points; add inline notes on `Missing` decisions; or add custom open points.
- **Editable deliverables with copy actions:**
  - **Project brief:** Lists confirmed facts only; unclear quotes, user notes, and missing fields stay marked `"To be confirmed"`.
  - **Deliverables checklist:** Tracks confirmed deliverables and features alongside unresolved items and core blockers.
  - **Questions for the client:** Up to 6 plain-English questions ranked by kickoff risk.
  - Supports direct editing (`Discard my text edits` to reset), `Copy`, `Copy all`, and tabbed or combined (`Show all`) views.
- **Non-destructive request editing & browser persistence:** Drafts persist in `localStorage` (`Clear draft and start again` deletes the local draft). `Edit request` lets you revise the pasted text with a `Cancel` option to return to your current review.
- **Automatic rules fallback:** If `/api/analyze` or Gemini is unavailable, client-side rule and lexicon extraction runs automatically so the workflow continues uninterrupted.

## How It Works

```
Browser (React) -> POST /api/analyze (Vercel Function) -> Gemini JSON -> Zod validation
                -> Quote & Rule Verifier (shared/match.ts + shared/analyze.ts)
                -> Findings -> Brief, Checklist & Questions (shared/brief.ts)
```

| Path | Role |
|---|---|
| `api/analyze.ts` | Server-side Gemini proxy (`GEMINI_API_KEY`), raw-stream JSON body fallback, 8,000-char limit (`413`), per-instance IP rate limit (`429`), `<client_request>` prompt isolation, 12 s timeout, `Cache-Control: no-store`. |
| `shared/types.ts` | Categories, kickoff decisions, severity ranks, `Finding` type, and Zod `ProposalListSchema`. |
| `shared/match.ts` | `findSpan`: normalises NFKC Unicode, smart quotes, whitespace, and case with whole-word boundaries, returning exact `[start, end]` offsets in the original text. |
| `shared/analyze.ts` | `verify`, `analyze`, and finding-edit helpers (`addCustomFinding`, `updateFinding`, `removeFinding`). |
| `shared/rules.ts`, `shared/lexicon.ts` | Deterministic rule extraction, negation/tentative detection, and vague-term lexicon. |
| `shared/brief.ts` | Generates the draft brief, deliverables checklist, and ranked client questions. |
| `src/` | React 19, TypeScript, Tailwind CSS v4 interface (`App.tsx`, `Source.tsx`, `Findings.tsx`, `OutputBox.tsx`, `api.ts`, `storage.ts`). |
| `tests/` | Vitest suite (`core.test.ts`, `api.test.ts`), 15 sample request fixtures (`fixtures.ts`), and Playwright browser script (`e2e.py`). |

## Tech Stack

- **Frontend:** React 19, TypeScript 5.8, Vite 8, Tailwind CSS v4
- **Validation & Testing:** Zod 4, Vitest 5, Playwright (Python E2E script)
- **Backend & AI:** Vercel Node serverless function (`api/analyze.ts`), Google Gemini API (`gemini-flash-latest`, `temperature: 0`, structured JSON `responseSchema`)

## Running Locally

```bash
npm install
npm run dev      # Start frontend locally (uses rules fallback without serverless API)
npm test         # Run unit tests (36 tests across tests/core.test.ts and tests/api.test.ts)
npm run build    # Type-check (tsc --noEmit) and build production bundle to dist/
```

To run with `/api/analyze` locally, copy `.env.example` to `.env.local`, set `GEMINI_API_KEY`, and run `npx vercel dev`.

Browser E2E check (requires Playwright for Python):

```bash
npm run build && npx vite preview
python tests/e2e.py
```

## Privacy, Security & Scope

- **No accounts or database:** Drafts are stored only in the user's browser `localStorage`.
- **Server-side API key:** `GEMINI_API_KEY` stays inside `api/analyze.ts`; responses set `Cache-Control: no-store`.
- **Prompt isolation:** Request text is wrapped in `<client_request>` tags with embedded tags stripped, and AI output is validated by Zod and `findSpan`.
- **Human verification required:** Quote matching verifies that cited words appear in the request, not that intent was interpreted correctly. Review all extracted points and questions before sending.
- **Current scope:** English text only; the rules fallback uses a fixed pattern and lexicon set; IP rate limiting in `api/analyze.ts` is stored in memory per serverless instance.

## AI assistance

Built with AI coding assistance (Claude by Anthropic and Google Antigravity). Runtime AI: Groq API (`openai/gpt-oss-120b`), with Google Gemini as an optional backup provider. Every AI result is checked in code against the client's exact words, and a rules-based fallback runs if no AI is available.
