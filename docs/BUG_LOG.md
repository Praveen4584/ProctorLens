# Bug & Edge-Case Log

## 1. Late submissions got 401 instead of being flagged (found Hour 1)
- **Symptom:** API test "late submit beyond grace is accepted but flagged" returned 401.
- **Root cause:** Session token `exp` was set to `expiresAt + GRACE`, so a submit just past grace failed auth before the timing logic ran.
- **Fix:** Token outlives the deadline (1h). The *timer module* is the single authority on lateness; auth only proves identity.
- **Lesson:** Keep authentication and deadline policy as separate concerns.

## 2. Relative import depth in nested route handlers (found Hour 1)
- **Root cause:** Miscounted `../` in `reviewer/sessions/[id]/route.ts`; caught by `tsc --noEmit`.
- **Mitigation:** Typecheck is part of the workflow; consider a `@/` path alias in Hour 2.
