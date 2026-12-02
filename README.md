# Friendly Games

Original party games for 1–4 players on one device.

- **Phone / tablet:** every player gets a colored touch zone at the top or bottom edge. Top zones are drawn upside down for the people sitting opposite.
- **Web on a computer:** single player, or local multiplayer on one keyboard. P1 `A`/`D` (or Space), P2 `←`/`→`, P3 `J`/`L`, P4 `V`/`N` (or numpad 4/6). `Esc` goes back to the menu.
- Empty seats can be filled with CPU players.

See [GAMES.md](GAMES.md) for the list of games and their status, and [ASSETS.md](ASSETS.md) for the art and sound slots.

## Run the web version

No build step. Serve the `www` folder and open it in a browser:

```
npm run serve        # http://localhost:8080
```

Opening `www/index.html` straight from disk won't work, because browsers block JavaScript modules on `file://`.
Once loaded over http(s) it caches itself, works offline, and can be installed with "Add to Home screen".

The `Web (GitHub Pages)` workflow publishes `www/` on every push to `main`. One-time setup: in the repo go to Settings → Pages → Build and deployment → Source: **GitHub Actions**. The site is then at `https://waleedhaidercodes.github.io/friendly-games/`.

## Android

The Android app wraps the same web code with [Capacitor](https://capacitorjs.com/).

- **From CI:** the `Android APK` workflow builds a debug APK on every push and attaches it to the [Latest build](../../releases/tag/latest) release. Open that page on your phone, download `friendly-games-debug.apk`, and allow installing from your browser.
- **Locally:** `npm install`, `npx cap add android` (first time), `npx cap sync android`, then `npx cap open android` to build in Android Studio.

For the Play Store you'll need a release keystore (kept secret, never committed) and a signed AAB. That's a later step.

## Code layout

- `www/js/engine.js`: seats and touch zones, keyboard mapping, sound, round/match flow, solo scoring with best score.
- `www/js/assets.js`, `www/js/assets-manifest.js`: optional art and sound loading with code-drawn fallbacks.
- `www/js/games/*.js`: one file per game. A game exports `{ id, title, tagline, howTo, icon, minPlayers, maxPlayers, barFrac, targetScore, tapAnywhere, bg, create(api) }`. `create` returns `{ update, render, down, up }` and calls `api.endRound(winner)` (party) or `api.finish(score)` (solo).
- `www/js/main.js`: menu, player and CPU counts, how-to sheet.
- `tools/asset-index.mjs`: run `npm run assets` after adding art or sound files.
