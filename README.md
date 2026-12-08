# Veylor Studio

Portfolio site for Benotos. Static HTML, CSS, and JavaScript. No build step. Vercel serves it with clean URLs (`vercel.json`).

```bash
python3 -m http.server 4321
```

Open `http://127.0.0.1:4321/`.

Pasting `https://www.veylor.fun/` in Discord, WhatsApp, Slack, iMessage, or X loads the card in `images/brand/og.jpg`. The tags are in `index.html`. Chat apps cache that card, so a new image shows up after the next deploy and after the app refreshes its preview.

`dev.html` and `art.html` redirect to `#projects` and `#gallery`.

## Add a project

Edit `data/projects.json`. Each object:

| Field | What to put |
| --- | --- |
| `id` | Short slug. Also the preview filename. |
| `name` | Card title. |
| `summary` | One sentence you can defend from the repo. |
| `note` | Optional. Use a `TODO:` prefix when something is missing. |
| `category` | `product`, `launch`, `agent`, or `store`. These are the filter buttons. |
| `stack` | Only tools the code actually uses. |
| `updated` | `YYYY-MM`, or `TODO`. |
| `repoUrl` | `https://github.com/...` or `null`. |
| `liveUrl` | A URL you have opened and seen load, or `null`. |
| `preview` | Path to an image, for example `images/projects/my-project.jpg`. |
| `featured` | `true` puts it in the top bento (keep that set small). |
| `fork` | `true` shows a fork badge. |

Drop the preview in `images/projects/`. A wide 1200×750 image works best. If you do not have a screenshot, copy one of the SVG placeholders and change the name.

## Add artwork

1. Put the image in `images/art/`. JPG or WEBP keeps the page fast. The original 11MB PNG is kept as `images/art/one-chain-original.png`; the gallery loads `images/art/one-chain.jpg` instead.
2. Add an object to `data/gallery.json`:

```json
{
  "src": "images/art/your-file.jpg",
  "alt": "What is in the picture",
  "title": "Piece title",
  "meta": "Year or series",
  "width": 1200,
  "height": 1200
}
```

`width` and `height` are the file's pixel size. They keep the masonry from jumping before the image loads.

The gallery is a masonry grid. Click a piece to open the lightbox. Arrow keys move between pieces, Escape closes it.

A row with `"hidden": true` stays in the file and is left out of the public grid, the filters, the hero reel, and the piece count. `"year"` shows in the lightbox when it is set.

To hide, edit, delete, or add pieces in the browser, open `/admin`. That page is not in the public nav. Setup is in `ADMIN.md`.

Titles that still say `TODO` are labels from the previous site, not final names.

Artwork harvested from the other public repos lives in `images/art/display` (what the page loads) and `images/art/originals` (the files as they were in those repos). Each gallery row’s `meta` names the source path. Peptide product photos, charts, and favicons were not treated as artwork.

Pieces Benotos sent outside GitHub are in `images/art/originals/commissions`. All eighty are in the gallery. Six of the last batch were already on the site (the Pepe bear photocopier, red carpet, and helicopter, the Mino field, the $CWAT lagoon banner, and Return to Memes), so those rows were retitled and replaced with the sharper files instead of being added twice. Groups are Damonks, $BUB, SAMU, PWEG, HOPER, $DERK, Doodles, $MEGUSTA, FRUG, WOJAK 2.0, Duck, Pudgy Penguins, Solana Bull, $RONKE, Bonke, $SEPE, Pepe, Frigger, Frenchie, WONKE, Pepe Bear, Dodo, Mino, $PENG, and Commissions for pieces with no name on the art. Set `"wide": true` on a gallery row when the image is a banner, and `"feature": true` to put it in the hero reel.

## TODOs still open

- Real titles and years on the gallery pieces in `data/gallery.json`.
- **MeatDAO** (`https://meat-dao-uplink.vercel.app`) is live, but `github.com/Benotos/meat-dao-uplink` is not a public repo. The card does not claim a stack. Add `repoUrl` when the repo is public.
- **SHADE** links `https://shade-gateway.vercel.app` in its README. Vercel returned `DEPLOYMENT_PAUSED`, so the card has no live button.
- **UK Peptides** references `ukpeptides-domain.vercel.app`, which returned 404.
- **Just Buy It Hub** has GitHub Pages turned on, but `https://benotos.github.io/just-buy-it-hub/` returned 404 because the file is not named `index.html`.
- `pengsol.fun` loads as “$PENG — The Penguin on Solana”. There is no matching public repo, so the card has a live link and no stack.
- The résumé header says `www.veylor.com`. That host is a German watchmaking house, so it is not linked. The portfolio on the résumé is `veylor.fun`.

Hiring email is benotosben@gmail.com. The résumé file is `resume.pdf`.

These public repos were left out as throwaways: `gemini-backend` and the `Benotos` profile repo. `project` is included because it is a NEURALCHAIN interface, not an empty starter. This studio repo is included because the résumé lists Veylor Studio at veylor.fun.

## What a card is allowed to say

Summaries were written from each repo’s files (pages, README, `package.json`, languages). They are not client lists. If a sentence is wrong, change it in `data/projects.json`.
