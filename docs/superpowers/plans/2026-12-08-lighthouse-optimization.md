# Lighthouse Performance, Accessibility & SEO Optimization Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate unwanted `HomePage` API calls and fix every bottleneck identified in the Lighthouse audit (`0.361` CLS, `fetchMe` render gate, render-blocking Google Fonts, `500x500` list thumbnails, missing button `aria-label`s, low-contrast `--text-muted`, and invalid `/robots.txt`).

**Architecture:** Six self-contained tasks inside `frontend/`: remove `Selected For You` from `HomePage`, hydrate `authStore` optimistically from cached JWT, switch Google Fonts to non-blocking + bypass `gstatic.com` in `sw.js`, introduce `getSmallThumbnail` (`150x150`) for list rows, fix A11y contrast and icon-button labels, and add `public/robots.txt` blocking AI bots. Pure JS helpers and static config are verified with Node's built-in `node --test` runner, followed by `npm run build`.

**Tech Stack:** React 19, Vite 7, Zustand 5, Tailwind CSS 4, Service Worker, Node 22 `node:test`.

**Spec:** [2026-12-08-lighthouse-optimization-design.md](../specs/2026-12-08-lighthouse-optimization-design.md)

## Global Constraints

- Preserve `500x500` `song.thumbnail` for `HomePage` Hero and `Player.jsx` fullscreen artwork; only list rows (`SongCard`, `DraggableQueue`) use `150x150`.
- Keep `playerStore.js` auto-queue radio suggestions intact; only remove `HomePage`'s `Selected For You` fetch.
- Do not modify `public/_headers` CSP rules.
- Maintain `fetchMe()` background token revalidation and 401 logout behavior.
- Add no new npm dependencies; use `node --test` for unit checks and `npm run build` for bundle verification.

## Review Focus

- Malformed/corrupt `access_token` in `localStorage` must not keep `token` set (`decodeToken` returning `null` clears corrupt state instead of mounting `<AppLayout />`).
- Non-`saavncdn.com` or missing thumbnail URLs passed to `getSmallThumbnail()` must return safely without throwing or corrupting URLs.
- `sw.js` bypassing `gstatic.com` must still leave all first-party static asset caching intact.
- `User-agent: *` in `robots.txt` must not trigger Lighthouse's `is-crawlable` failure while all listed AI bots are explicitly disallowed (`Disallow: /`).
- Mobile bottom-nav (`Sidebar.jsx`) and Light/Void themes (`theme.js`, `index.css`) must both meet readable contrast without breaking active/inactive visual hierarchy.

---

### Task 1: Remove `Selected For You` from `HomePage`

**Files:**
- Modify: `frontend/src/pages/HomePage.jsx:1-125`
- Test: `frontend/tests/lighthouse-optimizations.test.mjs`

**Interfaces:**
- Consumes: `useAuthStore`, `usePlayerStore`, `useLibraryStore`
- Produces: `HomePage` rendering `Current Vibe`, `Recent Explorations`, `Up Next`, `Collected Works`, or `EmptyState` with zero `/api/saavn/songs/:id/suggestions` calls on mount.

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/lighthouse-optimizations.test.mjs` and add the `HomePage` static/source regression test:

```js
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

