/**
 * First Bite (@firstbite.np) — Three.js r160 PBR Patisserie Studio & Damped 3D Choreography (v2)
 * - Fast lightweight MeshStandardMaterial on matte surfaces + all mobile/touch surfaces (<3s cold boot!)
 * - Sticky-invariant right-hand Index anchors + Box3-computed 3D rim targets (zero off-screen leader lines!)
 * - True per-flavour baked CanvasTextures (never muddy multiply over brown!)
 * - Refined collision-free Hero, Unveil, Anatomy, and Customizer staging across desktop, tablet & mobile.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

// =========================================================================
// Procedural PBR CanvasTextures (scaled for fast 4x CPU mobile init!)
// =========================================================================
function makeCookieTexture(baseHex, speckDarkHex, speckLightHex, seed = 1, lowRes = false) {
  const size = lowRes ? 256 : 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.08, size * 0.5, size * 0.5, size * 0.52);
  g.addColorStop(0, baseHex);
  g.addColorStop(0.74, baseHex);
  g.addColorStop(1, speckDarkHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  let s = seed * 9973;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const dotCount = lowRes ? 220 : 480;
  const scale = size / 512;
  for (let i = 0; i < dotCount; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = (1.2 + rnd() * 4.8) * scale;
    ctx.fillStyle = i % 3 === 0 ? speckLightHex : speckDarkHex;
    ctx.globalAlpha = 0.09 + rnd() * 0.16;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = speckDarkHex;
  const crackCount = lowRes ? 18 : 36;
  for (let i = 0; i < crackCount; i++) {
    ctx.globalAlpha = 0.14 + rnd() * 0.14;
    ctx.lineWidth = (1.2 + rnd() * 2.0) * scale;
    ctx.beginPath();
    let x = size * (0.18 + rnd() * 0.64);
    let y = size * (0.18 + rnd() * 0.64);
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (rnd() - 0.5) * 36 * scale;
      y += (rnd() - 0.5) * 36 * scale;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeBumpTexture(seed = 7, lowRes = false) {
  const size = lowRes ? 128 : 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  let s = seed * 48271;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const n = lowRes ? 260 : 580;
  for (let i = 0; i < n; i++) {
    const v = Math.floor(72 + rnd() * 136);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.arc(rnd() * size, rnd() * size, 1 + rnd() * 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makePaperTexture(lowRes = false) {
  const size = lowRes ? 128 : 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  // Subtle warm patisserie card tone with gentle edge shading so hollow box reads crisply against #FFF9F2
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#F6EDE0');
  g.addColorStop(0.5, '#FBF4EA');
  g.addColorStop(1, '#EFE2D1');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  let s = 31337;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const n = lowRes ? 280 : 650;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#E6D6C1' : '#FFFFFF';
    ctx.globalAlpha = 0.24;
    ctx.fillRect(rnd() * size, rnd() * size, 2 + rnd() * 5, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeBrandCardTexture(bgHex = '#7E192E') {
  const c = document.createElement('canvas');
  c.width = 384; c.height = 240;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 384, 240);
  ctx.strokeStyle = 'rgba(255, 244, 230, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 356, 212);
  ctx.fillStyle = '#FFF9F2';
  ctx.textAlign = 'center';
  ctx.font = 'italic 600 50px Georgia, serif';
  ctx.fillText('First Bite', 192, 114);
  ctx.font = '600 17px sans-serif';
  ctx.fillStyle = '#F7DFC4';
  ctx.fillText('EST 2026 · LALITPUR', 192, 156);
  ctx.font = '500 14px sans-serif';
  ctx.fillText('100g EGGLESS GOOEY COOKIES', 192, 188);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCareCardTexture() {
  const c = document.createElement('canvas');
  c.width = 384; c.height = 240;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFF7EC';
  ctx.fillRect(0, 0, 384, 240);
  ctx.strokeStyle = 'rgba(126, 25, 46, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 360, 216);
  ctx.fillStyle = '#7E192E';
  ctx.textAlign = 'center';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('COOKIE CARE', 192, 64);
  ctx.fillStyle = '#4B2830';
  ctx.font = '500 17px sans-serif';
  ctx.fillText('Warm 15 seconds for', 192, 118);
  ctx.fillText('a freshly baked gooey heart', 192, 148);
  ctx.fillStyle = '#7E192E';
  ctx.font = '600 15px sans-serif';
  ctx.fillText('@firstbite.np', 192, 192);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSealTexture() {
  const c = document.createElement('canvas');
  c.width = 192; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#D9AE59';
  ctx.fillRect(0, 0, 192, 192);
  ctx.fillStyle = '#7E192E';
  ctx.beginPath(); ctx.arc(96, 96, 78, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#F7DCA0';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(96, 96, 68, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#FFF9F2';
  ctx.textAlign = 'center';
  ctx.font = 'italic 700 34px Georgia, serif';
  ctx.fillText('FB', 96, 108);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeContactShadowTexture() {
  const size = 192;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  g.addColorStop(0, 'rgba(68, 22, 30, 0.30)');
  g.addColorStop(0.55, 'rgba(68, 22, 30, 0.12)');
  g.addColorStop(1, 'rgba(68, 22, 30, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =========================================================================
// True Baked Albedo Presets for All 6 Live Customizer Flavours (Zero Muddy Tints!)
// =========================================================================
const FLAVOUR_PRESETS = {
  'brown-butter': {
    heroCols: ['#C98A4C', '#6A3817', '#E6B982'],
    baseCols: ['#B47539', '#5A2E12', '#D7A36C'],
    core: 0x2A1109, discs: 0x241009,
  },
  'red-velvet': {
    heroCols: ['#7C1829', '#450A14', '#A83244'],
    baseCols: ['#6B1322', '#3B0811', '#942839'],
    core: 0xFBF3E8, discs: 0xFFF8F0,
  },
  'matcha': {
    heroCols: ['#628434', '#374D1B', '#8CB054'],
    baseCols: ['#527029', '#2E4016', '#7B9D47'],
    core: 0xF7ECCE, discs: 0xFCF4DF,
  },
  'double-choc': {
    heroCols: ['#3E2118', '#1F0E09', '#5D3629'],
    baseCols: ['#321A12', '#1A0B07', '#4D2B20'],
    core: 0x1F0C07, discs: 0x190905,
  },
  'biscoff': {
    heroCols: ['#CA8740', '#7B4616', '#E5AE6E'],
    baseCols: ['#B67431', '#6A3B12', '#D49A58'],
    core: 0xBD6E29, discs: 0xD9964D,
  },
  'pistachio': {
    heroCols: ['#3C2119', '#1D0E09', '#593326'],
    baseCols: ['#301A13', '#170A06', '#4A291E'],
    core: 0x8AA642, discs: 0x9FBC51,
  },
};

const RIBBON_PRESETS = {
  burgundy: { ribbon: 0x7E192E, trim: 0x7E192E, cardHex: '#7E192E' },
  berry:    { ribbon: 0xC45D78, trim: 0xB24B67, cardHex: '#B24B67' },
  honey:    { ribbon: 0xC28B34, trim: 0xA87526, cardHex: '#A87526' },
};

const ANATOMY_LAYERS = [
  {
    num: '01',
    title: 'Burgundy Satin Bow',
    sub: 'Signature hand-tied left-margin finish',
    desc: 'Hand-tied along the left edge of the box so the panoramic acetate window frames every warm 100g dome without blocking your first look.',
    tag: 'Signature Finish',
  },
  {
    num: '02',
    title: 'Patisserie Window Lid',
    sub: 'Ivory frame with embossed First Bite seal',
    desc: 'Crisp matte ivory patisserie board framed in cherry-burgundy trim and finished with our circular embossed First Bite corner seal.',
    tag: 'Protective Frame',
  },
  {
    num: '03',
    title: '100g Crinkled Crown',
    sub: 'Thick New York-style brown-butter dome',
    desc: 'Hand-scooped to a full 100 grams for caramelized golden edges, artisanal baked fissures, and glossy melted dark chocolate discs on top.',
    tag: '100g Eggless Bake',
  },
  {
    num: '04',
    title: 'Molten Eggless Heart',
    sub: 'Perfected over 30+ Lalitpur trial batches',
    desc: 'Lush, spoon-soft ganache and filling sealed inside the cookie so every warm break stretches and melts — 100% eggless core recipe.',
    tag: 'Zero Egg Craft',
  },
  {
    num: '05',
    title: 'Companion Trio & Liners',
    sub: 'Matcha, Red Velvet & pleated parchment',
    desc: 'Resting inside scalloped butter-parchment cups alongside our 3rd bestseller AAA Matcha White Chocolate and cream-cheese Red Velvet Crinkle.',
    tag: 'Fresh Daily Batch',
  },
  {
    num: '06',
    title: 'Hollow Tray & Care Card',
    sub: 'Includes our 15-second Cookie Care note',
    desc: 'A sturdy hollow ivory tray cradling every liner, tucked with our burgundy EST 2026 card and warm-up instructions for oven-fresh gooeyness.',
    tag: 'Kathmandu Ready',
  },
];

// =========================================================================
// Main Scene Bootstrap
// =========================================================================
export async function initScene() {
  const canvas = document.getElementById('scene-canvas');
  const poster = document.getElementById('scene-poster');
  if (!canvas || document.documentElement.classList.contains('motion-off')) {
    return null;
  }

  const isTouch = document.documentElement.classList.contains('touch');
  const dprCap = isTouch ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.5);

  let VW = window.innerWidth;
  let VH = window.innerHeight;
  let lastResizeH = VH;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !isTouch,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(dprCap);
  renderer.setSize(VW, VH, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(34, VW / VH, 0.1, 40);
  camera.position.set(1.2, 2.3, 5.5);

  // Softbox Daylight Studio Lighting (fast hemisphere+directional rig on touch; PMREM on desktop)
  if (!isTouch) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.56;
    pmrem.dispose();
  }

  const hemi = new THREE.HemisphereLight(0xFFFDF8, 0xF2D5C4, isTouch ? 1.40 : 0.92);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xFFF4E4, isTouch ? 1.95 : 1.72);
  keyLight.position.set(4.2, 6.4, 5.2);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xFFE3EC, isTouch ? 0.90 : 0.68);
  fillLight.position.set(-4.8, 3.2, 3.6);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xFFF3DE, isTouch ? 0.85 : 0.95);
  rimLight.position.set(0.8, 4.4, -5.0);
  scene.add(rimLight);

  const heroPivot = new THREE.Group();
  scene.add(heroPivot);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: makeContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.78,
  });
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.2), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, -0.02, 0);
  heroPivot.add(shadowPlane);

  // Load Draco-compressed hero.glb (strictly relative paths)
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('vendor/draco/');
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  const gltf = await gltfLoader.loadAsync('assets/3d/hero.glb');
  const model = gltf.scene;
  heroPivot.add(model);

  // Lazy cache for true per-flavour baked textures (only builds Brown Butter + companions upfront!)
  const flavourTexCache = {};
  function getFlavourTextures(key) {
    if (flavourTexCache[key]) return flavourTexCache[key];
    const cfg = FLAVOUR_PRESETS[key] || FLAVOUR_PRESETS['brown-butter'];
    const seed = key.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
    flavourTexCache[key] = {
      hero: makeCookieTexture(cfg.heroCols[0], cfg.heroCols[1], cfg.heroCols[2], seed, isTouch),
      base: makeCookieTexture(cfg.baseCols[0], cfg.baseCols[1], cfg.baseCols[2], seed + 7, isTouch),
    };
    return flavourTexCache[key];
  }

  const initBB = getFlavourTextures('brown-butter');
  // Natural deep ceremonial matcha (#5B7D31) & velvety cocoa-crimson red velvet (#761829) — never neon/plastic!
  const texMatcha = makeCookieTexture('#5B7D31', '#354A1B', '#84A84E', 27, isTouch);
  const texRV     = makeCookieTexture('#761829', '#410913', '#A63448', 33, isTouch);
  const texBump   = makeBumpTexture(42, isTouch);
  const texPaper  = makePaperTexture(isTouch);
  const texCardBrand = makeBrandCardTexture('#7E192E');
  const texCardCare  = makeCareCardTexture();
  const texSeal      = makeSealTexture();

  // Lightweight Standard materials for matte parts (and ALL parts on touch!) -> fast cold boot!
  const makeMatte = (opts) => new THREE.MeshStandardMaterial(opts);
  const makeGloss = (opts) => isTouch
    ? new THREE.MeshStandardMaterial({
        color: opts.color, roughness: opts.roughness, metalness: opts.metalness || 0,
        transparent: opts.transparent || false, opacity: opts.opacity ?? 1,
        depthWrite: opts.depthWrite ?? true, side: opts.side ?? THREE.FrontSide,
      })
    : new THREE.MeshPhysicalMaterial(opts);

  const mats = {};
  const parts = {};
  const restPos = {};

  model.traverse((obj) => {
    if (obj.name) {
      parts[obj.name] = obj;
      restPos[obj.name] = obj.position.clone();
    }
    if (!obj.isMesh) return;
    const mName = obj.material?.name || '';

    if (mName === 'Mat_Box_Ivory') {
      mats.boxIvory = mats.boxIvory || makeMatte({
        color: 0xFFFFFF, map: texPaper, roughness: 0.84, metalness: 0.0,
      });
      obj.material = mats.boxIvory;
    } else if (mName === 'Mat_Trim_Burgundy') {
      mats.trim = mats.trim || makeMatte({
        color: 0x7E192E, roughness: 0.38, metalness: 0.05,
      });
      obj.material = mats.trim;
    } else if (mName === 'Mat_Window_Clear') {
      mats.window = mats.window || makeGloss({
        color: 0xFFFFFF, roughness: 0.06, metalness: 0.0,
        transparent: true, opacity: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.06,
        depthWrite: false, side: THREE.DoubleSide,
      });
      obj.material = mats.window;
    } else if (mName === 'Mat_Ribbon_Burgundy') {
      mats.ribbon = mats.ribbon || makeGloss({
        color: 0x7E192E, roughness: 0.30, metalness: 0.04,
        sheen: 0.45, sheenColor: new THREE.Color(0xD9657E), sheenRoughness: 0.35,
        clearcoat: 0.22, clearcoatRoughness: 0.26,
      });
      obj.material = mats.ribbon;
    } else if (mName === 'Mat_Gold_Foil') {
      mats.seal = mats.seal || makeMatte({
        color: 0xF2CE7E, map: texSeal, roughness: 0.28, metalness: 0.68,
      });
      obj.material = mats.seal;
    } else if (mName === 'Mat_Cookie_Hero') {
      mats.cookieHero = mats.cookieHero || makeMatte({
        color: 0xFFFFFF, map: initBB.hero, bumpMap: texBump, bumpScale: 0.024, roughness: 0.84,
      });
      obj.material = mats.cookieHero;
    } else if (mName === 'Mat_Cookie_Base') {
      mats.cookieBase = mats.cookieBase || makeMatte({
        color: 0xFFFFFF, map: initBB.base, bumpMap: texBump, bumpScale: 0.020, roughness: 0.88,
      });
      obj.material = mats.cookieBase;
    } else if (mName === 'Mat_Choc_Discs') {
      mats.chocDiscs = mats.chocDiscs || makeGloss({
        color: 0x241009, roughness: 0.20, metalness: 0.02, clearcoat: 0.82, clearcoatRoughness: 0.14,
      });
      obj.material = mats.chocDiscs;
    } else if (mName === 'Mat_Gooey_Core') {
      mats.gooeyCore = mats.gooeyCore || makeGloss({
        color: 0x2A1109, roughness: 0.14, metalness: 0.02, clearcoat: 0.95, clearcoatRoughness: 0.08,
      });
      obj.material = mats.gooeyCore;
    } else if (mName === 'Mat_Cookie_Matcha') {
      mats.matcha = mats.matcha || makeMatte({
        color: 0xFFFFFF, map: texMatcha, bumpMap: texBump, bumpScale: 0.024, roughness: 0.84,
      });
      obj.material = mats.matcha;
    } else if (mName === 'Mat_White_Choc') {
      mats.whiteChoc = mats.whiteChoc || makeMatte({
        color: 0xF8EED8, roughness: 0.28, metalness: 0.0,
      });
      obj.material = mats.whiteChoc;
    } else if (mName === 'Mat_Cookie_RedVelvet') {
      mats.redVelvet = mats.redVelvet || makeMatte({
        color: 0xFFFFFF, map: texRV, bumpMap: texBump, bumpScale: 0.024, roughness: 0.84,
      });
      obj.material = mats.redVelvet;
    } else if (mName === 'Mat_Cream_Frosting') {
      mats.frosting = mats.frosting || makeMatte({
        color: 0xFBF4E8, roughness: 0.36, metalness: 0.0,
      });
      obj.material = mats.frosting;
    } else if (mName === 'Mat_Parchment') {
      mats.parchment = mats.parchment || makeMatte({
        color: 0xF8ECDA, roughness: 0.88, side: THREE.DoubleSide,
      });
      obj.material = mats.parchment;
    } else if (mName === 'Mat_Card_Burgundy') {
      mats.cardBrand = mats.cardBrand || makeMatte({
        color: 0xFFFFFF, map: texCardBrand, roughness: 0.56,
      });
      obj.material = mats.cardBrand;
    } else if (mName === 'Mat_Card_Care') {
      mats.cardCare = mats.cardCare || makeMatte({
        color: 0xFFFFFF, map: texCardCare, roughness: 0.72,
      });
      obj.material = mats.cardCare;
    }
  });

  // Precompile on desktop; on touch render immediately with lightweight standard shaders (avoids 4x CPU stall!)
  if (!isTouch && typeof renderer.compileAsync === 'function') {
    await renderer.compileAsync(scene, camera);
  } else {
    renderer.render(scene, camera);
  }

  // Reveal live WebGL canvas & hide static poster immediately (ZERO double box!)
  canvas.classList.add('is-ready');
  if (poster) poster.classList.add('is-hidden');

  // -------------------------------------------------------------------------
  // Orbiting Stat Badges (Beat 2 Unveil — dual z-layers, collision-free bounds)
  // -------------------------------------------------------------------------
  const orbitBack = document.getElementById('orbit-back');
  const orbitFront = document.getElementById('orbit-front');
  const orbitItems = [
    { text: '100g Each',      phase: 0.2,            yOff: 0.36 },
    { text: '100% Eggless',   phase: Math.PI * 0.72, yOff: 0.52 },
    { text: 'Core Nut-Free',  phase: Math.PI * 1.38, yOff: 0.24 },
  ].map((cfg) => {
    const el = document.createElement('div');
    el.className = 'orbit-badge';
    el.textContent = cfg.text;
    orbitFront.appendChild(el);
    return { ...cfg, el, inFront: true };
  });

  // -------------------------------------------------------------------------
  // Sticky-Invariant Right-Hand Index Anchors + World Box3 Target Computation!
  // -------------------------------------------------------------------------
  const anatomySticky = document.querySelector('#anatomy .chapter__sticky');
  const leaderSvg = document.getElementById('leader-svg');
  const leaderLine = document.getElementById('leader-line');
  const leaderHalo = document.getElementById('leader-halo');
  const leaderCore = document.getElementById('leader-core');
  const indexButtons = Array.from(document.querySelectorAll('#anatomy-index .idx-item'));

  const elCounter = document.getElementById('anatomy-counter');
  const elTitle = document.getElementById('anatomy-title');
  const elDesc = document.getElementById('anatomy-desc');
  const elTag = document.getElementById('anatomy-tag');
  const elBar = document.getElementById('anatomy-bar');
  const elMNum = document.getElementById('mpill-num');
  const elMTitle = document.getElementById('mpill-title');
  const elMSub = document.getElementById('mpill-sub');

  let idxAnchors = [];
  function measureIndexAnchors() {
    if (!leaderSvg || !anatomySticky) return;
    leaderSvg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
    // Measure button coordinates RELATIVE TO .chapter__sticky (which is stuck at top: 0 during #anatomy!)
    const stickyRect = anatomySticky.getBoundingClientRect();
    idxAnchors = indexButtons.map((btn) => {
      const r = btn.getBoundingClientRect();
      return {
        x: r.left - 10,
        y: (r.top - stickyRect.top) + r.height * 0.5,
      };
    });
  }
  measureIndexAnchors();

  const layerMeshes = [
    parts.Box_Ribbon,
    parts.Box_Lid,
    parts.Cookie_Hero_Top,
    parts.Core_Gooey,
    parts.Cookie_Stack_Base,
    parts.Box_Base,
  ];
  const tmpBox = new THREE.Box3();
  const tmpCenter = new THREE.Vector3();

  let activeLayer = -1;
  function updateAnatomyHUD(idx) {
    if (idx === activeLayer) return;
    activeLayer = idx;
    const data = ANATOMY_LAYERS[idx];
    if (!data) return;
    if (elCounter) elCounter.textContent = `${data.num} / 06`;
    if (elTitle) elTitle.textContent = data.title;
    if (elDesc) elDesc.textContent = data.desc;
    if (elTag) elTag.textContent = data.tag;
    if (elBar) elBar.style.width = `${((idx + 1) / 6) * 100}%`;
    if (elMNum) elMNum.textContent = data.num;
    if (elMTitle) elMTitle.textContent = data.title;
    if (elMSub) elMSub.textContent = data.sub;

    indexButtons.forEach((b, i) => {
      const on = i === idx;
      b.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
  }
  updateAnatomyHUD(0);

  // -------------------------------------------------------------------------
  // Live Customizer State (True Per-Flavour Textures + Smooth Color Lerp)
  // -------------------------------------------------------------------------
  const targetColors = {
    core: new THREE.Color(FLAVOUR_PRESETS['brown-butter'].core),
    discs: new THREE.Color(FLAVOUR_PRESETS['brown-butter'].discs),
    ribbon: new THREE.Color(RIBBON_PRESETS.burgundy.ribbon),
    trim: new THREE.Color(RIBBON_PRESETS.burgundy.trim),
  };
  let customPulse = 0;

  window.FB_SCENE = {
    setFlavour(key) {
      const preset = FLAVOUR_PRESETS[key];
      if (!preset) return;
      const texSet = getFlavourTextures(key);
      if (mats.cookieHero) {
        mats.cookieHero.map = texSet.hero;
        mats.cookieHero.needsUpdate = true;
      }
      if (mats.cookieBase) {
        mats.cookieBase.map = texSet.base;
        mats.cookieBase.needsUpdate = true;
      }
      targetColors.core.setHex(preset.core);
      targetColors.discs.setHex(preset.discs);
      customPulse = 1.0;
    },
    setRibbon(key) {
      const preset = RIBBON_PRESETS[key];
      if (!preset) return;
      targetColors.ribbon.setHex(preset.ribbon);
      targetColors.trim.setHex(preset.trim);
      if (mats.cardBrand) {
        const oldMap = mats.cardBrand.map;
        mats.cardBrand.map = makeBrandCardTexture(preset.cardHex);
        mats.cardBrand.needsUpdate = true;
        if (oldMap) oldMap.dispose();
      }
      customPulse = 0.85;
    },
    remeasure: measureIndexAnchors,
  };

  // -------------------------------------------------------------------------
  // Pointer Parallax & Resize (ignores mobile address bar height jitter < 160px)
  // -------------------------------------------------------------------------
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!isTouch) {
    window.addEventListener('pointermove', (e) => {
      pointer.tx = (e.clientX / VW) * 2 - 1;
      pointer.ty = (e.clientY / VH) * 2 - 1;
    }, { passive: true });
  }

  window.addEventListener('resize', () => {
    const nw = window.innerWidth;
    const nh = window.innerHeight;
    if (isTouch && nw === VW && Math.abs(nh - lastResizeH) < 160) return;
    VW = nw;
    VH = nh;
    lastResizeH = nh;
    camera.aspect = VW / VH;
    camera.updateProjectionMatrix();
    renderer.setSize(VW, VH, false);
    measureIndexAnchors();
  }, { passive: true });

  // -------------------------------------------------------------------------
  // Damped Render Loop
  // -------------------------------------------------------------------------
  const disp = { unveil: 0, anatomy: 0, reform: 0, exit: 0, canvasOp: 1 };
  const projVec = new THREE.Vector3();
  const worldVec = new THREE.Vector3();
  const startTime = performance.now();
  let wasHidden = false;
  let orbitResetDone = false;
  let rafId = 0;

  function renderFrame(now) {
    rafId = requestAnimationFrame(renderFrame);
    if (document.documentElement.classList.contains('motion-off')) return;

    const P = window.FB_P || { unveil: 0, anatomy: 0, reform: 0, exit: 0 };
    const damp = 0.13;
    disp.unveil  += (P.unveil  - disp.unveil)  * damp;
    disp.anatomy += (P.anatomy - disp.anatomy) * damp;
    disp.reform  += (P.reform  - disp.reform)  * damp;
    disp.exit    += (P.exit    - disp.exit)    * damp;

    const targetOp = 1 - smooth(0.04, 0.86, disp.exit);
    disp.canvasOp += (targetOp - disp.canvasOp) * 0.14;

    if (disp.canvasOp < 0.015) {
      if (!wasHidden) {
        canvas.style.opacity = '0';
        if (leaderSvg) leaderSvg.classList.remove('is-visible');
        orbitItems.forEach((o) => { o.el.style.opacity = '0'; });
        wasHidden = true;
      }
      return;
    }
    if (wasHidden) wasHidden = false;
    canvas.style.opacity = disp.canvasOp.toFixed(3);

    if (mats.gooeyCore) mats.gooeyCore.color.lerp(targetColors.core, 0.14);
    if (mats.chocDiscs) mats.chocDiscs.color.lerp(targetColors.discs, 0.14);
    if (mats.ribbon)    mats.ribbon.color.lerp(targetColors.ribbon, 0.14);
    if (mats.trim)      mats.trim.color.lerp(targetColors.trim, 0.14);
    customPulse *= 0.88;

    pointer.x += (pointer.tx - pointer.x) * 0.08;
    pointer.y += (pointer.ty - pointer.y) * 0.08;

    const t = (now - startTime) * 0.001;
    const isNarrow = VW <= 820;
    const isTablet = !isNarrow && VW <= 1160;

    const wUnveil = smooth(0.0, 0.95, disp.unveil);
    const wAnatIn = smooth(0.0, 0.20, disp.anatomy);
    const wAnat   = wAnatIn * (1 - smooth(0.0, 0.72, disp.reform));
    const wReform = smooth(0.05, 0.88, disp.reform);

    const rawLayer = clamp(Math.floor(disp.anatomy * 6), 0, 5);
    if (wAnat > 0.15) updateAnatomyHUD(rawLayer);

    // -----------------------------------------------------------------------
    // 1. Collision-Free Responsive Framing (Desktop / Tablet / Mobile)
    // -----------------------------------------------------------------------
    const baseScale = isNarrow ? 0.65 : (isTablet ? 0.78 : 0.88);
    const anatScale = isNarrow ? 0.58 : (isTablet ? 0.65 : 0.78);
    const custScale = isNarrow ? 0.59 : (isTablet ? 0.82 : 0.90);
    const sc = lerp(lerp(baseScale, anatScale, wAnat), custScale, wReform) * (1 + customPulse * 0.032);
    heroPivot.scale.setScalar(sc);

    // Hero centered cleanly clear of top-left cursive & bottom-right CTA on desktop, tablet, and mobile!
    const rootX = isNarrow
      ? 0.0
      : lerp(lerp(0.02, 0.04, wAnat), isTablet ? 0.95 : 1.12, wReform);
    const rootY = isNarrow
      ? lerp(lerp(0.08, -0.34, wAnat), 0.62, wReform)
      : lerp(lerp(-0.24, -0.78, wAnat), -0.32, wReform);

    heroPivot.position.set(rootX, rootY + Math.sin(t * 1.3) * 0.02, 0);

    const idleYaw = Math.sin(t * 0.55) * 0.07;
    const baseYaw = lerp(lerp(-0.24 + idleYaw, -0.18 + disp.anatomy * 0.30, wAnat), -0.30 + idleYaw * 0.5, wReform);
    const basePitch = lerp(lerp(0.06, 0.03, wAnat), 0.18, wReform);
    heroPivot.rotation.set(
      basePitch + pointer.y * 0.05,
      baseYaw + pointer.x * 0.12 + customPulse * 0.12,
      0
    );

    shadowMat.opacity = clamp(0.78 * (1 - wAnat * 0.65) * disp.canvasOp, 0, 0.78);

    // -----------------------------------------------------------------------
    // 2. Continuous Studio Camera
    // -----------------------------------------------------------------------
    const camX = isNarrow ? 0.0 : lerp(lerp(0.35, 0.12, wAnat), 0.10, wReform);
    const camY = isNarrow
      ? lerp(lerp(2.40, 2.15, wAnat), 2.55, wReform)
      : lerp(lerp(2.35, 2.15, wAnat), 2.65, wReform);
    const camZ = isNarrow
      ? lerp(lerp(6.4, 7.6, wAnat), 5.8, wReform)
      : lerp(lerp(5.55, 6.35, wAnat), 5.2, wReform);

    camera.position.set(camX, camY, camZ);
    const lookY = lerp(lerp(0.16, 0.68, wAnat), 0.22, wReform);
    camera.lookAt(isNarrow ? 0 : lerp(0.05, 0.04, wAnat), lookY, 0);

    // -----------------------------------------------------------------------
    // 3. Calm Architectural 6-Layer Choreography (Zero Floating Ribbon / Burger Split!)
    // -----------------------------------------------------------------------
    const spotLift = (idx) => (wAnat > 0.25 && rawLayer === idx ? 0.065 * wAnat : 0);

    // 06: Box_Base
    if (parts.Box_Base) {
      const r = restPos.Box_Base;
      parts.Box_Base.position.set(r.x, r.y - 0.16 * wAnat + spotLift(5), r.z);
    }

    // 05: Cookie_Stack_Base
    if (parts.Cookie_Stack_Base) {
      const r = restPos.Cookie_Stack_Base;
      parts.Cookie_Stack_Base.position.set(r.x, r.y + 0.30 * wAnat + spotLift(4), r.z);
    }

    // 04: Core_Gooey (stays tucked inside cohesive 100g cookie in Customizer, rises cleanly in Anatomy!)
    if (parts.Core_Gooey) {
      const r = restPos.Core_Gooey;
      parts.Core_Gooey.position.set(r.x, r.y + 0.80 * wAnat + spotLift(3), r.z);
      parts.Core_Gooey.rotation.y = wAnat * 0.35;
    }

    // 03: Cookie_Hero_Top (closes cohesively onto Cookie_Stack_Base in Beat 4 — no burger split!)
    if (parts.Cookie_Hero_Top) {
      const r = restPos.Cookie_Hero_Top;
      parts.Cookie_Hero_Top.position.set(r.x, r.y + 1.18 * wAnat + customPulse * 0.04 + spotLift(2), r.z);
      parts.Cookie_Hero_Top.rotation.set(0, 0, 0);
    }

    // 02: Box_Lid (hinges gracefully open in Unveil & Customizer; calm horizontal plate in Anatomy)
    const unveilLid = smooth(0.22, 0.78, wUnveil) * (1 - wAnat) * (1 - wReform);
    const openLid = unveilLid + wReform;
    const lidY = (restPos.Box_Lid?.y || 0.51) + openLid * 0.66 + wAnat * 1.54 + spotLift(1);
    const lidZ = (restPos.Box_Lid?.z || 0) - openLid * 0.78;
    const lidRx = -openLid * 0.58;

    if (parts.Box_Lid) {
      parts.Box_Lid.position.set(restPos.Box_Lid.x, lidY, lidZ);
      parts.Box_Lid.rotation.set(lidRx, 0, 0);
    }

    // 01: Box_Ribbon (stays cleanly below Beat 2 headline; hugs lid cleanly in Beat 4 — never floating detached!)
    if (parts.Box_Ribbon) {
      const r = restPos.Box_Ribbon;
      const untiePhase = smooth(0.04, 0.42, wUnveil);
      const ribbonLift = smooth(0.16, 0.72, wUnveil) * (1 - wAnat) * (1 - wReform);

      // In Beat 2 Unveil: rises gracefully right above the opening lid (max +0.58 Y, shifted +0.18 X clear of headline!)
      // In Beat 3 Anatomy: rests calmly as tier 01 atop the vertical architectural stack
      // In Beat 4 Customizer: rides flush WITH the open Box_Lid so it looks genuinely tied to the lid!
      const rxOff = ribbonLift * 0.16;
      const ry = r.y + ribbonLift * 0.56 + wAnat * 1.98 + wReform * 0.66 + spotLift(0);
      const rz = r.z - ribbonLift * 0.62 - wReform * 0.78;
      const rotX = -ribbonLift * 0.34 - wReform * 0.58;

      parts.Box_Ribbon.position.set(r.x + rxOff, ry, rz);
      parts.Box_Ribbon.rotation.set(rotX, 0, 0);
      if (parts.Box_Ribbon.morphTargetInfluences && parts.Box_Ribbon.morphTargetInfluences.length > 0) {
        parts.Box_Ribbon.morphTargetInfluences[0] = clamp(untiePhase * 0.65 + wAnat * 0.35, 0, 1);
      }
    }

    // Update world matrices ONCE per frame
    heroPivot.updateMatrixWorld(true);

    // -----------------------------------------------------------------------
    // 4. Dual-Layer Orbiting Stat Badges (Beat 2 Unveil — safe non-colliding orbit!)
    // -----------------------------------------------------------------------
    const orbitAlpha = smooth(0.30, 0.52, disp.unveil) * (1 - smooth(0.84, 0.98, disp.unveil)) * (1 - wAnat);
    if (orbitAlpha > 0.01) {
      orbitResetDone = false;
      const rx = isNarrow ? 1.24 : 1.62;
      const rz = isNarrow ? 0.92 : 1.18;
      orbitItems.forEach((item) => {
        const ang = item.phase + disp.unveil * Math.PI * 1.1 + t * 0.22;
        worldVec.set(Math.cos(ang) * rx, item.yOff, Math.sin(ang) * rz);
        worldVec.applyMatrix4(heroPivot.matrixWorld);
        const depthSin = Math.sin(ang);
        const wantFront = depthSin >= 0;
        if (wantFront !== item.inFront) {
          item.inFront = wantFront;
          (wantFront ? orbitFront : orbitBack).appendChild(item.el);
        }
        projVec.copy(worldVec).project(camera);
        const sx = clamp((projVec.x * 0.5 + 0.5) * VW, 72, VW - 160);
        const sy = clamp((-projVec.y * 0.5 + 0.5) * VH, 180, VH - 230);
        const scDepth = 0.88 + (depthSin + 1) * 0.08;
        item.el.style.opacity = (orbitAlpha * (wantFront ? 1 : 0.72)).toFixed(3);
        item.el.style.transform = `translate3d(${(sx - 56).toFixed(1)}px, ${(sy - 18).toFixed(1)}px, 0) scale(${scDepth.toFixed(3)})`;
      });
    } else if (!orbitResetDone) {
      orbitResetDone = true;
      orbitItems.forEach((o) => { o.el.style.opacity = '0'; });
    }

    // -----------------------------------------------------------------------
    // 5. Single Crisp Active Dashed Leader Line + Pearl Halo Dot (Box3-Targeted!)
    // -----------------------------------------------------------------------
    if (leaderSvg && !isNarrow && wAnat > 0.25 && idxAnchors[rawLayer] && layerMeshes[rawLayer]) {
      const targetMesh = layerMeshes[rawLayer];
      tmpBox.setFromObject(targetMesh);
      tmpBox.getCenter(tmpCenter);

      // Pin pearl halo dot directly onto the spotlighted part's true visible world-space rim!
      if (rawLayer === 0) {
        // 01 Satin Ribbon bow crest (upper-right of the bow)
        worldVec.set(tmpBox.max.x, tmpBox.max.y - 0.14, tmpCenter.z);
      } else if (rawLayer === 1) {
        // 02 Window Lid right front rim
        worldVec.set(tmpBox.max.x - 0.08, tmpCenter.y, tmpCenter.z + 0.12);
      } else if (rawLayer === 2) {
        // 03 100g Crinkled Crown right side
        worldVec.set(tmpBox.max.x - 0.04, tmpCenter.y + 0.03, tmpCenter.z + 0.08);
      } else if (rawLayer === 3) {
        // 04 Molten Eggless Heart right rim
        worldVec.set(tmpBox.max.x - 0.02, tmpCenter.y, tmpCenter.z + 0.06);
      } else if (rawLayer === 4) {
        // 05 Companion Trio & Liners right Red Velvet cookie
        worldVec.set(tmpBox.max.x - 0.12, tmpCenter.y + 0.04, tmpCenter.z + 0.12);
      } else {
        // 06 Hollow Tray right wall
        worldVec.set(tmpBox.max.x - 0.06, tmpCenter.y, tmpCenter.z + 0.18);
      }

      projVec.copy(worldVec).project(camera);
      const px = clamp((projVec.x * 0.5 + 0.5) * VW, 40, VW - 40);
      const py = clamp((-projVec.y * 0.5 + 0.5) * VH, 40, VH - 40);
      const anchor = idxAnchors[rawLayer];

      leaderLine.setAttribute('x1', px.toFixed(1));
      leaderLine.setAttribute('y1', py.toFixed(1));
      leaderLine.setAttribute('x2', anchor.x.toFixed(1));
      leaderLine.setAttribute('y2', anchor.y.toFixed(1));
      leaderHalo.setAttribute('cx', px.toFixed(1));
      leaderHalo.setAttribute('cy', py.toFixed(1));
      leaderCore.setAttribute('cx', px.toFixed(1));
      leaderCore.setAttribute('cy', py.toFixed(1));
      leaderSvg.classList.add('is-visible');
    } else if (leaderSvg) {
      leaderSvg.classList.remove('is-visible');
    }

    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(renderFrame);

  return {
    destroy() {
      cancelAnimationFrame(rafId);
      renderer.dispose();
    },
  };
}
