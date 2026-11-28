# First Bite (`@firstbite.np`) — Art Direction & 3D Scroll Storyboard

## 1. Visual Thesis
**"Gooey in the middle, boxed in burgundy — Lalitpur's 100g New York-style eggless cookies, unwrapped one calm layer at a time."**

Bright, sunlit, appetizing pastel-and-cream patisserie editorial — inspired directly by First Bite's real cream menu card, crisp ivory window boxes, cherry-burgundy satin ribbons, and warm cooling-rack daylight photography. Zero dark-mode gloom, zero muddy grey grounds, high-contrast deep berry-espresso ink for WCAG AAA readability.

---

## 1b. Art-Direction Table

| Layer | Named Artistic Reference | Companion Skill(s) Delivering It | Concrete Execution in `firstbite-np` |
|---|---|---|---|
| **Overall World & Light** | *Sunlit Parisian Patisserie Window & Mid-Century Confectionery Plate* (bright warm morning light, tactile paper, painted enamel highlights) | `scenario-blender-lighting-rendering`, `threejs-lighting`, `high-end-visual-design` | Warm sunlit ivory ground (`#FFF9F2`), bright softbox `RoomEnvironment` + warm directional key (`#FFF4E6`), blush bounce fill (`#FDE6EC`), soft chocolate-tinted contact shadow under the 3D box (never muddy black). |
| **3D Hero Craft & Materials** | *Architectural Patisserie Specimen* (poised, tactile matte cardboard, satin silk ribbon, craggy baked brown-butter crust, glossy molten ganache) | `scenario-blender-expert`, `scenario-blender-texturing-shading`, `scenario-blender-export`, `threejs-materials` | Blender 5.2.2 LTS high-res sculpted `hero.glb` (Draco `<= 600 KB`, smooth shaded, clean UVs, zero rest-pose clipping) paired with 1024px procedural `CanvasTexture` PBR maps (`sRGB` albedo, bump/roughness variation, `MeshPhysicalMaterial` satin sheen on ribbon & clearcoat on melted chocolate discs & ganache). |
| **Scroll Storyboard & Pacing** | *Hjalti Hjalmarsson One-Fact-Per-Beat Previs + Musical Rubato Energy Curve* (calm -> anticipation -> unveil -> architectural study -> playful customizer -> editorial proof) | `scenario-blender-previs-storyboard`, `emotional-narrative`, `rhythm-pacing`, `timing-mastery`, `scroll-animations` | Shared `P` scroll progress object driving damped 3D poses (`disp.*` lerp `0.12`). Every 10% of scroll shifts camera, ribbon, lid, or spotlighted layer smoothly; calm holds allow reading. |
| **Hand-Made Typography & SVG** | *Baker's Confectionery Card & Hand-Drawn Menu Script* | `svg-hand-drawn-preview`, `svg-animations`, `gsap-core` | Path-then-fill hand-drawn First Bite bitten-cookie seal in the loader, written-on SVG script flourish accents, scalloped pastry section dividers, and MotionPath Lalitpur-to-Kathmandu delivery route. |
| **Editorial Transitions & Interaction** | *Zero-Snap Studio Choreography* | `transition-sequences`, `gsap-scrolltrigger`, `gsap-performance`, `motion-designer` | Smooth damped `canvasOp` crossfade out of 3D into photography; calm pastel ground interpolation; live 3D flavour & ribbon customizer; accessible dialog Enquiry Tray with flying dot confirmation. |

---

## 2. Colour Tokens (Bright, Appetizing & Pastel-Forward)

| Token | Hex | Role | Contrast Check |
|---|---|---|---|
| `--bg-cream` | `#FFF9F2` | Primary sunlit butter-cream ground (Hero, 3D stage, Menu) | Base light surface |
| `--bg-blush` | `#FCEEEB` | Soft strawberry-cream pastel band (Promise & Delivery) | Subtle warm shift |
| `--bg-pistachio` | `#F1F6EC` | Soft matcha-pistachio mist pastel band (Scoop-ables & Reels) | Echoes AAA Matcha & Kunafa |
| `--bg-honey` | `#FBF2E3` | Warm Biscoff-honey butter band (Horizontal Craft Gallery) | Echoes Brown Butter & Biscoff |
| `--bg-card` | `#FFFFFF` | Crisp patisserie gallery frames & customizer panel (`rgba(255,253,249,0.96)`) | Clean lift, zero `backdrop-filter` over canvas |
| `--ink` | `#2E1118` | Primary deep cocoa-espresso ink | `15.4:1` on `#FFF9F2` (WCAG AAA) |
| `--ink-muted` | `#66454C` | Secondary editorial copy & captions | `7.5:1` on `#FFF9F2` (WCAG AAA) |
| `--burgundy` | `#7E192E` | Signature First Bite cherry-burgundy (from real logo & satin ribbons) | `8.4:1` on `#FFF9F2` (WCAG AAA) |
| `--burgundy-deep` | `#5C1020` | Hover / active deep cherry accent | `11.5:1` on `#FFF9F2` |
| `--caramel` | `#B86A2B` | Warm brown-butter accent rule & badges | Tasteful secondary accent |
| `--matcha` | `#54783A` | Pistachio / Matcha botanical accent chip | High-contrast botanical badge |
| `--line` | `rgba(126, 25, 46, 0.14)` | Fine confectionery hairline borders | Crisp architectural framing |

