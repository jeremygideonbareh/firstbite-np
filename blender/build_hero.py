r"""
First Bite (@firstbite.np) — Photo-Faithful 3D Packaging & Real-Photo 100g Cookie Stack (v4)
Recreated directly from @firstbite.np's real Instagram photographs (fb-26.webp, fb-22.webp, fb-25.webp, fb-01.webp):
  - Crisp pure matte-white folding patisserie box with rounded-corner panoramic acetate window
  - Real circular burgundy @firstbite.np bitten-cookie sticker right on the clear window pane
  - Real deep-burgundy 'First Bite · EST. 2026' brand card tucked directly under the satin ribbon on top of the lid
  - Glossy crimson-burgundy satin ribbon & double-loop bow tied along the left third (Untie + OpenTuck shape keys)
  - Flat folded white bakery parchment liner sheet inside the hollow box tray
  - 3 high-res 100g sculpted cookies with clean 1:1 planar-XY UVs matching real @firstbite.np cookie photos
"""
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ROOT = Path(r"c:\Users\cloud\OneDrive\Desktop\Hybrid_Second_Brain\clients website\firstbite-np")
TEX_DIR = ROOT / "assets" / "3d" / "tex"
OUT_GLB = ROOT / "assets" / "3d" / "hero.glb"
OUT_POSTER = ROOT / "assets" / "3d" / "hero-poster.png"
PREVIEW_DIR = ROOT / "blender" / "previews"
OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# 1. Fresh clean scene
# ---------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0

col = bpy.data.collections.new("FirstBite_Hero")
scene.collection.children.link(col)

# ---------------------------------------------------------------------------
# 2. Deterministic multi-octave organic noise (hand-scooped bakery relief)
# ---------------------------------------------------------------------------
def hash3(x, y, z):
    n = math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123
    return n - math.floor(n)

def smooth_noise(x, y, z=0.0):
    ix, iy, iz = math.floor(x), math.floor(y), math.floor(z)
    fx, fy, fz = x - ix, y - iy, z - iz
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    uz = fz * fz * (3.0 - 2.0 * fz)
    def lerp(a, b, t): return a + (b - a) * t
    n000 = hash3(ix, iy, iz);         n100 = hash3(ix+1, iy, iz)
    n010 = hash3(ix, iy+1, iz);       n110 = hash3(ix+1, iy+1, iz)
    n001 = hash3(ix, iy, iz+1);       n101 = hash3(ix+1, iy, iz+1)
    n011 = hash3(ix, iy+1, iz+1);     n111 = hash3(ix+1, iy+1, iz+1)
    nx00 = lerp(n000, n100, ux);      nx10 = lerp(n010, n110, ux)
    nx01 = lerp(n001, n101, ux);      nx11 = lerp(n011, n111, ux)
    return lerp(lerp(nx00, nx10, uy), lerp(nx01, nx11, uy), uz)

def fbm(x, y, z=0.0, octaves=4):
    val, amp, freq = 0.0, 0.5, 1.0
    for _ in range(octaves):
        val += amp * (smooth_noise(x * freq, y * freq, z * freq) * 2.0 - 1.0)
        freq *= 2.07
        amp *= 0.48
    return val

def crinkle_fissure(x, y, z=0.0):
    wx = x + 0.28 * fbm(x * 1.9 + 3.1, y * 1.9 - 1.7, z, 2)
    wy = y + 0.28 * fbm(x * 1.9 - 2.4, y * 1.9 + 4.3, z, 2)
    n1 = abs(smooth_noise(wx * 4.8, wy * 4.8, z * 3.0) * 2.0 - 1.0)
    c1 = max(0.0, 1.0 - n1 * 4.4) ** 2.2
    return -c1 * 0.65

