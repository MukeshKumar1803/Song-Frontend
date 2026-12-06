# Song — Private Music Streaming PWA

> A distraction-free, installable Progressive Web App for high-bitrate music streaming, persistent background playback, smart station queues, and cross-device library sync.

[![React](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Zustand](https://img.shields.io/badge/Zustand-5-443E38?style=flat-square)](https://zustand-demo.pmnd.rs/)
[![PWA](https://img.shields.io/badge/PWA-Installable-FF4D4D?style=flat-square)](https://web.dev/progressive-web-apps/)

> **Backend Repository:** Looking for the REST API, JWT auth, rate-limiting, Supabase schema, and Saavn/Spotify proxy? View it at **[MukeshKumar1803/Song-Backend](https://github.com/MukeshKumar1803/Song-Backend)**.

---

## Architecture Overview

```mermaid
flowchart LR
    User["Browser / Installed PWA\n(React 19 + Zustand 5)"] -->|HTTPS + JWT Bearer| API["Song Backend API\n(Node.js + Express)"]
    User -->|Direct 320kbps Audio| CDN["JioSaavn Audio CDN"]
    API -->|Auth & RLS Postgres| Supabase["Supabase\n(Auth + PostgreSQL)"]
    API -->|Authenticated Proxy| Saavn["JioSaavn Upstream API"]
    API -->|Playlist Metadata| Spotify["Public Spotify Playlists"]
```

---

## Engineering Highlights

- **Concurrent JWT Refresh & Cross-Tab Sync** (`src/utils/api.js`) — Uses a shared `failedQueue` promise queue and an isolated `refreshClient` Axios instance to prevent interceptor recursion when parallel requests hit `401`, and synchronizes refreshed tokens and logout events across open tabs via `BroadcastChannel`.
- **Mobile Background Playback Resilience** (`src/utils/audioSession.js`) — Enforces a single `<audio>` element to preserve lock-screen `MediaSession` ownership, paired with a silent Web Audio `AudioContext` keep-alive buffer, Screen Wake Lock (`navigator.wakeLock`), a periodic volume-nudge anti-ducking heartbeat, and `visibilitychange` auto-advance recovery.
- **Smart Auto-Queue & Session Persistence** (`src/store/playerStore.js`) — Restores active track, playback progress, queue, history, and `stationId` across reloads via `localStorage`, and automatically refills the queue using JioSaavn radio station suggestions when queued tracks run low.
- **Batched Spotify Playlist Import** (`src/pages/SettingsPage.jsx`) — Submits public Spotify playlist URLs to the backend metadata parser and resolves tracks concurrently in batches of 5 against JioSaavn search before saving into the user's synced library.
- **Security Hardening & PWA Caching** (`public/_headers`, `public/sw.js`) — Ships Cloudflare Pages security headers (strict CSP, 2-year HSTS preload, `X-Frame-Options: DENY`, `Permissions-Policy`) alongside a custom Service Worker using network-first SPA navigation fallback and cache-first static asset caching (bypassing API and media CDN origins).

---

## Features

| Area | Capabilities |
| --- | --- |
| **Playback** | Up to 320 kbps streaming, persistent session/progress, Media Session lock-screen controls, shuffle, repeat (`none` / `all` / `one`), seek, volume control |
| **Queue & Radio** | Play Next, Add to Queue, automatic station-based recommendations (`stationId` pagination) |
| **Search & Discovery** | Debounced search across songs, artists, and playlists; artist top tracks; inline playlist expansion; one-click playlist import; persistent search history |
| **Library Sync** | Optimistic Liked Songs, custom playlist CRUD, Play All, `localStorage` caching backed by backend persistence |
| **Spotify Import** | Paste any public Spotify playlist URL in Settings, match tracks automatically, and save to Library |
| **Theming** | Runtime CSS custom property switching across **Void** (dark), **Light**, and **System** themes |
| **Installable PWA** | Standalone display mode, app shortcuts (`Search`, `Library`), Android TWA asset links, and iOS splash screens |

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **UI & Build** | React 19, Vite 7 |
| **Styling** | Tailwind CSS 4 (`@tailwindcss/vite`) + CSS custom properties |
| **State Management** | Zustand 5 (`authStore`, `playerStore`, `libraryStore`, `toastStore`) |
| **Routing** | React Router 7 (`BrowserRouter`) |
| **Networking** | Axios (request/response JWT interceptors) |
| **Backend & Database** | [Song-Backend](https://github.com/MukeshKumar1803/Song-Backend) (Express + Supabase) |
| **PWA** | Custom Service Worker (`sw.js`) + Web App Manifest |

---

## Project Structure

```text
frontend/
├── index.html                  # HTML shell, PWA meta tags, fonts, iOS splash screens
├── vite.config.js              # Vite + React + Tailwind CSS configuration
├── package.json
├── public/
│   ├── manifest.json           # Web App Manifest (icons, shortcuts, standalone mode)
│   ├── sw.js                   # Service Worker (network-first navigation, cache-first assets)
│   ├── registerSW.js           # Service Worker registration helper
│   ├── _headers                # Cloudflare Pages CSP, HSTS & security headers
│   ├── _redirects              # SPA fallback routing rules
│   ├── privacy.html            # Static privacy policy fallback
│   ├── icons/                  # PWA icons (72px – 512px, maskable)
│   ├── splash/                 # iOS startup splash screens
│   └── .well-known/            # Android Digital Asset Links (TWA)
└── src/
    ├── main.jsx                # React root mount
    ├── index.css               # Global theme tokens & utility classes
    ├── App.jsx                 # Route guards, audio session unlock, copy protection
    ├── components/
    │   ├── AlertBanner.jsx     # Inline feedback banners
    │   ├── AppLayout.jsx       # Authenticated shell (navigation + routes + player)
    │   ├── EmptyState.jsx      # Reusable empty state views
    │   ├── LikeButton.jsx      # Optimistic heart toggle
    │   ├── Player.jsx          # Mini & fullscreen audio player UI
    │   ├── Sidebar.jsx         # Desktop sidebar & mobile bottom navigation
    │   ├── SongCard.jsx        # Track row with queue/playlist actions
    │   └── ToastContainer.jsx  # Global toast notifications
    ├── hooks/
    │   ├── useDocumentMeta.js  # Per-route document title & meta description
    │   └── useViewport.js      # Responsive breakpoint tracking
    ├── pages/
    │   ├── AuthPage.jsx        # Login & signup flows
    │   ├── HomePage.jsx        # Greeting, now playing & recommendations
    │   ├── SearchPage.jsx      # Tabbed search (songs, artists, playlists)
    │   ├── LibraryPage.jsx     # Playlist management & playback
    │   ├── LikedPage.jsx       # Synced liked tracks
    │   ├── SettingsPage.jsx    # Themes, Spotify import & session management
    │   ├── PrivacyPage.jsx     # In-app privacy policy page
    │   └── NotFoundPage.jsx    # 404 fallback route
    ├── store/
    │   ├── authStore.js        # JWT decode, login/signup/logout, session hydration
    │   ├── libraryStore.js     # Liked songs & playlists with optimistic sync
    │   ├── playerStore.js      # Audio playback, queue, station auto-refill, history
    │   └── toastStore.js       # Toast notification queue
    └── utils/
        ├── api.js              # Axios client, 401 refresh queue & BroadcastChannel sync
        ├── audioSession.js     # Web Audio keep-alive, Wake Lock & recovery handlers
        ├── saavn.js            # JioSaavn track normalizer
        └── theme.js            # Void / Light / System theme engine
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+
- Running instance of **[Song-Backend](https://github.com/MukeshKumar1803/Song-Backend)** (local or deployed)

### Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/MukeshKumar1803/Song-Frontend.git
cd Song-Frontend

# 2. Install dependencies
npm install

# 3. Configure environment variables
# Create a .env file in the project root:
# VITE_API_URL=http://localhost:3001

# 4. Start the development server (http://localhost:5173)
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```

Designed for static edge deployment on **Cloudflare Pages** using `public/_headers` and `public/_redirects`.

---

## Related Repositories

- **Frontend (this repo):** [github.com/MukeshKumar1803/Song-Frontend](https://github.com/MukeshKumar1803/Song-Frontend)
- **Backend API:** [github.com/MukeshKumar1803/Song-Backend](https://github.com/MukeshKumar1803/Song-Backend)

---

## Disclaimer

This project is built **strictly for educational purposes** as a full-stack exploration of React, PWA background audio behavior, and API security. It is not intended for commercial use or distribution. All third-party media metadata and streams belong to their respective copyright holders.