## 3. Typography (3 Families Max, Non-Blocking Load)
- **Display Serif:** `'Fraunces'` (soft optical-size editorial serif, 500/600/700 + italic) — plump, warm, patisserie character.
- **Script Accent:** `'Caveat'` (600/700) — authentic baker's handwritten note echoing First Bite's menu script.
- **UI & Editorial Sans:** `'Plus Jakarta Sans'` (400/500/600/700) — clean, airy legibility on mobile & desktop.
- Loaded non-blocking via `<link rel="stylesheet" href="..." media="print" onload="this.media='all'">` + `<noscript>`.

---

## 4. Custom 3D Hero Object & JS Naming Contract (`assets/3d/hero.glb`)

Built headless in **Blender 5.2.2 LTS** (`blender/build_hero.py`), centered at origin, base at `y = 0` (+Y Up in glTF), front facing `+Z` (Blender `-Y`), Draco compressed `<= 600 KB`, all shape key rest values explicitly `0.0`.

| Index | Exact Mesh / Group Name | Material Contract Name | Physical Form & Craft |
|---|---|---|---|
| `01` | `Box_Ribbon` (+ `Seal_Emblem`) | `Mat_Ribbon_Burgundy`, `Mat_Gold_Foil` | Sculpted satin ribbon wrap, double-loop bow with organic creases, gently curved tails, and embossed First Bite burgundy-and-gold circular seal. |
| `02` | `Box_Lid` (+ `Box_Window`) | `Mat_Box_Ivory`, `Mat_Window_Clear`, `Mat_Trim_Burgundy` | Smooth-beveled ivory patisserie box lid with recessed window frame and clean glossy acetate pane. |
| `03` | `Cookie_Hero_Top` (+ `Cookie_Discs`) | `Mat_Cookie_Hero`, `Mat_Choc_Discs` | High-res organically sculpted 100g crinkled New York-style cookie crown dome with smooth-shaded dough ridges, crevices, and glossy melted dark chocolate discs on top. |
| `04` | `Core_Gooey` | `Mat_Gooey_Core` | Sculpted molten eggless chocolate/filling heart + luscious organic ooze ripples nested cleanly beneath the cookie crown (zero clipping in rest pose!). |
| `05` | `Cookie_Stack_Base` (+ `Cookie_Matcha`, `Cookie_RedVelvet`, `Liner_Parchment`) | `Mat_Cookie_Base`, `Mat_Cookie_Matcha`, `Mat_Cookie_RedVelvet`, `Mat_Cream_Frosting`, `Mat_Parchment` | Golden-baked cookie underside + two companion 100g cookies (AAA Matcha with white choc chunks + Red Velvet Crinkle with cream cheese swirl) resting inside pleated parchment liners. |
| `06` | `Box_Base` (+ `Card_Brand`, `Card_Care`) | `Mat_Box_Ivory`, `Mat_Card_Burgundy`, `Mat_Card_Care` | Genuinely **hollow** ivory patisserie tray (4 beveled walls + floor, open top cavity — zero solid cap slicing cookies!) with tucked burgundy *First Bite* card & cream *Cookie Care* note. |

---

## 5. Four-Beat 3D Scroll Storyboard (One Fact Per Beat)

