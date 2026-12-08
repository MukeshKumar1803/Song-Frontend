# Lighthouse Performance, Accessibility & SEO Optimization Design

**Date:** 2026-12-08
**Target Repo:** `frontend` (`Song-Frontend`)

## Intent & Why

Improve real mobile performance, accessibility, and SEO scores on `https://song-frontend.pages.dev` (measured via Lighthouse at `56 Performance / 87 Accessibility / 96 Best Practices / 92 SEO`) while removing an unwanted home-page API call, so both user experience and resume metrics reflect genuine, measurable engineering improvements.

## Goals & Non-Goals

- **Goals:**
  - Eliminate the `0.361` CLS shift and redundant `/api/saavn/songs/:id/suggestions` fetch on `HomePage`.
  - Unblock initial render (`FCP`/`LCP`) by hydrating optimistically from cached JWT state and loading Google Fonts non-blockingly.
  - Prevent `fonts.gstatic.com` Service Worker fetch errors (`ERR_FAILED`).
  - Serve `150x150` thumbnails + lazy decoding on `44px` list rows (including existing cached `500x500` `saavncdn.com` URLs) while preserving `500x500` artwork for the Hero and Player.
  - Fix all Accessibility button-name and color-contrast failures (`87 -> ~100`).
  - Add a valid `public/robots.txt` blocking AI crawlers while keeping SEO crawlability clean (`92 -> 100`).
- **Non-Goals:**
  - Changing backend API endpoints, Supabase schema, or `playerStore.js` auto-queue radio suggestions.
  - Modifying `_headers` CSP rules (out of scope for this optimization pass).

## Approaches Considered

1. **Optimistic JWT hydration + `HomePage` cleanup + non-blocking assets (Recommended):**
   - Renders the shell immediately from `localStorage` JWT while `fetchMe()` validates in the background; removes `Selected For You` from `HomePage`; derives `150x150` thumbnails via `saavn.js` + a safe `saavncdn.com` helper for cached rows.
   - *Why alternatives don't fit:* Showing a splash spinner during `fetchMe()` still delays LCP behind Render cold-starts (`1.26s+`); skeleton-caching `Selected For You` keeps an unwanted API call the user explicitly wants removed; self-hosting Google Fonts adds repo asset maintenance when non-blocking `<link>` + SW bypass solves the 890 ms block cleanly.

## Design Summary

- **HomePage (`src/pages/HomePage.jsx`):** Remove `recommended`, `loadingRec`, `recError`, `AlertBanner`, `saavnToSong` import, and the `suggestions` `useEffect`.
- **Auth Hydration (`src/store/authStore.js`):** Initialize `loading: false` (and clear malformed tokens if `decodeToken` returns `null`) so `App.jsx` paints immediately while `fetchMe()` still runs on mount to validate/refresh the session.
- **Fonts & Service Worker (`index.html`, `public/sw.js`):** Load Google Fonts stylesheet with `media="print" onload="this.media='all'"` (+ `<noscript>` fallback) and bypass `gstatic.com` in `sw.js`.
- **Thumbnails (`src/utils/saavn.js`, `src/components/SongCard.jsx`, `src/components/Player.jsx`):** Add `thumbnailSmall` (`150x150`) to `saavnToSong` and export `getSmallThumbnail(song)` (rewriting `-500x500.` -> `-150x150.` for `saavncdn.com` URLs when `thumbnailSmall` is absent); use `getSmallThumbnail(song)` with `loading="lazy" decoding="async"` in `SongCard` and `DraggableQueue`.
- **Accessibility (`src/index.css`, `src/utils/theme.js`, `src/components/Sidebar.jsx`, `src/components/Player.jsx`, `src/components/SongCard.jsx`, `src/components/LikeButton.jsx`):** Raise `--text-muted` to `rgba(255, 255, 255, 0.62)` (Void) / `rgba(0, 0, 0, 0.6)` (Light), remove `opacity: 0.6` on mobile nav labels in `Sidebar.jsx`, and add descriptive `aria-label`s to all icon-only buttons.
- **SEO (`public/robots.txt`):** Add `robots.txt` with a private-app notice and `Disallow: /` for major AI/LLM crawlers (`GPTBot`, `ChatGPT-User`, `OAI-SearchBot`, `CCBot`, `Google-Extended`, `anthropic-ai`, `ClaudeBot`, `Claude-Web`, `PerplexityBot`, `Bytespider`, `Applebot-Extended`, `Amazonbot`, `Meta-ExternalAgent`, `FacebookBot`), while keeping `User-agent: *` `Allow: /` so Lighthouse's `is-crawlable` SEO audit passes.
