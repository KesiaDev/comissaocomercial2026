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

- Commission rules live only in `src/lib/comissoes.ts` (pure, covered by `src/test/comissoes.test.ts`); UI and server code call it and never re-implement a rule. Why: one tested source for money.
- Monthly figures are computed on the server (`src/lib/fecho.server.ts` via `getFecho`) and filtered per role there; sellers have no table access to sales, Wise, corrections or adjustments. Why: sellers must never receive other sellers' data.
- Roulette draws happen only in the `girarRoleta` server function and `giros` rows are insert-only from the server. Why: results must not be forgeable or repeatable.
- Month state rules (only the approver approves/returns/reopens, open pendências block approval, history) are enforced by the `meses_regras` database trigger, not just the UI.
- Staff writes (corrections, Wise, adjustments, notes, conversation) go from the browser through the Supabase client under RLS; server functions are for computed reads and privileged actions.
- UI copy is European Portuguese; colours come from tokens in `src/styles.css` (per-seller colours are `--v-<vendedor>`).
- Access: people sign in with a simple login name mapped to an internal address by `src/lib/login.ts`; only the admin creates accounts and sets passwords (`criarAcesso`/`definirSenha`), public sign-up is off, and the `convites` row gives the role via trigger `handle_new_user`. Why: the owner wants login + password only, no e-mail flows.
- Wise spreadsheet sync lives in `src/lib/wise-sheets.ts` (pure parser, tested) and `src/lib/wise-sync.server.ts` (Google Sheets via connector gateway, keyed by `wise.origem_chave`), triggered manually via `sincronizarWise` and hourly via `/api/public/jobs/sync-wise`. Why: keep Wise receipts updated without duplicating rows or overwriting staff edits.
- What each role receives from a month is decided only in `src/lib/visao.ts` (`dadosDoPapel`, pure, tested in `src/test/visao.test.ts`) and called by `getFecho`; marketing gets all sales without commission fields, finance gets only per-seller totals. Why: one tested place for who sees what.
- Per-sale notes live in `avisos_venda` (insert-only history; marketing and staff write, only staff mark as handled), read/written from the browser under RLS via `avisosOptions`.
- Hotmart ingest uses pure `src/lib/hotmart.ts` conversion and server-only helpers, with atomic database upserts that preserve CSV affiliate/exchange fields and all manual tables; hourly recovery uses persisted small batches. Why: avoid lost events, forged writes and long jobs.
- Payment publication is a separate month timestamp guarded by database triggers; reopened or changed payments become provisional again. Why: approval and sharing must not be confused.
