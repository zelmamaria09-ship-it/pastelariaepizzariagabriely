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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Brand mark

- The brand logo is the CDN asset pointer `src/assets/logo-gabriely.png.asset.json` (circular crop, transparent corners); `public/favicon.png` is a 64px copy of it and `public/cardapio.html` embeds the pointer's `url` in `#heroStage`. Reuse that pointer instead of re-uploading the logo, and regenerate `favicon.png` whenever the mark changes.

## Order item names

- Build cart and WhatsApp item labels through `fullName` and `lineLabel` from the current menu name, adding the product type for abbreviated pastel names; this keeps saved carts, repeated orders and outgoing messages consistent without changing administrator data.

## Product photo rendering

- Use `object-fit: contain` in product cards, admin thumbnails and enlarged photo dialogs so every photo keeps its original proportions without display cropping.

## Shared order history

- Treat `list_today_orders` as the token-protected, permanent shared order history despite its legacy name; use `update_order_status` for received/sent timestamps so all devices read the same authoritative status.
- Allocate daily numbers atomically through the orders insert trigger and private date-keyed counter; expose `daily_number` as `number` in history and return it from `create_order`, retaining the global identity only for compatibility. Never substitute browser-generated numbers after an RPC failure.
