<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All app state lives in the in-app mock store (`src/store/app-store.ts`); pages never fetch. Why: the preview cannot run the Python server.
- The only server call is the assistant's wording step (`src/lib/assistant.functions.ts`, own `GEMINI_API_KEY`, called directly, not via the Lovable gateway). Retrieval, clearance, refusals and citations stay in `src/services/ai/rag.ts`; the model gets only the cited articles and its failure falls back to the built-in answer. Why: the owner chose their own Gemini key, and guardrails must not depend on a model.
- Access rules live in `src/auth/permissions.ts` and `src/lib/workflow.ts`, and store actions re-check them; pages only hide controls. Why: one place to change a rule.
- `backend/` is a standalone FastAPI demo for local use and mirrors those rules; it is not deployed or imported by the web app.
- Data is synthetic and dates derive from `DEMO_NOW` in `src/lib/format.ts`. Why: server and browser must render the same values.
- Rule tests go in `src/test/rules.test.ts` (web) and `backend/tests` (API).
