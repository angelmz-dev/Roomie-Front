# Roomie-Match — Web Application (`Roomie-Front`)

## Project Overview

**Roomie-Match** is a roommate matching web application focused on Querétaro, Mexico. Users create a lifestyle profile (budget, preferred zones, coexistence habits, bio, and avatar), discover compatible candidates, record reciprocal `LIKE` / `DISLIKE` interactions, manage matches, and exchange real-time private messages.

- Companion backend repository: **Roomie-Back** (`../Roomie-Back` in a dual-repo workspace, or your GitHub `Roomie-Back` repository).

---

## Features

- **Authentication & Session Management**: Registration and login against the real REST API, JWT session persistence, automatic local JWT expiration timer, and race-safe `401` session invalidation interceptors.
- **Mandatory 4-Step Onboarding**: Guided Lifestyle Profile creation (bio & optional avatar, monthly MXN budget & canonical Querétaro zone chips, pet/smoking preferences, review & confirmation) with `409 Conflict` recovery and resilient post-creation avatar upload.
- **Profile Management**: View and edit allowed lifestyle preferences and upload/replace profile photographs via Cloudinary.
- **Discovery Feed & Interaction Engine**: Candidate cards with real `fullName`, avatar/initials fallback, MXN budget range, zones, bio, and 4 coexistence indicators; `LIKE` / `DISLIKE` actions with anti-drift batch pagination, duplicate-submit guards, `409` recovery, and a real reciprocal `MatchModal`.
- **Matches Dashboard**: Responsive grid of reciprocal matches showing avatar/initials fallback (including `onError` recovery), budget range, zones, bio, match date, non-destructive manual refresh, and direct **Abrir chat** navigation.
- **Real-Time Private Chat**: Responsive split-pane (desktop) / master-detail (mobile) messaging powered by Socket.IO, explicit send confirmation (`confirmed` / `rejected` / `uncertain`), plain-text message rendering, composite cursor pagination (`before`, `beforeId`) with scroll preservation, and bounded multi-batch catch-up after reconnections.

---

## Technology Stack

- **Framework & Build**: React 19, TypeScript (strict mode), Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`), Sora typography
- **Routing & Networking**: React Router 7 (`react-router-dom`), Axios, Socket.IO Client 4
- **Quality Tooling**: ESLint 10, `typescript-eslint`, `eslint-plugin-react-hooks`

---

## System Architecture

```mermaid
flowchart TD
  App["App.tsx (AuthProvider -> ProfileProvider -> AppRouter)"]
  Public["PublicRoute (/auth)"]
  Protected["ProtectedRoute (/app)"]
  OnboardGuard["OnboardingRoute (/app/onboarding)"]
  ProfileGuard["ProfileRequiredRoute"]
  Discovery["DiscoveryPage (/app/discovery)"]
  Matches["MatchesPage (/app/matches)"]
  Chat["ChatPage (/app/chat, /app/chat/:matchId)"]
  Profile["ProfilePage (/app/profile)"]
  Axios["src/lib/axios.ts (JWT + 401 Interceptors)"]
  Socket["src/lib/socket.ts (Scoped Socket.IO Client)"]

  App --> Public
  App --> Protected
  Protected --> OnboardGuard
  Protected --> ProfileGuard
  ProfileGuard --> Discovery
  ProfileGuard --> Matches
  ProfileGuard --> Chat
  ProfileGuard --> Profile
  Discovery --> Axios
  Matches --> Axios
  Profile --> Axios
  Chat --> Axios
  Chat --> Socket
```

---

## Project Structure

```text
Roomie-Front/
├── public/
│   └── favicon.svg                 # Roomie-Match SVG brand icon
├── src/
│   ├── features/
│   │   ├── auth/                   # AuthContext, AuthProvider, useAuth, AuthPage, auth.service
│   │   ├── profile/                # ProfileProvider, OnboardingPage, ProfilePage, reusable form fields
│   │   ├── discovery/              # useDiscovery, DiscoveryPage, CandidateCard, MatchModal
│   │   ├── matches/                # useMatches, MatchesPage, MatchCard, MatchesEmptyState
│   │   └── chat/                   # useChat, useChatHistory, ChatPage, ConversationList, MessageList/Composer
│   ├── layouts/
│   │   └── AppLayout.tsx           # Responsive navigation shell
│   ├── lib/
│   │   ├── api-error.ts            # ApiClientError & runtime-safe normalizeApiError
│   │   ├── auth-storage.ts         # Single-key localStorage persistence & JWT exp decoding
│   │   ├── axios.ts                # Centralized Axios instance & race-safe 401 handler
│   │   └── socket.ts               # Scoped Socket.IO client factory
│   ├── routes/                     # AppRouter, ProtectedRoute, PublicRoute, ProfileRequiredRoute, OnboardingRoute
│   ├── types/                      # Generic API response contracts
│   ├── App.tsx
│   ├── index.css                   # Tailwind v4 + Sora font theme
│   └── main.tsx
├── index.html
├── vercel.json                     # SPA rewrites for React Router on Vercel
└── .env.example                    # Frontend environment variable template
```

---

## Prerequisites

- **Node.js**: `>=22.12.0 <23.0.0` (Node 22 LTS)
- Running instance of **Roomie-Back** (default `http://localhost:3000`)

