# First Bite (`@firstbite.np`) — Execution Plan

## Architecture & File Map
```
firstbite-np/
├── index.html                  # Semantic story chapters, relative paths only, non-blocking fonts
├── css/style.css               # Bright pastel-cream design tokens, calm architectural HUD, mobile & html.touch parity
├── js/main.js                  # Lenis + GSAP ScrollTrigger + shared P object + Customizer + Enquiry Tray + Motion toggle
├── js/scene.js                 # Three.js r160 PBR studio, GLTFLoader + DRACOLoader, damped 3D choreography, live customizer, leader projection
├── vendor/                     # Self-hosted three r160, draco decoder, gsap 3.13 + ScrollTrigger + MotionPathPlugin, lenis 1.1.20
├── assets/
│   ├── 3d/
│   │   ├── hero.glb            # Blender 5.2.2 sculpted cookie box + 100g gooey cookie stack (Draco <= 600 KB)
│   │   └── hero-poster.webp    # Blender EEVEE transparent studio render (1400px) for Motion Off / loading fallback
│   ├── img/                    # 30 curated real @firstbite.np photos (fb-01..fb-30.webp + -s.webp) + fb-logo.webp
│   └── video/                  # 2 compressed real reels (reel-break.mp4 + reel-scoop.mp4, 1.23 MB total)
├── blender/
│   ├── build_hero.py           # Headless Blender 5.2.2 script: sculpt, UV unwrap, rest-pose check, Draco export, EEVEE stills
│   └── previews/               # Front, ¾ open, close-up cookie, and architectural exploded EEVEE renders for visual inspection
├── research/research.md        # Real brand facts, menu, visually audited media inventory, honesty list
├── DIRECTION.md                # Visual thesis, §1b Art-Direction Table, colour/type tokens, 4-beat storyboard
├── PLAN.md                     # This execution plan
├── server.js                   # Zero-dependency local static HTTP server on 127.0.0.1:8093
├── .nojekyll                   # GitHub Pages static serving
└── .gitignore                  # Excludes .agents/, node_modules/, verify/, raw_media/, blender/previews/, logs
```

## Build & Quality Gates

1. **Blender 5.2.2 LTS Sculpt & Visual Gate:**
   - Run headless `blender -b --factory-startup --python-exit-code 1 -P blender/build_hero.py`.
   - Enforce smooth shading (`mesh.shade_smooth()`), Subdivision/Bevel craft on every mesh, clean UVs (`smart_project` / explicit unwrap), hollow `Box_Base` cavity (`openEnded` / real walls so cookies sit cleanly inside), and `shape_key.value = 0.0` before export.
   - Verify `assets/3d/hero.glb` size `<= 600 KB` (Draco level 6) and inspect front, close-up, and exploded EEVEE preview renders via `read_file` BEFORE wiring into `js/scene.js`.

2. **Web Build Guardrails (Pre-Empting All Playbook §9 & v1.3 Lessons):**
   - Strictly **relative paths** everywhere (`assets/...`, `vendor/...`, `css/...`, `js/...`) — zero leading `/`.
   - Hide `#scene-poster` immediately when WebGL canvas adds `.is-ready` (no double hero on slow devices).
   - Shared `P` progress object with damped `disp.*` state + smooth `disp.canvasOp` crossfade.
   - Zero `backdrop-filter` over the WebGL canvas; zero per-frame `getBoundingClientRect` inside tickers; cache `VW/VH`; pause off-screen loops.
   - Unified `html.touch` flag for both CSS and JS so tablet (`1024x768`) and mobile (`390x844`) switch pinned horizontal tracks cleanly to native `scroll-snap` swipe rows with zero dead zones and `0px` horizontal overflow (`overflow-x: clip`).
   - Top-right persistent floating `Order / Enquiry` pill when nav hides so bottom-right corner copy never collides.
   - Local-date tomorrow `min` on Enquiry Tray date input; full focus trap, scroll lock, and `Esc` focus restoration.

3. **Playwright Verification (`verify/run_verify.py`):**
   - GPU-enabled Chromium (`--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`, `reducedMotion='no-preference'`).
   - Desktop `1440×900`: warm loader `<= 3000 ms`, scroll `~60 fps` (`<= 3` frames `> 34 ms`), 0 console/network/image errors, 0 Tab focus issues, `0 px` horizontal overflow, screenshots across every chapter & beat + customizer interaction + Enquiry Tray open.
   - Mobile 4× CPU throttled `390×844`: loader `<= 5000 ms`, scroll `>= 30 fps`, 0 errors, `0 px` overflow.
   - Tablet touch `1024×768`: native swipe row reachable, `0 px` overflow.

4. **Independent Strict Critic Loop (Max 2 Rounds Unless User Approves More):**
   - Spawn read-only `strict-awwwards-critic` subagent to audit code, `verify/report.json`, and all contact sheets / screenshots, scoring `/10` across all 8 sub-scores.
   - Pass mark: `>= 8.0/10` (aiming for `>= 8.5/10` on Round 1!).
   - If `< 8.0` on Round 1: fix every Blocking/High/Medium issue, re-verify, and run Round 2. Per user request, **stop after Round 2** and ask permission before any further rounds if still needed.

5. **Live Localhost Preview & GitHub Pages Deploy:**
   - Open `http://127.0.0.1:8093/` in the browser pane for user preview.
   - Initialize clean Git repo, push to public GitHub repo `firstbite-np` via `gh`, enable GitHub Pages on `main` (`/`), wait for build `built`, verify HTTP `200` on live page + `assets/3d/hero.glb`, and deliver live URL + repo link + summary.