# ---------------------------------------------------------------------------
# 3. Materials (Named contract for Three.js + Preview images for EEVEE)
# ---------------------------------------------------------------------------
def make_mat(name, base_color, roughness=0.5, metallic=0.0, coat=0.0, coat_rough=0.15,
             sheen=0.0, alpha=1.0, tex_file=None, nrm_file=None, use_tex_alpha=False):
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = coat_rough
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    if (alpha < 0.99 or use_tex_alpha) and hasattr(mat, "surface_render_method"):
        mat.surface_render_method = "BLENDED"
    if tex_file and (TEX_DIR / tex_file).exists():
        img = bpy.data.images.load(str(TEX_DIR / tex_file))
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        tex_node.image = img
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
        if use_tex_alpha:
            nt.links.new(tex_node.outputs["Alpha"], bsdf.inputs["Alpha"])
    if nrm_file and (TEX_DIR / nrm_file).exists():
        nimg = bpy.data.images.load(str(TEX_DIR / nrm_file))
        nimg.colorspace_settings.name = "Non-Color"
        ntex = nt.nodes.new("ShaderNodeTexImage")
        ntex.image = nimg
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = 0.85
        nt.links.new(ntex.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
    return mat

# Preview materials load real @firstbite.np textures for EEVEE; GLB export strips embedded images so Three.js loads crisp .webp!
MAT = {
    "box_white":   make_mat("Mat_Box_Ivory",       (0.96,  0.955, 0.945), roughness=0.72, sheen=0.06),
    "window":      make_mat("Mat_Window_Clear",    (0.98,  0.99,  1.00),  roughness=0.04, coat=0.95, alpha=0.12),
    "ribbon":      make_mat("Mat_Ribbon_Burgundy", (0.28,  0.012, 0.042), roughness=0.26, sheen=0.55, coat=0.30),
    "sticker":     make_mat("Mat_Logo_Sticker",    (0.45,  0.03,  0.06),  roughness=0.30, coat=0.22, tex_file="sticker-logo.webp", use_tex_alpha=True),
    "cookie_hero": make_mat("Mat_Cookie_Hero",     (0.58,  0.34,  0.15),  roughness=0.82, tex_file="cookie-brown-butter.webp", nrm_file="cookie-brown-butter-nrm.webp"),
    "cookie_base": make_mat("Mat_Cookie_Base",     (0.50,  0.28,  0.12),  roughness=0.84, tex_file="cookie-brown-butter.webp", nrm_file="cookie-brown-butter-nrm.webp"),
    "choc_discs":  make_mat("Mat_Choc_Discs",      (0.055, 0.020, 0.010), roughness=0.14, coat=0.90, coat_rough=0.08),
    "gooey_core":  make_mat("Mat_Gooey_Core",      (0.060, 0.018, 0.008), roughness=0.12, coat=0.96, coat_rough=0.06),
    "matcha":      make_mat("Mat_Cookie_Matcha",   (0.32,  0.46,  0.10),  roughness=0.80, tex_file="cookie-matcha.webp", nrm_file="cookie-matcha-nrm.webp"),
    "red_velvet":  make_mat("Mat_Cookie_RedVelvet",(0.30,  0.025, 0.048), roughness=0.72, tex_file="cookie-red-velvet.webp", nrm_file="cookie-red-velvet-nrm.webp"),
    "parchment":   make_mat("Mat_Parchment",       (0.97,  0.955, 0.925), roughness=0.84, sheen=0.08),
    "card_burg":   make_mat("Mat_Card_Burgundy",   (0.24,  0.018, 0.045), roughness=0.58),
    "card_care":   make_mat("Mat_Card_Care",       (0.96,  0.92,  0.86),  roughness=0.72),
}

# ---------------------------------------------------------------------------
# 4. Helpers: Smooth Shading, Clean UVs, Bevel
# ---------------------------------------------------------------------------
def finish_mesh(obj, mat, uv_mode="box", uv_scale=1.0, planar_r=None):
    col.objects.link(obj)
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    uv_layer = bm.loops.layers.uv.verify()

    if uv_mode == "cookie_top":
        # Anti-stretch hemi-dome UV: pulls lower vertical cookie sides smoothly outward into baked crust
        # so the top shows 100% of the real cookie photo AND the sides have ZERO vertical stretching!
        rad = planar_r or max(max(abs(v.co.x), abs(v.co.y)) for v in bm.verts) or 1.0
        max_z = max((v.co.z for v in bm.verts), default=0.25)
        span = rad * 2.28
        for f in bm.faces:
            for loop in f.loops:
                co = loop.vert.co
                r_xy = math.hypot(co.x, co.y)
                # Gently expand radial UV on lower side walls (where z is low) to eliminate stretch
                z_drop = max(0.0, (max_z * 0.55 - co.z) / max(max_z, 1e-4))
                scale_r = 1.0 + z_drop * 0.22
                ux = co.x * scale_r / span + 0.5
                uy = co.y * scale_r / span + 0.5
                loop[uv_layer].uv = (max(0.01, min(0.99, ux)), max(0.01, min(0.99, uy)))
    elif uv_mode == "planar_xy":
        xs = [v.co.x for v in bm.verts]
        ys = [v.co.y for v in bm.verts]
        minx, maxx = min(xs), max(xs)
        miny, maxy = min(ys), max(ys)
        dx, dy = max(maxx - minx, 1e-5), max(maxy - miny, 1e-5)
        for f in bm.faces:
            for loop in f.loops:
                co = loop.vert.co
                loop[uv_layer].uv = ((co.x - minx) / dx, (co.y - miny) / dy)
    else:
        for f in bm.faces:
            n = f.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for loop in f.loops:
                co = loop.vert.co * uv_scale
                if az >= ax and az >= ay:
                    u, v = co.x, co.y
                elif ax >= ay and ax >= az:
                    u, v = co.y, co.z
                else:
                    u, v = co.x, co.z
                loop[uv_layer].uv = (u * 0.5 + 0.5, v * 0.5 + 0.5)

    bm.to_mesh(obj.data)
    bm.free()
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()
    return obj

def apply_bevel(obj, width=0.012, segments=3, angle_deg=35.0):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(angle_deg)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.select_set(False)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x, co.y
            elif ax >= ay and ax >= az:
                u, v = co.y, co.z
            else:
                u, v = co.x, co.z
            loop[uv_layer].uv = (u * 0.45 + 0.5, v * 0.45 + 0.5)
    bm.to_mesh(obj.data); bm.free()
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()

# ---------------------------------------------------------------------------
# 5. BUILD 06 — Pure Crisp Matte-White Folding Patisserie Tray (`Box_Base`) + Care Card
# ---------------------------------------------------------------------------
BOX_W, BOX_D, BOX_H = 2.58, 1.66, 0.46

def build_hollow_box_base():
    W, D, H = BOX_W, BOX_D, BOX_H
    T, F = 0.046, 0.044
    hx, hy = W / 2.0, D / 2.0
    ix, iy = hx - T, hy - T

    bm = bmesh.new()
    outer_pts = [(-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy)]
    inner_pts = [(-ix, -iy), (ix, -iy), (ix, iy), (-ix, iy)]

    v_bo = [bm.verts.new((x, y, 0.0)) for x, y in outer_pts]
    v_to = [bm.verts.new((x, y, H))   for x, y in outer_pts]
    v_ti = [bm.verts.new((x, y, H))   for x, y in inner_pts]
    v_fi = [bm.verts.new((x, y, F))   for x, y in inner_pts]

    bm.faces.new([v_bo[3], v_bo[2], v_bo[1], v_bo[0]])
    bm.faces.new([v_fi[0], v_fi[1], v_fi[2], v_fi[3]])
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new([v_bo[i], v_bo[j], v_to[j], v_to[i]])
        bm.faces.new([v_to[i], v_to[j], v_ti[j], v_ti[i]])
        bm.faces.new([v_ti[i], v_ti[j], v_fi[j], v_fi[i]])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Box_Base")
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new("Box_Base", mesh)
    finish_mesh(obj, MAT["box_white"], uv_mode="box", uv_scale=0.6)
    apply_bevel(obj, width=0.011, segments=3, angle_deg=35.0)
    return obj

def build_flat_parchment_sheet():
    """
    Authentic folded flat white bakery parchment sheet lining the box floor (matching fb-25.webp!),
    with gentle natural paper crinkles and softly upturned side margins.
    """
    bm = bmesh.new()
    nx, ny = 34, 24
    W, D = BOX_W - 0.14, BOX_D - 0.14
    grid = []
    for j in range(ny + 1):
        v = j / ny
        row = []
        for i in range(nx + 1):
            u = i / nx
            x = (u - 0.5) * W
            y = (v - 0.5) * D
            edge_x = max(0.0, abs(u - 0.5) - 0.42) / 0.08
            edge_y = max(0.0, abs(v - 0.5) - 0.40) / 0.10
            upturn = (edge_x * edge_x + edge_y * edge_y) * 0.055
            crinkle = fbm(x * 3.8 + 1.2, y * 3.8 - 2.3, 0.5, 3) * 0.008
            z = 0.054 + upturn + crinkle
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)

    for j in range(ny):
        for i in range(nx):
            bm.faces.new([grid[j][i], grid[j][i+1], grid[j+1][i+1], grid[j+1][i]])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Liner_Parchment")
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new("Liner_Parchment", mesh)
    finish_mesh(obj, MAT["parchment"], uv_mode="planar_xy")
    mod = obj.modifiers.new("Solidify", "SOLIDIFY")
    mod.thickness = 0.004
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.select_set(False)
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    return obj

