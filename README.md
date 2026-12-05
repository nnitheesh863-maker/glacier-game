# Crevasse Bridge: The Last Flash

> **One flash. One frozen moment. One chance to cross.**

Welcome to **Crevasse Bridge: The Last Flash** — a cinematic 2D alpine puzzle-strategy game built around mechanical timing, searchlight visibility, and glacial survival.

Instead of handing you a simple "press E to spawn bridge" platformer, every crossing asks you to read the machine in front of you: watch the spinning brass-and-steel gears, wait for the rotating spotlight cone to cut through the alpine dark, trigger your stroboscope shutter at the exact safe boarding gap, and cross the locked bridge before the freeze expires or a shearing snow cornice gives way beneath your boots.

---

## Why It Plays Differently

Most 2D obstacle games test reflexes alone. Here, three connected systems create a deliberate rhythm:

1. **Mechanical Stroboscope Synchronization**  
   Every crevasse is governed by rotating gears and a shutter pedestal. Pressing `F` fires a stroboscope flash — if the gear's amber pointer is inside the glowing cyan arc, the mechanism locks in place (`Good` or `Perfect` timing) and extends its segmented bridge across the chasm. Miss the window, and the shutter jams briefly without extending a single plank.

2. **Rotating Spotlight Visibility**  
   Starting in *The Shattered Light*, darkness hides key gear assemblies. An offscreen lighting mask darkens the glacier outside sweeping spotlight cones while keeping subtle headlamp silhouettes readable. Flashing a gear while it sits in darkness fails — you have to position yourself and wait for the beam.

3. **Shearing Snow Cornices & Alpine Weather**  
   From *Cornice Collapse* onward, snow ledges crack, tremble, and shed warning dust before shearing into the abyss. Hanging icicles rattle before dropping, avalanche chutes pulse amber before releasing, and high-altitude winds push against mid-air jumps.

---

## The Five Expeditions

| Stage | Title | Difficulty | Signature Twist |
| :--- | :--- | :--- | :--- |
| **01** | **Frozen Awakening** | Easy | Guided introduction to movement, gear notches, shutter timing, and bridge locks. |
| **02** | **The Shattered Light** | Easy | Dual rotating searchlights — synchronize gears only while illuminated. |
| **03** | **Cornice Collapse** | Medium | Crumbling snow ledges, timed avalanche cascades, falling icicles, and alpine wind. |
| **04** | **The Gear Labyrinth** | Medium | Counter-rotating twin gears that must align together, plus sequential bridge dependencies. |
| **05** | **The Last Flash** | Hard | Full storm conditions combining rapid gears, sweeping cones, wind gusts, and multi-stage crossings. |

---

## Controls

- **Move:** `A` / `D` or `Left` / `Right` Arrow keys
- **Sprint:** Hold `Shift` while moving
- **Jump:** `Space`, `W`, or `Up` Arrow (with coyote time & jump buffering for crisp platforming)
- **Fire Stroboscope Flash:** `F` (when standing near a pedestal)
- **Instant Restart:** `R`
- **Pause / Mute:** `Esc` or `P` to pause · `M` to mute audio
- **Touch Devices:** On-screen directional and action pads appear automatically on mobile screens

---

## Architecture: Frontend + Backend Working Together

We kept the **2D game engine** completely independent of the **backend services** so the game runs smoothly at 60 FPS even if you open it offline, while lighting up with live profiles, score validation, and real-time leaderboards whenever the backend is connected.

### Frontend (`frontend/`)
Built with **Three.js 3D WebGL**, **Vanilla JavaScript ES Modules**, **CSS3**, and the **Web Audio API** (with automatic Canvas 2D fallback if WebGL is unavailable):
- `js/three/` — `Renderer3D` (ACES Filmic tone mapping, soft shadows, exponential glacial fog, 1,400-particle 3D snowfield), `CharacterRig3D` (sculpted 3D protagonist with expressive face, swept ponytail, fur-lined parka, stroboscope crystal staff, and 4-segment billowing cloak), `WorldBuilder3D` (towering snow-dusted granite cliffs, diagonal volumetric god-rays, twin-cable suspension bridges, 3D toothed gears, and carved mountain sanctuary portals), and `TextureFactory` (procedural PBR rock, ice, snow, and brushed metal maps).
- `js/vendor/` — Self-hosted MIT-licensed Three.js ES module bundle (`three.module.js` + `three.core.js`) with zero external CDN dependencies.
- `js/core/` — Fixed-timestep `GameLoop` (`60 Hz` physics + interpolated rendering), `Camera` (smooth lookahead, intro pan, trauma shake, victory zoom), `AudioManager` (synthesized alpine wind, gear ticks, flash chords, ice cracks), `SceneManager`, `EventBus`, and `AssetLoader`.
- `js/engine/` — `Physics`, `CollisionManager`, `LightingSystem` (offscreen `destination-out` spotlight masking), `ParticleSystem` (pooled snow/ice/shockwave particles), `AnimationController` (11 mountaineer states), and `Renderer` (3-layer parallax aurora & glacier rendering).
- `js/entities/` — `Player`, `Gear`, `Stroboscope`, `Bridge`, `Spotlight`, `SnowCornice`, `FallingIce`, `Checkpoint`, and `ExitGate`.
- `js/systems/` — `PuzzleManager`, `HazardManager`, `LevelManager`, `ScoreManager`, `DifficultyManager`, and `SaveManager` (seamless `localStorage` + REST + Socket.IO sync).
- `js/ui/` — Event-driven `HUD`, `MainMenu`, `LevelSelect`, `Tutorial`, `SettingsMenu`, `PauseMenu`, `VictoryScreen`, `GameOverScreen`, and `LeaderboardModal` (live callsign editor + per-level & overall rankings).

