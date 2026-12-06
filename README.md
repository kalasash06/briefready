# BriefReady

Paste a vague project request and get an editable draft brief that separates what the client
**confirmed**, what is **unclear** and what is **missing**, without inventing details.

**Live link:** _add after deploying_

## Features (Round 2)
- Paste one request; the original wording stays beside the review, with cited phrases highlighted
- Confirmed / Unclear / Missing labels; every Confirmed or Unclear extraction quotes the request
- Vague-term flagging and six kickoff decisions (scope, content, definition of done, date, budget, style)
- Editable findings (including inline notes on Missing decisions), brief, deliverables checklist and prioritised client questions (up to 6), with Copy and Copy all
- Non-destructive `Edit request` flow (`Cancel` returns to your reviewed draft), `Ctrl+Enter` submit, and draft saved in browser with `Clear draft`
- Rules fallback, so the app still works if the AI is unavailable

## How it works
```
Browser -> /api/analyze (Vercel function) -> Gemini (JSON) -> Zod check
        -> quote verifier -> findings -> editable brief, checklist, questions
```
| File | Role |
|---|---|
| `shared/match.ts` | Finds each quote in the request and returns its position |
| `shared/analyze.ts` | Drops unproven items, demotes vague or tentative ones, adds Missing decisions |
| `shared/rules.ts`, `shared/lexicon.ts` | Fallback extraction and vague terms |
| `shared/brief.ts` | Brief, checklist and questions |
| `api/analyze.ts` | Keeps the API key on the server; raw-stream body fallback, length and rate limits |
| `src/` | React interface |

Main technical decision: the AI only *proposes* quotes. Code checks them, and the text shown
is the client's own words, not the model's.

## Run it
```bash
npm install
npm run dev      # interface only; uses the rules fallback
npm test         # unit tests (36 tests across tests/core.test.ts and tests/api.test.ts)
npx vercel dev   # interface plus API; put GEMINI_API_KEY in .env.local
```
Browser test: `npm run build && npx vite preview`, then `python3 tests/e2e.py` (needs Playwright for Python).

## Deploy
Import the repository in Vercel (preset: Vite), add `GEMINI_API_KEY` under Environment Variables, deploy.

## Changes from the Round 1 plan
- AI timeout is 12 s on the server (14 s in the browser) instead of 6 s, to avoid needless fallbacks.
- The model returns only category, label and quote. Priority is assigned by code, and displayed wording is the quote itself.
- Negated requests ("no payments") become exclusions; questions and hedged sentences are Unclear.
- Added raw-stream request body fallback in `api/analyze.ts` for Vite preset compatibility, plus `Edit request` and checklist edit sync.
- TypeScript is pinned to `^5.8.3` for clean registry resolution.
- Interactive proof jumping, the Client Reply Loop and the Start-Readiness Check are Round 3 work.
- Freelancer walkthroughs have not been done yet (see `docs/evidence`).

## Three improvements for Round 3
1. **Bidirectional Proof Navigation & Multi-Span Inspection:** click any finding to scroll and spotlight its exact phrase in the request (and click a highlighted phrase to jump to its finding), handling multiple/overlapping spans.
2. **Client Reply Loop (`userLocked` Diff Merge):** paste the client's answers, re-verify, and review what moves from Missing/Unclear to Confirmed while preserving manual edits.
3. **Start-Readiness Gate & Handoff Pack:** show which kickoff decisions still block the start, warn on unresolved blockers, and export a clean client-ready summary.

## Privacy, security and limits
- No accounts or database. The request is sent to Google's Gemini API when AI is configured.
- API key stays server-side. Request text is treated as data; unproven output is discarded.
- The quote check proves words exist, not that they were interpreted correctly. Review every point.
- English only. The rules fallback recognises a limited vocabulary. The rate limit is per server instance.

## Disclosure
Code and documentation were written with significant AI assistance (Claude by Anthropic for the
initial Round 2 build; Google Antigravity / Gemini for Round 1 planning, code review, Vercel
request-body and checklist fixes, and Round 2 packaging) during the event windows. External
service: Google Gemini API. Libraries: React, Vite, TypeScript, Tailwind CSS, Zod, Vitest, under
their own licences. Test requests in `tests/fixtures.ts` are illustrative, not real client messages.
