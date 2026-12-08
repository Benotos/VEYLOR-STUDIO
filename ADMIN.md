# Gallery admin

`/admin` edits the gallery in the browser. It is not linked from the public site, and the page asks crawlers not to index it.

The live site is static. A save commits to `main` on `Benotos/VEYLOR-STUDIO`. www.veylor.fun changes only after the next Vercel deploy. That deploy is automatic once the Vercel project `veylor-studio` is connected to this repo under Vercel Git settings. Until then, deploy the `main` branch by hand.

## Create the token

1. Open GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.
2. Resource owner: your user. Repository access: **Only select repositories** → `Benotos/VEYLOR-STUDIO`.
3. Permissions: Repository **Contents: Read and write**. Nothing else is required.
4. Generate the token and copy it. GitHub shows it once.

## Use the page

1. On the deployed site open `https://www.veylor.fun/admin`. Locally, with `python3 -m http.server`, open `http://127.0.0.1:4321/admin.html`.
2. Paste the token and choose Connect. It is stored in `localStorage` on this browser only. The page sends it to `api.github.com` and never writes it into a file or a commit.
3. Click a piece. Edit the title, category, or year. **Hide** keeps the file and sets `"hidden": true`, so the public gallery, filters, hero reel, and piece count skip it. **Unhide** clears that flag. **Delete permanently** asks you to confirm, then removes the row and the image file (the web file and the stored original, when there is one) on the next save.
4. Add art by dropping images on the box or choosing files. You can add several at once. Each file is resized in the browser to a JPEG at most 1800 pixels wide, then committed under `images/art/display/`. The uncompressed original is not uploaded.
5. Choose **Save**. Hide, edit, delete, and new files go into one commit on `main`. The status line then reads **Saved, will be live after deploy.**
6. **Forget token** deletes it from this browser.

If `main` moved while the page was open, the save stops instead of overwriting the newer commit. Reload and save again.

Do not commit the token. Do not paste it into an issue, a chat, or `ADMIN.md`.