### Backend (`backend/`)
Built with **Node.js**, **Express**, **MongoDB Atlas (native driver)**, **Socket.IO**, **Zod**, and **JWT**:
- `src/config/` — Validated environment config and singleton `MongoClient` connection pooling with automatic **in-memory fallback** if `MONGODB_URI` is left blank during local testing.
- `src/models/` — Native MongoDB repositories for `Player`, `Score`, `LevelProgress`, and `GameSession` (with compound ESR leaderboard indexes and TTL session expiration).
- `src/services/` — Server-side anti-cheat sanity checks (`ScoreService` rejects physically impossible completion times or scores above theoretical level ceilings) and leaderboard aggregation.
- `src/sockets/` — Real-time Socket.IO presence (`activeClimbers`) and live `leaderboard:updated` broadcasts, with optional `@socket.io/redis-adapter` support when `REDIS_URL` is configured.
- `api/index.js` & `vercel.json` — Deployment-ready Vercel serverless API + static frontend routing.

---

## Getting Started Locally

### Prerequisites
- **Node.js** `>= 20.0.0` (tested on Node 24)
- **npm** `>= 10`
- *(Optional)* A **MongoDB Atlas** connection string (if omitted, the server automatically runs with an in-memory database while keeping the full REST API & Socket.IO live)

### 1. Install dependencies
```bash
npm install --prefix backend
```

### 2. Configure environment variables (optional for local dev)
Copy the template if you want to connect MongoDB Atlas or Redis:
```bash
cp .env.example .env
```

### 3. Launch the full-stack server
```bash
npm start
```
Then open **[http://localhost:3050](http://localhost:3050)** in your browser (if port `3050` is occupied, the server automatically steps to the next free port and prints the URL).

In the top bar of the game UI, you will immediately see:
- **Relay Status Pill:** Shows whether you are connected to `MongoDB Atlas`, `Server Memory`, or `Offline Mode`.
- **Climber Identity:** Click your callsign to register/update your name via `/api/players/register`.
- **Live Leaderboard:** View overall and per-level rankings powered by `/api/leaderboard` and Socket.IO.

---

## Running Automated Tests

We ship both backend API integration tests and frontend engine unit tests using Node's native test runner:

```bash
# Backend API, validation, anti-cheat & leaderboard tests
npm test

# Frontend gear timing, spotlight cone, bridge dependency & level validation tests
npm run test:engine
```

---

## Deploying to Vercel + MongoDB Atlas

1. Create a **MongoDB Atlas** cluster and grab your `MONGODB_URI`.
2. Push this repository to GitHub and import it into **Vercel**.
3. Configure these Environment Variables in Vercel Project Settings:
   - `MONGODB_URI` — your MongoDB Atlas connection string
   - `MONGODB_DB_NAME` — `crevasse_bridge`
   - `JWT_SECRET` — a strong 32+ character random secret
   - `ALLOWED_ORIGINS` — your production Vercel URL (e.g., `https://crevasse-bridge.vercel.app`)
   - `REDIS_URL` *(optional)* — Upstash or Redis Cloud URL so Socket.IO broadcasts propagate across serverless instances
4. Deploy — `vercel.json` routes `/api/*` and `/socket.io/*` to `backend/api/index.js` and serves `frontend/` as static assets.

> **Note on Serverless WebSockets:** On Vercel, individual serverless invocations are stateless; if you expect high concurrency with real-time cross-instance Socket.IO broadcasts, configure `REDIS_URL` so `@socket.io/redis-adapter` links instances together. The game's REST APIs and `localStorage` fallback remain 100% reliable regardless of WebSocket state.

---

## Art & Audio Notes

All character sprites, parallax aurora skies, translucent glacier surfaces, mechanical gears, spotlight cones, and Web Audio soundscapes are generated cleanly in-engine with a curated 8-color alpine palette (`#071A2B`, `#164A68`, `#68E1F2`, `#29C9B5`, `#927AFF`, `#FFB45C`, `#EDF8FC`, `#F05D68`) — ensuring crisp 60 FPS performance with zero external broken asset links or licensing ambiguity.
#   g l a c i e r - g a m e  
 