def build_flat_card(name, w, d, thick, mat):
    """Crisp flat rectangular patisserie card lying on XY plane (u=x/w+0.5, v=y/d+0.5)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= w
        v.co.y *= d
        v.co.z *= thick
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    finish_mesh(obj, mat, uv_mode="planar_xy")
    apply_bevel(obj, width=min(thick * 0.35, 0.003), segments=2, angle_deg=35.0)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv_layer].uv = (co.x / w + 0.5, co.y / d + 0.5)
    bm.to_mesh(obj.data); bm.free()
    return obj

def build_upright_card(name, w, h, thick, mat, loc, rot_deg):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= w
        v.co.y *= thick
        v.co.z *= h
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    finish_mesh(obj, mat, uv_mode="box")
    apply_bevel(obj, width=min(thick * 0.35, 0.003), segments=2, angle_deg=30.0)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv_layer].uv = (co.x / w + 0.5, co.z / h + 0.5)
    bm.to_mesh(obj.data); bm.free()
    obj.location = Vector(loc)
    obj.rotation_euler = Euler([math.radians(a) for a in rot_deg], "XYZ")
    return obj

# ---------------------------------------------------------------------------
# 6. BUILD 05 & 03 — Photo-Faithful 3D Sculpted 100g First Bite Cookies
# ---------------------------------------------------------------------------
def build_photo_cookie(name, radius, height, seed, mat, half_mode="full", crinkle_amp=0.056, frosting_plateau=False):
    """
    High-resolution organic 100g cookie sculpt with exact 1:1 planar top-down UVs ('cookie_top')
    matching @firstbite.np's real menu photographs!
    When frosting_plateau=True (Red Velvet Crinkle), sculpts a real raised 3D piped cream-cheese
    swirl mound across the inner 76% of the dome so the real frosting photo drapes with real 3D height!
    """
    bm = bmesh.new()
    segs = 96
    if half_mode == "full":
        z_layers = [(i / 26.0) for i in range(1, 26)]
    elif half_mode == "base":
        z_layers = [(i / 14.0) for i in range(1, 14)]
    else:  # 'top'
        z_layers = [(i / 22.0) for i in range(1, 22)]

    def edge_mod(ang):
        n1 = fbm(math.cos(ang) * 2.4 + seed, math.sin(ang) * 2.4 - seed, seed, 3)
        n2 = fbm(math.cos(ang) * 5.8 - seed, math.sin(ang) * 5.8 + seed, seed * 0.5, 2)
        return 1.0 + 0.052 * n1 + 0.022 * n2

    v_bot = bm.verts.new((0.0, 0.0, 0.0))
    vert_rings = []

    for t in z_layers:
        ring = []
        for s in range(segs):
            ang = (s / segs) * math.tau
            em = edge_mod(ang)
            if half_mode == "full":
                if t < 0.20:
                    lt = t / 0.20
                    r = radius * em * (0.16 + 0.84 * math.sin(lt * math.pi * 0.5))
                    z = height * 0.06 * lt
                elif t < 0.44:
                    lt = (t - 0.20) / 0.24
                    r = radius * em * (1.00 + 0.045 * math.sin(lt * math.pi))
                    z = height * (0.06 + 0.42 * lt)
                else:
                    lt = (t - 0.44) / 0.56
                    r = radius * em * (math.cos(lt * math.pi * 0.49) ** 0.90)
                    z = height * (0.48 + 0.52 * (math.sin(lt * math.pi * 0.5) ** 0.72))
            elif half_mode == "base":
                if t < 0.26:
                    lt = t / 0.26
                    r = radius * em * (0.15 + 0.85 * math.sin(lt * math.pi * 0.5))
                    z = height * 0.06 * lt
                elif t < 0.72:
                    lt = (t - 0.26) / 0.46
                    r = radius * em * (1.00 + 0.04 * math.sin(lt * math.pi))
                    z = height * (0.06 + 0.84 * lt)
                else:
                    lt = (t - 0.72) / 0.28
                    r = radius * em * (0.96 * (1.0 - lt * 0.88))
                    z = height * (0.90 + 0.08 * math.cos(lt * math.pi * 0.5) - 0.16 * lt)
            else:  # 'top' crown
                if t < 0.16:
                    lt = t / 0.16
                    r = radius * em * (0.14 + 0.86 * lt)
                    z = height * (0.06 * (1.0 - lt))
                elif t < 0.38:
                    lt = (t - 0.16) / 0.22
                    r = radius * em * (1.00 + 0.045 * math.sin(lt * math.pi))
                    z = height * (0.0 + 0.38 * lt)
                else:
                    lt = (t - 0.38) / 0.62
                    r = radius * em * (math.cos(lt * math.pi * 0.49) ** 0.90)
                    z = height * (0.38 + 0.62 * (math.sin(lt * math.pi * 0.5) ** 0.72))

            x = math.cos(ang) * r
            y = math.sin(ang) * r

            is_sculpt = (half_mode == "full" and t > 0.24) or (half_mode == "top" and t > 0.18) or (half_mode == "base" and 0.22 < t < 0.76)
            if is_sculpt:
                mounds = fbm(x * 5.2 + seed, y * 5.2 - seed, z * 4.0 + seed, 4)
                fissures = crinkle_fissure(x * 1.15 + seed * 0.7, y * 1.15 - seed * 0.5, z + seed * 0.2)
                fine = fbm(x * 16.0 + seed * 2.1, y * 16.0 - seed * 0.7, z * 10.0, 2)
                blend = 1.0
                if half_mode == "full":
                    blend = min(1.0, (t - 0.24) / 0.20)
                elif half_mode == "top":
                    blend = min(1.0, (t - 0.18) / 0.18)
                else:
                    blend = math.sin(max(0.0, (t - 0.22) / 0.54) * math.pi)

                # Real 3D raised cream-cheese frosting spiral contour on Red Velvet Crinkle!
                if frosting_plateau and half_mode == "full" and t > 0.48:
                    rn = r / max(radius, 1e-4)
                    if rn < 0.80:
                        frost_env = max(0.0, min(1.0, (0.80 - rn) / 0.12))
                        frost_env = frost_env * frost_env * (3.0 - 2.0 * frost_env)
                        swirl_ridge = 0.011 * math.sin(rn * 22.0 - ang * 1.0)
                        z += (0.044 + swirl_ridge) * frost_env
                        # Smoother creamy frosting surface inside the swirl!
                        blend *= (1.0 - frost_env * 0.78)

                dz = (mounds * 0.60 + fissures * 0.46 + fine * 0.18) * crinkle_amp * blend
                dr = (mounds * 0.36 + fine * 0.12) * crinkle_amp * blend
                z += dz
                if r > 0.04:
                    x += (x / r) * dr
                    y += (y / r) * dr

            ring.append(bm.verts.new((x, y, z)))
        vert_rings.append(ring)

    top_n = (0.045 if frosting_plateau else fbm(seed, -seed, height * 4.5 + seed, 3) * 0.35 * crinkle_amp)
    v_top = bm.verts.new((0.0, 0.0, height * 0.74 if half_mode == "base" else height + top_n))

    for s in range(segs):
        s2 = (s + 1) % segs
        bm.faces.new([v_bot, vert_rings[0][s2], vert_rings[0][s]])
    for ri in range(len(vert_rings) - 1):
        r0, r1 = vert_rings[ri], vert_rings[ri + 1]
        for s in range(segs):
            s2 = (s + 1) % segs
            bm.faces.new([r0[s], r0[s2], r1[s2], r1[s]])
    for s in range(segs):
        s2 = (s + 1) % segs
        bm.faces.new([vert_rings[-1][s], vert_rings[-1][s2], v_top])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    finish_mesh(obj, mat, uv_mode="cookie_top", planar_r=radius)
    return obj

def build_photo_matched_choc_discs(name, cookie_obj, radius, mat):
    """
    Places glossy 3D dark chocolate discs ('disqs') and chunky embedded square at the EXACT
    UV coordinates of First Bite's real Brown Butter Chocolate Chunk cookie photo (fb-01.webp)!
    """
    bm = bmesh.new()
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = cookie_obj.evaluated_get(depsgraph)

    span = radius * 2.28
    # Exact 2 iconic glossy dark chocolate discs ('disqs') matching cookie-brown-butter.webp 1:1!
    spots = [
        (0.270, 0.400, 0.088, 0.086, 0.022, False),  # Big glossy left dark-choc disc
        (0.612, 0.340, 0.095, 0.092, 0.024, False),  # Big glossy upper-right dark-choc disc
    ]
    for idx, (u, v_top, sx, sy, sz, is_chunk) in enumerate(spots):
        px = (u - 0.5) * span
        py = (0.5 - v_top) * span  # v_top=0 is +Y
        hit, loc, norm, _ = eval_obj.ray_cast(Vector((px, py, 2.0)), Vector((0.0, 0.0, -1.0)))
        if not hit:
            loc, norm = Vector((px, py, 0.22)), Vector((0.0, 0.0, 1.0))

        ret = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
        rot_m = Vector((0.0, 0.0, 1.0)).rotation_difference(norm.normalized()).to_matrix().to_4x4()
        spin = Matrix.Rotation(math.radians(22.0 if is_chunk else idx * 35.0), 4, "Z")
        for v in ret["verts"]:
            if is_chunk:
                v.co.x = math.copysign(abs(v.co.x) ** 0.65, v.co.x) * sx
                v.co.y = math.copysign(abs(v.co.y) ** 0.65, v.co.y) * sy
                v.co.z = math.copysign(abs(v.co.z) ** 0.75, v.co.z) * sz
            else:
                # Smooth glossy couverture disc nestled slightly into the dough
                v.co.x *= sx
                v.co.y *= sy
                v.co.z *= sz
            v.co = (rot_m @ (spin @ v.co)) + loc + norm.normalized() * (-0.008)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    finish_mesh(obj, mat, uv_mode="box", uv_scale=2.0)
    return obj

# ---------------------------------------------------------------------------
# 7. BUILD 04 — Smooth Viscous Molten Ganache Heart (`Core_Gooey`)
# ---------------------------------------------------------------------------
def build_gooey_core():
    bm = bmesh.new()
    segs, rings = 64, 12
    radius, thick = 0.345, 0.105
    v_bot = bm.verts.new((0.0, 0.0, 0.0))
    vert_rings = []
    for ri in range(1, rings):
        t = ri / rings
        ring = []
        for s in range(segs):
            ang = (s / segs) * math.tau
            lobe = 1.0 + 0.10 * math.sin(ang * 5.0 + 0.5) + 0.055 * math.cos(ang * 8.0 - 0.3)
            if t < 0.45:
                lt = t / 0.45
                r = radius * lobe * math.sin(lt * math.pi * 0.5)
                z = thick * 0.32 * (1.0 - math.cos(lt * math.pi * 0.5))
            else:
                lt = (t - 0.45) / 0.55
                r = radius * lobe * math.cos(lt * math.pi * 0.485)
                ripple = 0.008 * math.sin(r * 16.0 + ang * 2.0) * (1.0 - lt) * (1.0 - lt)
                z = thick * (0.32 + 0.68 * (math.sin(lt * math.pi * 0.5) ** 0.82)) + ripple
            ring.append(bm.verts.new((math.cos(ang) * r, math.sin(ang) * r, z)))
        vert_rings.append(ring)

    for s in range(segs):
        s2 = (s + 1) % segs
        bm.faces.new([v_bot, vert_rings[0][s2], vert_rings[0][s]])
    for ri in range(len(vert_rings) - 1):
        r0, r1 = vert_rings[ri], vert_rings[ri + 1]
        for s in range(segs):
            s2 = (s + 1) % segs
            bm.faces.new([r0[s], r0[s2], r1[s2], r1[s]])
    bm.faces.new(vert_rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Core_Gooey")
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new("Core_Gooey", mesh)
    finish_mesh(obj, MAT["gooey_core"], uv_mode="planar_xy")
    obj.location = Vector((0.0, 0.0, 0.148))
    return obj

# ---------------------------------------------------------------------------
# 8. BUILD 02 — Pure White Folding Lid with Rounded-Corner Clear Acetate Window (`fb-26.webp` & `fb-25.webp`)
# ---------------------------------------------------------------------------
LID_Z = BOX_H + 0.052  # 0.512

def rounded_rect_pts(cx, cy, w, d, r, segs_per_corner=5):
    """Counter-clockwise perimeter points of a rounded rectangle (matching real bakery box window!)."""
    hx, hy = w / 2.0 - r, d / 2.0 - r
    corners = [
        (cx + hx, cy - hy, -math.pi * 0.5, 0.0),
        (cx + hx, cy + hy,  0.0,           math.pi * 0.5),
        (cx - hx, cy + hy,  math.pi * 0.5, math.pi),
        (cx - hx, cy - hy,  math.pi,       math.pi * 1.5),
    ]
    pts = []
    for ccx, ccy, a0, a1 in corners:
        for k in range(segs_per_corner + 1):
            a = a0 + (a1 - a0) * (k / segs_per_corner)
            pts.append((ccx + math.cos(a) * r, ccy + math.sin(a) * r))
    return pts

def build_window_lid():
    W, D = BOX_W + 0.075, BOX_D + 0.075
    skirt_h, top_t, wall_t = 0.16, 0.036, 0.034
    # Large centered panoramic rounded-corner clear window (pure white frame, NO red border, just like fb-26!)
    win_cx, win_cy = 0.0, 0.0
    win_w, win_d, win_r = 2.06, 1.12, 0.095

    hx, hy = W / 2.0, D / 2.0
    ix, iy = hx - wall_t, hy - wall_t

    bm = bmesh.new()
    # Match outer rectangle subdivision to rounded window point count for clean quad bridging!
    w_pts = rounded_rect_pts(win_cx, win_cy, win_w, win_d, win_r, segs_per_corner=5)
    n = len(w_pts)

    # Project each window vertex cleanly outward to outer & inner lid box perimeter
    def project_to_rect(px, py, rx, ry):
        sx = rx / max(abs(px), 1e-5)
        sy = ry / max(abs(py), 1e-5)
        s = min(sx, sy)
        return (px * s, py * s)

    o_pts = [project_to_rect(px, py, hx, hy) for px, py in w_pts]
    i_pts = [project_to_rect(px, py, ix, iy) for px, py in w_pts]

    o_top = [bm.verts.new((x, y, 0.0))      for x, y in o_pts]
    o_bot = [bm.verts.new((x, y, -skirt_h)) for x, y in o_pts]
    i_bot = [bm.verts.new((x, y, -skirt_h)) for x, y in i_pts]
    i_top = [bm.verts.new((x, y, -top_t))   for x, y in i_pts]
    w_top = [bm.verts.new((x, y, 0.0))      for x, y in w_pts]
    w_bot = [bm.verts.new((x, y, -top_t))   for x, y in w_pts]

    for k in range(n):
        k2 = (k + 1) % n
        bm.faces.new([o_bot[k], o_bot[k2], o_top[k2], o_top[k]])
        bm.faces.new([i_bot[k], i_bot[k2], o_bot[k2], o_bot[k]])
        bm.faces.new([i_top[k], i_top[k2], i_bot[k2], i_bot[k]])
        bm.faces.new([o_top[k], o_top[k2], w_top[k2], w_top[k]])
        bm.faces.new([w_bot[k], w_bot[k2], i_top[k2], i_top[k]])
        bm.faces.new([w_top[k], w_top[k2], w_bot[k2], w_bot[k]])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Box_Lid")
    bm.to_mesh(mesh); bm.free()
    lid = bpy.data.objects.new("Box_Lid", mesh)
    finish_mesh(lid, MAT["box_white"], uv_mode="box", uv_scale=0.55)
    apply_bevel(lid, width=0.009, segments=2, angle_deg=38.0)
    lid.location = Vector((0.0, 0.0, LID_Z))

    # Crystal-clear recessed acetate window pane
    bm_w = bmesh.new()
    v0 = bm_w.verts.new((win_cx - win_w/2 - 0.02, win_cy - win_d/2 - 0.02, -0.020))
    v1 = bm_w.verts.new((win_cx + win_w/2 + 0.02, win_cy - win_d/2 - 0.02, -0.020))
    v2 = bm_w.verts.new((win_cx + win_w/2 + 0.02, win_cy + win_d/2 + 0.02, -0.020))
    v3 = bm_w.verts.new((win_cx - win_w/2 - 0.02, win_cy + win_d/2 + 0.02, -0.020))
    bm_w.faces.new([v0, v1, v2, v3])
    mw = bpy.data.meshes.new("Box_Window")
    bm_w.to_mesh(mw); bm_w.free()
    win = bpy.data.objects.new("Box_Window", mw)
    finish_mesh(win, MAT["window"], uv_mode="planar_xy")
    win.parent = lid

    # REAL circular burgundy @firstbite.np sticker stuck RIGHT ON THE CLEAR ACETATE WINDOW (fb-26 & fb-25!)
    bm_s = bmesh.new()
    segs = 48
    rad_s = 0.175
    s_verts = [bm_s.verts.new((math.cos(i/segs * math.tau) * rad_s, math.sin(i/segs * math.tau) * rad_s, 0.0)) for i in range(segs)]
    bm_s.faces.new(s_verts)
    bmesh.ops.recalc_face_normals(bm_s, faces=bm_s.faces)
    ms = bpy.data.meshes.new("Seal_Emblem")
    bm_s.to_mesh(ms); bm_s.free()
    sticker = bpy.data.objects.new("Seal_Emblem", ms)
    finish_mesh(sticker, MAT["sticker"], uv_mode="planar_xy")
    sticker.parent = lid
    # Positioned on the clear acetate pane just right of the ribbon & card (matching fb-26.webp!)
    sticker.location = Vector((0.08, 0.12, -0.015))

    # REAL deep-burgundy 'First Bite · EST. 2026' card tucked cleanly UNDER the ribbon on top of the lid (fb-26 & fb-22!)
    card_lid = build_flat_card("Card_Brand", 0.86, 0.56, 0.008, MAT["card_burg"])
    card_lid.parent = lid
    card_lid.location = Vector((-0.60, -0.26, 0.006))
    card_lid.rotation_euler = Euler((0.0, 0.0, math.radians(-5.0)), "XYZ")

    return lid, win, sticker, card_lid

# ---------------------------------------------------------------------------
# 9. BUILD 01 — Real Glossy Crimson-Burgundy Satin Ribbon & Lush Double Bow (`fb-26.webp` & `fb-22.webp`)
# ---------------------------------------------------------------------------
def add_oriented_ribbon(bm, pts, width_dir_fn, width=0.132, thick=0.011):
    rings = []
    n = len(pts)
    for i, p in enumerate(pts):
        p_vec = Vector(p)
        if i == 0:
            tang = (Vector(pts[1]) - p_vec).normalized()
        elif i == n - 1:
            tang = (p_vec - Vector(pts[-2])).normalized()
        else:
            tang = (Vector(pts[i+1]) - Vector(pts[i-1])).normalized()
        w_axis = Vector(width_dir_fn(i, n, p_vec, tang))
        w_axis = (w_axis - tang * w_axis.dot(tang)).normalized()
        n_axis = tang.cross(w_axis).normalized()
        hw, ht = width * 0.5, thick * 0.5
        prof = [
            (-hw,  0.0), (-hw*0.62,  ht), (hw*0.62,  ht),
            ( hw,  0.0), ( hw*0.62, -ht), (-hw*0.62, -ht),
        ]
        rings.append([bm.verts.new(p_vec + w_axis * px + n_axis * pz) for px, pz in prof])

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(6):
            k2 = (k + 1) % 6
            bm.faces.new([r0[k], r1[k], r1[k2], r0[k2]])
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

def build_ribbon():
    # Tied along left third (rx = -0.62) crossing right over the tucked burgundy brand card (exact match to fb-26!)
    rx = -0.62
    hy_lid = (BOX_D + 0.075) / 2.0 + 0.010
    hy_box = BOX_D / 2.0 + 0.014
    z_top = 0.018  # rides cleanly OVER Card_Brand (z=0.006..0.010) with zero z-fighting!
    z_skirt = -0.168
    z_bot = -LID_Z + 0.008

    bm = bmesh.new()
    band_pts = [
        (rx, -hy_box, z_bot),
        (rx, -hy_box, z_skirt - 0.02),
        (rx, -hy_lid, z_skirt),
        (rx, -hy_lid, -0.012),
        (rx, -hy_lid + 0.022, z_top),
        (rx, -0.45, z_top + 0.002),
        (rx,  0.00, z_top + 0.003),
        (rx,  0.45, z_top + 0.002),
        (rx,  hy_lid - 0.022, z_top),
        (rx,  hy_lid, -0.012),
        (rx,  hy_lid, z_skirt),
        (rx,  hy_box, z_skirt - 0.02),
        (rx,  hy_box, z_bot),
    ]
    add_oriented_ribbon(bm, band_pts, lambda i, n, p, t: (1.0, 0.0, 0.0), width=0.128, thick=0.011)

    # Lush sculpted satin double-loop bow perched near the top edge of the tucked burgundy card (fb-26!)
    bx, by, bz = rx, 0.16, z_top + 0.014
    for sign in (-1.0, 1.0):
        loop_pts = []
        steps = 36
        for i in range(steps):
            t = i / (steps - 1)
            phi = t * math.tau
            env = 0.5 - 0.5 * math.cos(phi)
            lx = sign * (0.34 * (env ** 0.72))
            ly = 0.08 * math.sin(phi) * (env ** 0.5)
            lz = 0.018 + 0.135 * env + 0.036 * math.sin(phi) * (env ** 0.5)
            loop_pts.append((bx + lx, by + ly, bz + max(0.010, lz)))
        add_oriented_ribbon(bm, loop_pts, lambda i, n, p, tg: (0.0, 1.0, 0.0), width=0.122, thick=0.011)

    # Two graceful ribbon tails sweeping diagonally down-left and down-right over the card (exact fb-26 bow!)
    for spread_x, spread_y in ((-0.26, -0.38), (0.28, -0.34)):
        tail_pts = []
        for i in range(16):
            t = i / 15.0
            px = bx + spread_x * (t ** 1.08)
            py = by + spread_y * t
            pz = bz + 0.048 * math.sin(t * math.pi * 0.85) * (1.0 - t * 0.65) + 0.008
            tail_pts.append((px, py, pz))
        add_oriented_ribbon(bm, tail_pts, lambda i, n, p, tg: (-tg.y, tg.x, 0.0), width=0.118, thick=0.010)

    # Plump satin center knot
    ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    for v in ret["verts"]:
        v.co.x = bx + v.co.x * 0.072
        v.co.y = by + v.co.y * 0.068
        v.co.z = bz + 0.048 + v.co.z * 0.046

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Box_Ribbon")
    bm.to_mesh(mesh); bm.free()
    ribbon = bpy.data.objects.new("Box_Ribbon", mesh)
    finish_mesh(ribbon, MAT["ribbon"], uv_mode="box", uv_scale=1.5)
    ribbon.location = Vector((0.0, 0.0, LID_Z))

    # Preserved shape keys ('Untie' + 'OpenTuck', explicitly zeroed at rest pose!)
    ribbon.shape_key_add(name="Basis", from_mix=False)
    untie = ribbon.shape_key_add(name="Untie", from_mix=False)
    tuck  = ribbon.shape_key_add(name="OpenTuck", from_mix=False)
    for idx, v in enumerate(ribbon.data.vertices):
        co = v.co.copy()
        if co.z > 0.014:
            co.x += (co.x - bx) * 0.22
            co.y += (co.y - by) * 0.16
            co.z += 0.05 * min(1.0, abs(co.x - bx) * 2.4)
        untie.data[idx].co = co

        ct = v.co.copy()
        if ct.z < -0.150:
            depth = (-0.150 - ct.z)
            ct.z = -0.150 - depth * 0.06
            ct.y *= 0.94
        tuck.data[idx].co = ct
    untie.value = 0.0
    tuck.value = 0.0

    return ribbon

# ---------------------------------------------------------------------------
# 10. ASSEMBLE ALL 6 STORY GROUPS (CALLING view_layer.update() BEFORE PARENTING!)
# ---------------------------------------------------------------------------
box_base = build_hollow_box_base()
card_care = build_upright_card("Card_Care", 0.56, 0.34, 0.010, MAT["card_care"], (-0.82, -0.71, 0.27), (-12, 0, 4))
bpy.context.view_layer.update()
mw_cc = card_care.matrix_world.copy()
card_care.parent = box_base
card_care.matrix_parent_inverse = box_base.matrix_world.inverted()
card_care.matrix_world = mw_cc

# Group 05: Flat folded parchment liner + Center Hero Cookie Base + Matcha (Left) + Red Velvet (Right)
cookie_hero_base = build_photo_cookie(
    "Cookie_Stack_Base", radius=0.430, height=0.130, seed=1.3,
    mat=MAT["cookie_base"], half_mode="base", crinkle_amp=0.032
)
cookie_hero_base.location = Vector((0.0, 0.0, 0.060))

liner_sheet = build_flat_parchment_sheet()

# Companion 1: Real AAA Matcha White Chocolate (Left at x = -0.82)
cookie_matcha = build_photo_cookie(
    "Cookie_Matcha", radius=0.380, height=0.295, seed=4.7,
    mat=MAT["matcha"], half_mode="full", crinkle_amp=0.056
)
cookie_matcha.location = Vector((-0.82, 0.02, 0.062))
cookie_matcha.rotation_euler = Euler((math.radians(3), math.radians(2), math.radians(8)), "XYZ")

# Companion 2: Real Red Velvet Crinkle with 3D raised cream-cheese swirl contour (Right at x = +0.82)
cookie_rv = build_photo_cookie(
    "Cookie_RedVelvet", radius=0.380, height=0.270, seed=8.2,
    mat=MAT["red_velvet"], half_mode="full", crinkle_amp=0.048, frosting_plateau=True
)
cookie_rv.location = Vector((0.82, 0.02, 0.062))
cookie_rv.rotation_euler = Euler((math.radians(3), math.radians(-2), math.radians(-6)), "XYZ")

bpy.context.view_layer.update()
for child in (liner_sheet, cookie_matcha, cookie_rv):
    mw = child.matrix_world.copy()
    child.parent = cookie_hero_base
    child.matrix_parent_inverse = cookie_hero_base.matrix_world.inverted()
    child.matrix_world = mw

# Group 04: Molten Eggless Ganache Heart
core_gooey = build_gooey_core()

# Group 03: Real Brown Butter Chocolate Chunk 100g Crown + Photo-Matched 3D Glossy Chocolate Discs
cookie_hero_top = build_photo_cookie(
    "Cookie_Hero_Top", radius=0.438, height=0.205, seed=2.4,
    mat=MAT["cookie_hero"], half_mode="top", crinkle_amp=0.052
)
cookie_discs = build_photo_matched_choc_discs("Cookie_Discs", cookie_hero_top, 0.438, MAT["choc_discs"])
cookie_discs.parent = cookie_hero_top
cookie_hero_top.location = Vector((0.0, 0.0, 0.162))

# Group 02: Pure White Rounded-Window Lid + Real Circular Window Sticker + Tucked Burgundy Lid Card
box_lid, box_win, seal_emblem, card_brand = build_window_lid()

# Group 01: Deep Burgundy Satin Ribbon & Bow
box_ribbon = build_ribbon()

bpy.context.view_layer.update()

# ---------------------------------------------------------------------------
# 11. Audit Triangle Counts, Scale, UVs, and Rest Pose Shape Keys
# ---------------------------------------------------------------------------
total_tris = 0
mesh_objs = [o for o in col.objects if o.type == "MESH"]
print("\n=== FIRST BITE PHOTO-FAITHFUL 3D ASSET AUDIT (v4) ===")
for o in mesh_objs:
    assert all(abs(s - 1.0) < 1e-4 for s in o.scale), f"Unapplied scale on {o.name}"
    assert len(o.data.uv_layers) > 0, f"Missing UVs on {o.name}"
    if o.data.shape_keys:
        for kb in o.data.shape_keys.key_blocks:
            if kb.name != "Basis":
                kb.value = 0.0
    tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    total_tris += tris
    pos = o.matrix_world.translation
    print(f"  {o.name:20s} | tris: {tris:6d} | world: ({pos.x:+.2f},{pos.y:+.2f},{pos.z:+.2f}) | mat: {o.data.materials[0].name}")
print(f"TOTAL TRIANGLES: {total_tris} (budget <= 120,000)\n")

# ---------------------------------------------------------------------------
# 12. Render Photorealistic EEVEE Previews + Transparent Poster (WITH real textures!)
# ---------------------------------------------------------------------------
scene.render.engine = "BLENDER_EEVEE"
scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Punchy"
except Exception:
    pass
scene.view_settings.exposure = 0.20

world = bpy.data.worlds.new("StudioWorld")
scene.world = world
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value = (1.0, 0.968, 0.93, 1.0)
bg.inputs["Strength"].default_value = 0.85

def add_area_light(name, loc, target, energy, size, color):
    ld = bpy.data.lights.new(name, type="AREA")
    ld.energy = energy; ld.size = size; ld.color = color
    lo = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(lo)
    lo.location = Vector(loc)
    lo.rotation_euler = (Vector(target) - lo.location).normalized().to_track_quat("-Z", "Y").to_euler()
    return lo

add_area_light("Key_Softbox", ( 3.2, -3.6, 3.8), (0, 0, 0.30), 290, 3.0, (1.0, 0.96, 0.91))
add_area_light("Fill_Cool",   (-3.6, -2.2, 2.4), (0, 0, 0.30), 110, 3.4, (0.94, 0.96, 1.0))
add_area_light("Rim_Warm",    ( 0.4,  3.6, 2.8), (0, 0, 0.30), 155, 2.6, (1.0, 0.94, 0.86))

cam_data = bpy.data.cameras.new("PreviewCam")
cam = bpy.data.objects.new("PreviewCam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam

def aim_cam(loc, target, lens=58):
    cam_data.lens = lens
    cam.location = Vector(loc)
    cam.rotation_euler = (Vector(target) - cam.location).normalized().to_track_quat("-Z", "Y").to_euler()
    bpy.context.view_layer.update()

def render_shot(filepath, res_x=960, res_y=720, transparent=False):
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.film_transparent = transparent
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    scene.render.filepath = str(filepath)
    bpy.ops.render.render(write_still=True)

# Export Draco GLB FIRST (before moving lid/cookies for preview shots, and with lightweight unembedded textures!)
# Temporarily unlink image nodes during GLB export so hero.glb stays ultra-light (~180 KB) while Three.js loads crisp external .webp!
saved_links = []
for mat in MAT.values():
    nt = mat.node_tree
    for link in list(nt.links):
        if link.from_node.type in ("TEX_IMAGE", "NORMAL_MAP"):
            saved_links.append((nt, link.from_socket, link.to_socket))
            nt.links.remove(link)

bpy.ops.object.select_all(action="DESELECT")
for o in mesh_objs:
    o.select_set(True)

bpy.ops.export_scene.gltf(
    filepath=str(OUT_GLB),
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_apply=True,
    export_texcoords=True,
    export_normals=True,
    export_materials="EXPORT",
    export_morph=True,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14,
    export_draco_normal_quantization=10,
    export_draco_texcoord_quantization=12,
)
print(f"EXPORTED GLB: {OUT_GLB} ({OUT_GLB.stat().st_size / 1024.0:.1f} KB, budget <= 600 KB)")

# Reconnect real-photo textures for Blender EEVEE poster & preview inspection stills!
for nt, src, dst in saved_links:
    nt.links.new(src, dst)

# 1) Closed box poster + preview
aim_cam((1.35, -4.30, 2.65), (0.0, 0.0, 0.28), lens=60)
render_shot(OUT_POSTER, res_x=1200, res_y=1000, transparent=True)
render_shot(PREVIEW_DIR / "01_closed.png", res_x=960, res_y=720, transparent=False)

# 2) Open box preview
box_ribbon.location.z = 1.65
box_lid.location = Vector((0.0, 0.68, 1.15))
box_lid.rotation_euler = Euler((math.radians(-32), 0.0, 0.0), "XYZ")
aim_cam((0.55, -3.55, 2.75), (0.0, 0.0, 0.26), lens=56)
render_shot(PREVIEW_DIR / "02_open.png", res_x=960, res_y=720, transparent=False)

# 3) Close-up of all 3 real photo-faithful cookies
box_ribbon.location.z = 3.6
box_lid.location.z = 3.6
aim_cam((0.15, -2.10, 2.15), (0.0, 0.0, 0.22), lens=58)
render_shot(PREVIEW_DIR / "03_closeup.png", res_x=960, res_y=720, transparent=False)

print("V4 PHOTO-FAITHFUL PREVIEWS + POSTER COMPLETE.")