| Beat | Section & Scroll Height | Energy Curve | Camera & 3D Object Choreography | On-Screen Editorial Copy & UI |
|---|---|---|---|---|
| **0 · Preload** | `#loader` (overlay, `<= 1.3s` warm) | *Hush / Breath* | Hand-drawn SVG circular First Bite bitten-cookie seal strokes in (`00 → 100`) while `hero.glb` loads & `compileAsync()` runs in parallel. | *"Baked fresh in Lalitpur · 100g eggless"* |
| **1 · The Arrival** | `#hero` (`100vh`) | *Calm Poise* | Closed ivory window box tied in burgundy satin ribbon rests center-stage at a warm 3/4 patisserie angle (`±2.5°` gentle idle breath + desktop cursor parallax). Warm softbox highlight catches the satin bow & cookies peeking through the window. | Top-left: `First Bite` + handwritten script `"gooey cookies · lalitpur"`. Bottom-right: `"100g New York-style eggless cookies & warm scoop-ables, delivered across Kathmandu."` + `Build Your Box` & `Explore Menu` CTAs. |
| **2 · Untie & Unveil** | `#unveil` (`220vh` sticky) | *Anticipation → Reveal* | `P.unveil` (`0→1`): Burgundy bow (`Box_Ribbon`) gently lifts & unties (`0.05–0.40`); ivory window lid (`Box_Lid`) glides up & tilts gracefully back (`0.22–0.75`); camera arcs slightly higher to reveal the 3 warm 100g cookies & burgundy card nestled inside the hollow tray. Three crisp orbiting badges (*100g Each*, *100% Eggless*, *Nut-Free*) orbit behind & in front via dual fixed z-layers (`z:2` / `z:4`). | Top-left kicker `01 · UNBOX THE WARMTH`, headline `"Thirty batches to perfect one gooey bite."` Bottom-right concise note on pre-order baking. |
| **3 · Calm Architectural Anatomy** | `#anatomy` (`280vh` sticky) | *Focused Precision* | `P.anatomy` (`0→1`): Parts rise cleanly along **ONE calm vertical studio axis** (zero chaotic scatter!) into a poised 6-layer architectural column. Right-hand rock-steady **Index `01`–`06`** spotlights one layer per scroll slice with **ONE crisp active dashed SVG pointer line + pearl halo dot** aimed directly at the active 3D mesh's projected screen anchor. Left-hand clean cream editorial card updates smoothly with layer craft note. (Mobile: single centered active pill cleanly below the 3D stack.) | `01` Satin Ribbon · `02` Window Lid · `03` 100g Crinkled Crown · `04` Molten Eggless Heart · `05` Companion Bakes · `06` Hollow Tray & Care Card. Clickable index jumps smoothly via Lenis. |
| **4 · Re-Form & Customizer** | `#customizer` (`120vh` + studio band) | *Playful Resolution* | `P.reform` (`0→1`): Layers gently settle back into an open presentation box positioned cleanly on the right studio half (`x = +0.55` desktop, centered top on mobile). Live flavour pills (6 real flavours), ribbon finish pills (3 finishes), and box format selector lerp 3D materials live! Exiting `#customizer` smoothly fades `disp.canvasOp` to `0` into the pastel editorial sections below. | Interactive **Build Your First Bite Box** studio card on the left + `"Add Custom Box to Enquiry"` CTA (flies crimson dot into top-right Enquiry Tray pill). |

---

## 6. Post-3D Editorial Sections & Motion Inventory (18+ Authored Motions)

1. **Preloader stroke-to-fill SVG emblem + numeric counter + scalloped wipe exit**
2. **Custom soft burgundy cursor dot** (fine pointers only, hidden until first `pointermove`)
3. **Magnetic primary CTAs** (desktop fine pointer)
4. **Smart floating header** (inner `.nav__inner` reveal, outer CSS hide-on-scroll-down / solid cream after 60px, top-right persistent `Order / Enquiry (N)` pill when nav hides)
5. **Hero word-split headline rise + written-on script stroke**
6. **3D idle breath + damped pointer parallax**
7. **3D Act I Untie & Unveil** (damped ribbon lift, lid hinge arc, camera push)
8. **Dual-layer orbiting stat badges** (depth-sorted `z:2` / `z:4` around the 3D canvas)
9. **3D Act II Calm Architectural Breakdown + single dynamic SVG dashed leader & pearl halo dot**
10. **3D Act III Re-Form & Live Material/Flavour Customizer** + smooth `disp.canvasOp` crossfade
11. **Scalloped pastel divider + scrubbed statement reveal** (`#promise`, opacity `0.16→1` with `scaleX` pastel highlight chips)
12. **Menu card staggered reveal + `+` Add flying dot to Enquiry Tray** (`#menu`)
13. **Dual real Reels player** (`#reels`, IntersectionObserver auto-play highest visibility, zero sound, plus 3-step Matcha Bakehouse reveal)
14. **Clip-path image reveals with gentle inner parallax**
15. **Horizontal Craft Gallery** (`#gallery`, pinned `ease: "none"` on desktop with one-time measurement & dirty check; native touch swipe row with `scroll-snap-type: x mandatory` on `html.touch` mobile & tablet)
16. **MotionPath Lalitpur → Kathmandu Delivery Route** (`#delivery`, SVG route draw + cookie box marker glide)
17. **Accessible Enquiry Tray Dialog** (`role="dialog"`, focus trap, scroll lock, Esc restore, local-date tomorrow `min`, pre-filled WhatsApp & Instagram DM copy)
18. **Editorial Footer Giant Letter Rise + working `Motion: On / Off` (`localStorage`) toggle**
