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
- Migrated from an earlier Lovable project; keep imported routes, domain logic (src/lib/*.ts) and visual tokens unless the user asks for a change. Why: source-preserving migration.
- Every app table carries user_id with one owner-scoped policy; new tables follow the same pattern. Why: each account is a separate school.
- Imported ownership is linked only through public.migration_identities and claim_migrated_identity() after a confirmed email match; never trust client-supplied user IDs. Why: prevents account takeover of imported data.
- New owner-scoped tables get their own static UPDATE line inside claim_migrated_identity(); never build its SQL dynamically. Why: otherwise imported rows stay with the old ID, and dynamic SQL in a definer function is a security finding.
- Storage buckets comprovantes, logos and fotos-alunos stay private, with paths starting with the owner's user ID. Why: policies key on the first folder.
- One AppSessionProvider in __root.tsx owns auth state; sign-out cancels and clears the query cache first. Why: avoids cross-account data leaks.
- AI calls go through @lovable.dev/ai-gateway inside authenticated server functions; regenerate src/generated/ai-gateway with `bunx ai-gateway generate --model <id>` when a model changes. Why: typed contracts per model.
- Browser regression scripts live in src/test/*.check.py and run with a signed-in sandbox session, not vitest.