test("HomePage does not fetch suggestions or render Selected For You", () => {
  const src = fs.readFileSync(path.join(root, "src/pages/HomePage.jsx"), "utf8");
  assert.equal(src.includes("/suggestions"), false);
  assert.equal(src.includes("Selected For You"), false);
  assert.equal(src.includes("recommended"), false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test frontend/tests/lighthouse-optimizations.test.mjs`
Expected: FAIL (`AssertionError: true == false`) because `HomePage.jsx` currently contains `/suggestions`, `Selected For You`, and `recommended`.

- [ ] **Step 3: Remove `Selected For You` state, effect, and JSX from `frontend/src/pages/HomePage.jsx`**

Remove unused imports (`useEffect`, `useState`, `AlertBanner`, `api`, `getApiErrorMessage`, `saavnToSong`), remove `recommended`/`loadingRec`/`recError` state and the `fetchRec` `useEffect`, remove `<AlertBanner ... />` and the `Selected For You` `<section>`, and simplify the `EmptyState` guard to `!currentSong && history.length === 0 && likedSongs.length === 0 && queue.length === 0`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test frontend/tests/lighthouse-optimizations.test.mjs`
Expected: PASS (1/1 passed).

- [ ] **Step 5: Commit**

```bash
git -C frontend add src/pages/HomePage.jsx tests/lighthouse-optimizations.test.mjs
git -C frontend commit -m "perf(home): remove Selected For You suggestions fetch and layout shift"
```

---

### Task 2: Optimistic Auth Hydration in `authStore`

**Files:**
- Modify: `frontend/src/store/authStore.js:22-39`
- Test: `frontend/tests/lighthouse-optimizations.test.mjs`

**Interfaces:**
- Consumes: `localStorage.getItem("access_token")`, `decodeToken(token)`
- Produces: `useAuthStore` initialized with `{ user: storedUser, token: initialToken, loading: false }` where `initialToken = storedUser ? storedToken : null`.

- [ ] **Step 1: Write the failing test**

Append to `frontend/tests/lighthouse-optimizations.test.mjs`:

```js
test("authStore initializes loading: false and guards malformed tokens", () => {
  const src = fs.readFileSync(path.join(root, "src/store/authStore.js"), "utf8");
  assert.match(src, /const initialToken = storedUser \? storedToken : null;/);
  assert.match(src, /loading:\s*false/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test frontend/tests/lighthouse-optimizations.test.mjs`
Expected: FAIL because `authStore.js` currently sets `loading: true` and passes `storedToken` directly.

- [ ] **Step 3: Update `frontend/src/store/authStore.js` initialization**

Compute `const initialToken = storedUser ? storedToken : null;` right after `storedUser`, clear `"access_token"` if `storedToken && !storedUser`, and initialize `useAuthStore` with `token: initialToken` and `loading: false`. Keep `fetchMe()` in `App.jsx` unchanged so background validation, token refresh, and 401 logout still run on startup.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test frontend/tests/lighthouse-optimizations.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git -C frontend add src/store/authStore.js tests/lighthouse-optimizations.test.mjs
git -C frontend commit -m "perf(auth): hydrate cached session optimistically to unblock first paint"
```

---

### Task 3: Non-Blocking Google Fonts & Service Worker `gstatic.com` Bypass

**Files:**
- Modify: `frontend/index.html:63-67`
- Modify: `frontend/public/sw.js:21-35`
- Test: `frontend/tests/lighthouse-optimizations.test.mjs`

**Interfaces:**
- Consumes: Google Fonts CSS URL in `index.html`; `fetch` event `url.hostname` in `sw.js`
- Produces: Non-render-blocking font stylesheet with `<noscript>` fallback; `sw.js` bypass for `gstatic.com`.

- [ ] **Step 1: Write the failing test**

Append to `frontend/tests/lighthouse-optimizations.test.mjs`:

```js
test("index.html loads Google Fonts non-blockingly and sw.js bypasses gstatic.com", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /fonts\.googleapis\.com\/css2[^>]*media="print"[^>]*onload="this\.media='all'"/);
  assert.match(html, /<noscript>[\s\S]*fonts\.googleapis\.com\/css2[\s\S]*<\/noscript>/);

  const sw = fs.readFileSync(path.join(root, "public/sw.js"), "utf8");
  assert.match(sw, /url\.hostname\.includes\("gstatic\.com"\)/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test frontend/tests/lighthouse-optimizations.test.mjs`
Expected: FAIL because `index.html` lacks `media="print"`/`onload` and `sw.js` lacks `gstatic.com`.

- [ ] **Step 3: Update `frontend/index.html` and `frontend/public/sw.js`**

- In `frontend/index.html`: change the Google Fonts `<link>` to `media="print" onload="this.media='all'"` and add `<noscript><link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet" /></noscript>`.
- In `frontend/public/sw.js`: add `url.hostname.includes("gstatic.com") ||` to the early-return bypass list (and bump `CACHE = "song-v2"` so deployed clients pick up the updated SW).

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test frontend/tests/lighthouse-optimizations.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git -C frontend add index.html public/sw.js tests/lighthouse-optimizations.test.mjs
git -C frontend commit -m "perf(fonts): make Google Fonts non-blocking and bypass gstatic in SW"
```

---

### Task 4: Right-Sized List Thumbnails (`saavn.js`, `SongCard.jsx`, `Player.jsx`)

**Files:**
- Modify: `frontend/src/utils/saavn.js:1-13`
- Modify: `frontend/src/components/SongCard.jsx:1-150`
- Modify: `frontend/src/components/Player.jsx:293-297`
- Test: `frontend/tests/lighthouse-optimizations.test.mjs`

**Interfaces:**
- Produces:
  - `saavnToSong(s)` returning `thumbnail` (`500x500`) and `thumbnailSmall` (`150x150` -> `50x50` -> `thumbnail`).
  - `getSmallThumbnail(song)` returning `song?.thumbnailSmall`, or rewriting `-500x500.` -> `-150x150.` when `song?.thumbnail` includes `saavncdn.com`, or falling back to `song?.thumbnail || ""`.
- Consumes: `getSmallThumbnail(song)` in `SongCard.jsx` (`44px`/`48px` row) and `Player.jsx` (`DraggableQueue` `40px` row), with `loading="lazy" decoding="async"`.

- [ ] **Step 1: Write the failing test**

Append to `frontend/tests/lighthouse-optimizations.test.mjs`:

```js
import { saavnToSong, getSmallThumbnail } from "../src/utils/saavn.js";

test("saavnToSong and getSmallThumbnail return 150x150 for list views while preserving 500x500", () => {
  const mapped = saavnToSong({
    id: "abc",
    name: "Track",
    duration: "200",
    artists: { primary: [{ name: "Artist" }] },
    image: [
      { quality: "50x50", url: "https://c.saavncdn.com/1/x-50x50.jpg" },
      { quality: "150x150", url: "https://c.saavncdn.com/1/x-150x150.jpg" },
      { quality: "500x500", url: "https://c.saavncdn.com/1/x-500x500.jpg" },
    ],
  });
  assert.equal(mapped.thumbnail, "https://c.saavncdn.com/1/x-500x500.jpg");
  assert.equal(mapped.thumbnailSmall, "https://c.saavncdn.com/1/x-150x150.jpg");

  // Cached legacy song from localStorage / DB with only 500x500 saavncdn URL
  assert.equal(
    getSmallThumbnail({ thumbnail: "https://c.saavncdn.com/1/x-500x500.webp" }),
    "https://c.saavncdn.com/1/x-150x150.webp"
  );
  // Non-saavncdn URL and nullish inputs remain untouched / safe
  assert.equal(
    getSmallThumbnail({ thumbnail: "https://example.com/cover-500x500.jpg" }),
    "https://example.com/cover-500x500.jpg"
  );
  assert.equal(getSmallThumbnail(null), "");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test frontend/tests/lighthouse-optimizations.test.mjs`
Expected: FAIL with `SyntaxError: The requested module '../src/utils/saavn.js' does not provide an export named 'getSmallThumbnail'`.

- [ ] **Step 3: Implement `thumbnailSmall` + `getSmallThumbnail` and wire into `SongCard.jsx` and `Player.jsx`**

- In `frontend/src/utils/saavn.js`: compute `thumbnail` (`500x500` fallback), add `thumbnailSmall` (`150x150` -> `50x50` -> `thumbnail`), and export `getSmallThumbnail(song)`.
- In `frontend/src/components/SongCard.jsx`: import `getSmallThumbnail` and update the `<img>` on line 148 to `src={getSmallThumbnail(song)} loading="lazy" decoding="async"`.
- In `frontend/src/components/Player.jsx`: import `getSmallThumbnail` and update `DraggableQueue`'s `<img>` on line 295 to `src={getSmallThumbnail(song)} loading="lazy" decoding="async"` (keeping fullscreen artwork on `currentSong.thumbnail`).

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test frontend/tests/lighthouse-optimizations.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git -C frontend add src/utils/saavn.js src/components/SongCard.jsx src/components/Player.jsx tests/lighthouse-optimizations.test.mjs
git -C frontend commit -m "perf(images): serve 150x150 thumbnails with lazy decoding on list rows"
```

---

### Task 5: Accessibility Contrast & Accessible Button Names

**Files:**
- Modify: `frontend/src/index.css:10`
- Modify: `frontend/src/utils/theme.js:21,29`
- Modify: `frontend/src/components/Sidebar.jsx:48-54`
- Modify: `frontend/src/components/Player.jsx:137-141,159,163,188-203,300`
- Modify: `frontend/src/components/SongCard.jsx:170-177`
- Modify: `frontend/src/components/LikeButton.jsx:15`
- Test: `frontend/tests/lighthouse-optimizations.test.mjs`

**Interfaces:**
- Produces: WCAG AA-friendly `--text-muted` (`rgba(255, 255, 255, 0.62)` in Void, `rgba(0, 0, 0, 0.6)` in Light), removal of `opacity: 0.6` stacking in `Sidebar.jsx`, and explicit `aria-label` attributes on all icon-only buttons across `Player.jsx`, `SongCard.jsx`, and `LikeButton.jsx`.

- [ ] **Step 1: Write the failing test**

Append to `frontend/tests/lighthouse-optimizations.test.mjs`:

```js
test("A11y contrast tokens and Player/SongCard aria-labels are configured", () => {
  const css = fs.readFileSync(path.join(root, "src/index.css"), "utf8");
  assert.match(css, /--text-muted:\s*rgba\(255,\s*255,\s*255,\s*0\.62\)/);

  const theme = fs.readFileSync(path.join(root, "src/utils/theme.js"), "utf8");
  assert.match(theme, /--text-muted",\s*"rgba\(255,\s*255,\s*255,\s*0\.62\)"/);
  assert.match(theme, /--text-muted",\s*"rgba\(0,\s*0,\s*0,\s*0\.6\)"/);

  const sidebar = fs.readFileSync(path.join(root, "src/components/Sidebar.jsx"), "utf8");
  assert.equal(sidebar.includes("opacity: isActive ? 1 : 0.6"), false);

  const player = fs.readFileSync(path.join(root, "src/components/Player.jsx"), "utf8");
  assert.match(player, /aria-label=\{isPlaying \? "Pause" : "Play"\}/);
  assert.match(player, /aria-label="Next track"/);
  assert.match(player, /aria-label="Previous track"/);

  const card = fs.readFileSync(path.join(root, "src/components/SongCard.jsx"), "utf8");
  assert.match(card, /aria-label=\{`More options for \$\{song\.title\}`\}/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test frontend/tests/lighthouse-optimizations.test.mjs`
Expected: FAIL on contrast tokens, `Sidebar.jsx` opacity, and missing `aria-label` attributes.

- [ ] **Step 3: Apply contrast and `aria-label` updates**

- Update `--text-muted` in `frontend/src/index.css` (`rgba(255, 255, 255, 0.62)`) and `frontend/src/utils/theme.js` (`rgba(255, 255, 255, 0.62)` dark / `rgba(0, 0, 0, 0.6)` light).
- Remove `opacity: isActive ? 1 : 0.6` from the mobile nav label `<span>` in `frontend/src/components/Sidebar.jsx`.
- Add `aria-label` to icon-only `<button>` elements in `frontend/src/components/Player.jsx` (mini Play/Pause & Next; fullscreen Collapse, Song Options, Prev, Play/Pause, Next, Shuffle, Repeat, Queue Remove), `frontend/src/components/SongCard.jsx` (`Remove ${song.title}`, `More options for ${song.title}`), and `frontend/src/components/LikeButton.jsx` (`aria-label={liked ? \`Unlike ${song.title}\` : \`Like ${song.title}\`}`).

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test frontend/tests/lighthouse-optimizations.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git -C frontend add src/index.css src/utils/theme.js src/components/Sidebar.jsx src/components/Player.jsx src/components/SongCard.jsx src/components/LikeButton.jsx tests/lighthouse-optimizations.test.mjs
git -C frontend commit -m "a11y: improve muted text contrast and add aria-labels to icon controls"
```

---

### Task 6: Add `robots.txt` for SEO & AI Crawler Blocking + Full Build Verification

**Files:**
- Create: `frontend/public/robots.txt`
- Test: `frontend/tests/lighthouse-optimizations.test.mjs`

**Interfaces:**
- Produces: `frontend/public/robots.txt` declaring a private-page notice, `Disallow: /` for AI/LLM scrapers (`GPTBot`, `ChatGPT-User`, `OAI-SearchBot`, `CCBot`, `Google-Extended`, `anthropic-ai`, `ClaudeBot`, `Claude-Web`, `PerplexityBot`, `Bytespider`, `Applebot-Extended`, `Amazonbot`, `Meta-ExternalAgent`, `FacebookBot`), and `User-agent: *` `Allow: /`.

- [ ] **Step 1: Write the failing test**

Append to `frontend/tests/lighthouse-optimizations.test.mjs`:

```js
test("robots.txt exists, states private/no-AI policy, blocks AI bots, and keeps * crawlable", () => {
  const robots = fs.readFileSync(path.join(root, "public/robots.txt"), "utf8");
  assert.match(robots, /private/i);
  assert.match(robots, /no ai/i);
  for (const bot of ["GPTBot", "CCBot", "Google-Extended", "ClaudeBot", "anthropic-ai", "Bytespider", "PerplexityBot"]) {
    assert.match(robots, new RegExp(`User-agent:\\s*${bot}\\r?\\nDisallow:\\s*/`));
  }
  assert.match(robots, /User-agent:\s*\*\r?\nAllow:\s*\//);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test frontend/tests/lighthouse-optimizations.test.mjs`
Expected: FAIL (`ENOENT: no such file or directory, open '.../public/robots.txt'`).

- [ ] **Step 3: Create `frontend/public/robots.txt`**

Write `frontend/public/robots.txt` with the private-page/no-AI comment header, explicit `Disallow: /` blocks for all 14 AI crawlers listed above, and `User-agent: *\nAllow: /` at the bottom.

- [ ] **Step 4: Run full test suite and Vite production build**

Run: `node --test frontend/tests/lighthouse-optimizations.test.mjs; npm --prefix frontend run build`
Expected: All tests PASS and `vite build` exits 0 with `dist/robots.txt` emitted cleanly.

- [ ] **Step 5: Commit**

```bash
git -C frontend add public/robots.txt tests/lighthouse-optimizations.test.mjs
git -C frontend commit -m "chore(seo): add robots.txt blocking AI crawlers on private app"
```

---

## Self-Review Notes

- **Spec coverage:** Every item in the design spec (`HomePage` cleanup, optimistic `authStore` hydration, non-blocking Google Fonts + `sw.js` `gstatic.com` bypass, `150x150` thumbnails + lazy decoding, A11y contrast + `aria-label`s, `robots.txt` private/no-AI policy) maps 1:1 to Tasks 1–6.
- **Consistency check:** `getSmallThumbnail`, `thumbnailSmall`, `initialToken`, and `SongCard`/`Player` signatures match across all tasks and tests.
- **No placeholders:** Every step names exact file paths, exact behaviors, exact commands, and expected outputs.