---

## Environment Variables

Copy `.env.example` to `.env.local` for local development. **Never place secrets in `VITE_*` variables** (they are bundled into client-side JavaScript).

| Variable | Required | Local Example | Description |
| :--- | :---: | :--- | :--- |
| `VITE_API_URL` | **Yes** | `http://localhost:3000/api` | Base URL for REST API endpoints (must include `/api`) |
| `VITE_SOCKET_URL` | Recommended | `http://localhost:3000` | Base HTTP/HTTPS origin for Socket.IO (without `/api`; falls back to origin of `VITE_API_URL`) |

---

## Local Development & Production Build

```bash
npm install
npm run dev        # Starts Vite dev server on http://localhost:5173
npm run typecheck  # Runs strict TypeScript project references check (tsc -b)
npm run lint       # Runs ESLint across all TS/TSX files
npm run build      # Typechecks and builds production bundle into dist/
npm run preview    # Previews the production build locally
```

---

## API & Socket.IO Integration Summary

- **REST (`VITE_API_URL`)**: Consumes `/users/register`, `/users/login`, `/profiles`, `/profiles/me`, `/profiles/me/avatar`, `/discovery/feed`, `/interactions`, `/interactions/matches/me`, and `/chat/:matchId/messages`.
- **Socket.IO (`VITE_SOCKET_URL`)**: Connects only within the Chat module using `handshake.auth.token`, emits `join_match_room`, `leave_match_room`, and `send_message` with acknowledgements, and listens to `joined_room`, `receive_message`, and `chat_error`.

---

## Security Considerations

- **JWT Storage in `localStorage` (Known MVP Trade-off)**: Session data (`roomie_match_auth_session`) is stored in `localStorage` without passwords. Because `localStorage` is readable by JavaScript if an XSS flaw ever occurred, all user-generated content (including chat messages, bios, and names) is rendered strictly as React text nodes (no `dangerouslySetInnerHTML`, `innerHTML`, or `eval`). Note that avoiding `dangerouslySetInnerHTML` reduces XSS risk but does not eliminate all possible XSS vectors.
- **Content Security Policy (CSP) Guidance**: When deploying on Vercel, configure a tested CSP header allowing `'self'`, Google Fonts (`https://fonts.googleapis.com`, `https://fonts.gstatic.com`), Cloudinary images (`https://res.cloudinary.com`), and your production API/WebSocket origins (`https://<your-api>` and `wss://<your-api>`).
- **Session Isolation**: All feature hooks (`ProfileProvider`, `useDiscovery`, `useMatches`, `useChat`) clear state on logout/account switch and discard late responses from previous sessions using generation counters (even on same-user re-login).

---

## Deployment Guide (Vercel)

> This guide documents production preparation for Vercel. No public demo is deployed by default.

1. Import the `Roomie-Front` repository into Vercel (framework preset: **Vite**).
2. Configure environment variables in Vercel Project Settings:
   - `VITE_API_URL=https://<your-backend-domain>/api`
   - `VITE_SOCKET_URL=https://<your-backend-domain>`
3. Keep default build settings:
   - **Build command**: `npm run build`
   - **Output directory**: `dist`
4. `vercel.json` is included so direct navigation and browser reloads on `/app/discovery`, `/app/matches`, `/app/chat/:matchId`, and `/app/profile` rewrite cleanly to `/index.html` while preserving static assets.
5. Ensure the deployed Vercel URL is added to `FRONTEND_URL` in `Roomie-Back`.

---

## Known Limitations (`v1.0.0`)

- JWT stored in `localStorage` (no `HttpOnly` cookies or refresh token rotation in v1.0.0).
- No password reset flow or third-party OAuth providers in v1.0.0.
- No typing indicators, read receipts, online presence, file/voice attachments, or message editing/deletion.
- Without a backend persistent idempotency key (`clientMessageId`), manually resending a message after an uncertain timeout could create a duplicate if the first send persisted; the UI mitigates this by synchronizing history first before inviting manual retry.

## Future Improvements

- Migrate session persistence to `HttpOnly` Secure cookies with refresh token rotation.
- Add automated unit/component tests (Vitest + Testing Library) and Playwright E2E CI checks.
- Add password recovery, read receipts, and unread message indicators once supported by `Roomie-Back`.
