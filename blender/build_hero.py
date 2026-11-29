r"""
First Bite (@firstbite.np) — Flagship 3D Patisserie Cookie Box & 100g Gooey Cookie Stack (v2 Refined)
Headless Blender 5.2.2 LTS sculpt, UV unwrap, material setup, Draco GLB export & EEVEE previews.
"""
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ROOT = Path(r"c:\Users\cloud\OneDrive\Desktop\Hybrid_Second_Brain\clients website\firstbite-np")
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
# 2. Deterministic multi-octave organic noise (baked cookie crinkles & cracks)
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

def ridged(x, y, z=0.0, octaves=3):
    val, amp, freq = 0.0, 0.5, 1.0
    for _ in range(octaves):
        n = 1.0 - abs(smooth_noise(x * freq, y * freq, z * freq) * 2.0 - 1.0)
        val += amp * (n * n)
        freq *= 2.15
        amp *= 0.46
    return val

def crinkle_fissure(x, y, z=0.0):
    """Sharp sunken bakery crack valleys using domain-warped inverted ridge noise."""
    wx = x + 0.32 * fbm(x * 1.9 + 3.1, y * 1.9 - 1.7, z, 2)
    wy = y + 0.32 * fbm(x * 1.9 - 2.4, y * 1.9 + 4.3, z, 2)
    n1 = abs(smooth_noise(wx * 4.8, wy * 4.8, z * 3.0) * 2.0 - 1.0)
    n2 = abs(smooth_noise(wx * 9.6 + 5.1, wy * 9.6 - 2.9, z * 4.0) * 2.0 - 1.0)
    # Sharp V-shaped fissure when noise crosses zero
    c1 = max(0.0, 1.0 - n1 * 4.5) ** 2.2
    c2 = max(0.0, 1.0 - n2 * 4.0) ** 2.0
    return -(c1 * 0.72 + c2 * 0.36)

# ---------------------------------------------------------------------------
# 3. Materials (Calibrated rich linear colors for AgX & Three.js JS Contract)
# ---------------------------------------------------------------------------
def make_mat(name, base_color, roughness=0.5, metallic=0.0, coat=0.0, coat_rough=0.15,
             sheen=0.0, alpha=1.0):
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
    if alpha < 0.99 and hasattr(mat, "surface_render_method"):
        mat.surface_render_method = "BLENDED"
    return mat

MAT = {
    "box_ivory":   make_mat("Mat_Box_Ivory",       (0.93,  0.88,  0.80),  roughness=0.78, sheen=0.08),
    "trim_burg":   make_mat("Mat_Trim_Burgundy",   (0.24,  0.015, 0.042), roughness=0.42, coat=0.18),
    "window":      make_mat("Mat_Window_Clear",    (0.97,  0.99,  1.00),  roughness=0.05, coat=0.92, alpha=0.14),
    "ribbon":      make_mat("Mat_Ribbon_Burgundy", (0.26,  0.014, 0.040), roughness=0.30, sheen=0.45, coat=0.28),
    "gold_foil":   make_mat("Mat_Gold_Foil",       (0.84,  0.64,  0.26),  roughness=0.24, metallic=0.92),
    "cookie_hero": make_mat("Mat_Cookie_Hero",     (0.56,  0.30,  0.12),  roughness=0.80),
    "cookie_base": make_mat("Mat_Cookie_Base",     (0.46,  0.23,  0.09),  roughness=0.84),
    "choc_discs":  make_mat("Mat_Choc_Discs",      (0.065, 0.024, 0.012), roughness=0.18, coat=0.80, coat_rough=0.12),
    "gooey_core":  make_mat("Mat_Gooey_Core",      (0.075, 0.022, 0.010), roughness=0.14, coat=0.95, coat_rough=0.07),
    "matcha":      make_mat("Mat_Cookie_Matcha",   (0.26,  0.42,  0.095), roughness=0.78),
    "white_choc":  make_mat("Mat_White_Choc",      (0.95,  0.88,  0.72),  roughness=0.26, coat=0.50),
    "red_velvet":  make_mat("Mat_Cookie_RedVelvet",(0.28,  0.026, 0.048), roughness=0.80),
    "frosting":    make_mat("Mat_Cream_Frosting",  (0.98,  0.94,  0.87),  roughness=0.32, sheen=0.15, coat=0.22),
    "parchment":   make_mat("Mat_Parchment",       (0.95,  0.88,  0.76),  roughness=0.86, sheen=0.10),
    "card_burg":   make_mat("Mat_Card_Burgundy",   (0.26,  0.018, 0.048), roughness=0.54),
    "card_care":   make_mat("Mat_Card_Care",       (0.96,  0.91,  0.83),  roughness=0.72),
}

# ---------------------------------------------------------------------------
# 4. Helpers: Smooth, Clean Box/Planar UVs, Bevel
# ---------------------------------------------------------------------------
def finish_mesh(obj, mat, uv_mode="box", uv_scale=1.0):
    col.objects.link(obj)
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    uv_layer = bm.loops.layers.uv.verify()

    if uv_mode == "planar_xy":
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

def apply_bevel(obj, width=0.015, segments=3, angle_deg=35.0):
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
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()

# ---------------------------------------------------------------------------
# 5. BUILD 06 — Sleek Hollow Ivory Patisserie Tray (`Box_Base`) + Cards
# ---------------------------------------------------------------------------
BOX_W, BOX_D, BOX_H = 2.54, 1.66, 0.46  # sleek pastry box height so 100g cookies sit proudly at window height!

def build_hollow_box_base():
    W, D, H = BOX_W, BOX_D, BOX_H
    T, F = 0.052, 0.050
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
    finish_mesh(obj, MAT["box_ivory"], uv_mode="box", uv_scale=0.6)
    apply_bevel(obj, width=0.015, segments=3, angle_deg=35.0)
    return obj

def build_card(name, w, h, thick, mat, loc, rot_deg):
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
    apply_bevel(obj, width=min(thick * 0.35, 0.004), segments=2, angle_deg=30.0)
    # Clean planar front-facing UVs (X -> u, Z -> v) for painted CanvasTexture artwork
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
# 6. BUILD 05 — Fluted Parchment Liners & Rugged Artisanal 100g Cookies
# ---------------------------------------------------------------------------
def build_parchment_liner(name, center_xy, radius=0.40, height=0.115):
    bm = bmesh.new()
    segs = 72
    rings = 6
    ring_verts = []
    v_center = bm.verts.new((0.0, 0.0, 0.0))
    for r_idx in range(1, rings + 1):
        t = r_idx / rings
        verts = []
        for s in range(segs):
            ang = (s / segs) * math.tau
            flute = math.sin(ang * 24.0) * 0.013 * (t ** 1.25)
            if r_idx <= 2:
                rad = radius * 0.80 * (r_idx / 2.0)
                z = 0.002 * r_idx
            else:
                wt = (r_idx - 2) / (rings - 2)
                rad = radius * (0.80 + 0.24 * wt) + flute
                z = height * wt
            verts.append(bm.verts.new((math.cos(ang) * rad, math.sin(ang) * rad, z)))
        ring_verts.append(verts)

    for s in range(segs):
        s2 = (s + 1) % segs
        bm.faces.new([v_center, ring_verts[0][s], ring_verts[0][s2]])
    for r_idx in range(len(ring_verts) - 1):
        r0, r1 = ring_verts[r_idx], ring_verts[r_idx + 1]
        for s in range(segs):
            s2 = (s + 1) % segs
            bm.faces.new([r0[s], r1[s], r1[s2], r0[s2]])

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    finish_mesh(obj, MAT["parchment"], uv_mode="planar_xy")
    mod = obj.modifiers.new("Solidify", "SOLIDIFY")
    mod.thickness = 0.005
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.select_set(False)
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.location = Vector((center_xy[0], center_xy[1], 0.056))
    return obj

def build_sculpted_cookie_dome(name, radius, height, seed, mat, half_mode="full", crinkle_amp=0.088):
    """
    Photorealistic high-resolution New York-style 100g bakery cookie sculpt with chunky
    hand-scooped dough peaks, sharp sunken baked crinkle fissures, irregular scalloped
    caramelized outer foot/skirt, and organic surface relief.
    """
    bm = bmesh.new()
    segs = 96
    if half_mode == "full":
        z_layers = [(i / 26.0) for i in range(1, 26)]
    elif half_mode == "base":
        z_layers = [(i / 15.0) for i in range(1, 15)]
    else:  # 'top'
        z_layers = [(i / 22.0) for i in range(1, 22)]

    def edge_mod(ang):
        n1 = fbm(math.cos(ang) * 2.3 + seed, math.sin(ang) * 2.3 - seed, seed, 3)
        n2 = fbm(math.cos(ang) * 5.6 - seed, math.sin(ang) * 5.6 + seed, seed * 0.5, 3)
        n3 = math.sin(ang * 11.0 + seed * 3.0) * 0.012
        return 1.0 + 0.078 * n1 + 0.036 * n2 + n3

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
                    # Authentic baked bakery skirt/foot bulge around lower perimeter
                    r = radius * em * (1.00 + 0.055 * math.sin(lt * math.pi))
                    z = height * (0.06 + 0.40 * lt)
                else:
                    lt = (t - 0.44) / 0.56
                    r = radius * em * (math.cos(lt * math.pi * 0.488) ** 0.88)
                    z = height * (0.46 + 0.54 * (math.sin(lt * math.pi * 0.5) ** 0.72))
            elif half_mode == "base":
                if t < 0.26:
                    lt = t / 0.26
                    r = radius * em * (0.15 + 0.85 * math.sin(lt * math.pi * 0.5))
                    z = height * 0.06 * lt
                elif t < 0.72:
                    lt = (t - 0.26) / 0.46
                    r = radius * em * (1.00 + 0.05 * math.sin(lt * math.pi))
                    z = height * (0.06 + 0.84 * lt)
                else:
                    lt = (t - 0.72) / 0.28
                    r = radius * em * (0.96 * (1.0 - lt * 0.88))
                    z = height * (0.90 + 0.08 * math.cos(lt * math.pi * 0.5) - 0.16 * lt)
            else:  # 'top' crown
                if t < 0.16:
                    lt = t / 0.16
                    r = radius * em * (0.14 + 0.87 * lt)
                    z = height * (0.08 * (1.0 - lt))
                elif t < 0.38:
                    lt = (t - 0.16) / 0.22
                    r = radius * em * (1.01 + 0.05 * math.sin(lt * math.pi))
                    z = height * (0.0 + 0.36 * lt)
                else:
                    lt = (t - 0.38) / 0.62
                    r = radius * em * (math.cos(lt * math.pi * 0.488) ** 0.88)
                    z = height * (0.36 + 0.64 * (math.sin(lt * math.pi * 0.5) ** 0.72))

            x = math.cos(ang) * r
            y = math.sin(ang) * r

            # Multi-scale authentic NY-style bakery dough sculpt:
            # chunky hand-scooped mounds + sharp V-shaped bake cracks + fine baked crumb texture
            is_sculpt = (half_mode == "full" and t > 0.24) or (half_mode == "top" and t > 0.18) or (half_mode == "base" and 0.22 < t < 0.76)
            if is_sculpt:
                # 1) Bold hand-scooped dough peaks (Levain / NY cookie silhouette!)
                mounds = fbm(x * 5.2 + seed, y * 5.2 - seed, z * 4.2 + seed, 4)
                # 2) Sharp sunken crinkle fissures & oven-expansion cracks
                fissures = crinkle_fissure(x * 1.15 + seed * 0.7, y * 1.15 - seed * 0.5, z + seed * 0.2)
                # 3) Ridged puff crests between cracks
                puffs = (ridged(x * 8.4 - seed * 1.3, y * 8.4 + seed * 1.1, z * 5.0, 3) - 0.42)
                # 4) Fine grainy cookie crumb micro-relief
                fine = fbm(x * 20.0 + seed * 2.1, y * 20.0 - seed * 0.7, z * 12.0, 2)

                blend = 1.0
                if half_mode == "full":
                    blend = min(1.0, (t - 0.24) / 0.20)
                elif half_mode == "top":
                    blend = min(1.0, (t - 0.18) / 0.18)
                else:
                    blend = math.sin(max(0.0, (t - 0.22) / 0.54) * math.pi)

                dz = (mounds * 0.62 + fissures * 0.52 + puffs * 0.42 + fine * 0.18) * crinkle_amp * blend
                dr = (mounds * 0.46 + puffs * 0.22 + fine * 0.15) * crinkle_amp * blend
                z += dz
                if r > 0.04:
                    x += (x / r) * dr
                    y += (y / r) * dr

            ring.append(bm.verts.new((x, y, z)))
        vert_rings.append(ring)

    top_n = (fbm(seed, -seed, height * 4.5 + seed, 3) * 0.55) * crinkle_amp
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
    finish_mesh(obj, mat, uv_mode="planar_xy")
    return obj

def build_choc_discs(name, cookie_obj, specs, mat, height_offset=-0.008, angular=False):
    """Build melted glossy chocolate discs (or chunky white choc pieces) nestled onto the cookie dome."""
    bm = bmesh.new()
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = cookie_obj.evaluated_get(depsgraph)

    for idx, (dist, ang_deg, sx, sy, sz) in enumerate(specs):
        ang = math.radians(ang_deg)
        px, py = math.cos(ang) * dist, math.sin(ang) * dist
        hit, loc, norm, _ = eval_obj.ray_cast(Vector((px, py, 2.0)), Vector((0.0, 0.0, -1.0)))
        if not hit:
            loc, norm = Vector((px, py, 0.22)), Vector((0.0, 0.0, 1.0))

        ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
        verts = ret["verts"]
        rot_m = Vector((0.0, 0.0, 1.0)).rotation_difference(norm.normalized()).to_matrix().to_4x4()
        spin = Matrix.Rotation(math.radians(idx * 47.0), 4, "Z")
        for v in verts:
            if angular:
                # Chunky hand-chopped white chocolate cube-like pebble
                v.co.x = math.copysign(abs(v.co.x) ** 0.72, v.co.x) * sx
                v.co.y = math.copysign(abs(v.co.y) ** 0.72, v.co.y) * sy
                v.co.z = math.copysign(abs(v.co.z) ** 0.78, v.co.z) * sz
            else:
                # Melted Belgian couverture puddle disc
                v.co.x *= sx * (1.0 + 0.11 * math.sin(v.co.y * 4.5 + idx))
                v.co.y *= sy * (1.0 + 0.11 * math.cos(v.co.x * 4.5 - idx))
                v.co.z *= sz
            v.co = (rot_m @ (spin @ v.co)) + loc + norm.normalized() * height_offset

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    finish_mesh(obj, mat, uv_mode="box", uv_scale=2.0)
    return obj

def build_frosting_swirl(name, cookie_obj, mat):
    """Generous piped cream-cheese frosting swirl for the Red Velvet Crinkle cookie."""
    bm = bmesh.new()
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = cookie_obj.evaluated_get(depsgraph)

    steps = 84
    prof_segs = 14
    rings = []
    for i in range(steps):
        t = i / (steps - 1)
        ang = t * math.tau * 2.45
        r_sp = 0.24 * (1.0 - t * 0.90)
        cx, cy = math.cos(ang) * r_sp, math.sin(ang) * r_sp
        hit, loc, _, _ = eval_obj.ray_cast(Vector((cx, cy, 2.0)), Vector((0.0, 0.0, -1.0)))
        cz = (loc.z if hit else 0.24) + 0.012 + 0.042 * (t ** 1.35)
        tube_r = 0.048 * math.sin(min(1.0, t * 8.0) * math.pi * 0.5) * (1.0 - 0.52 * (t ** 2))
        tang = Vector((-math.sin(ang), math.cos(ang), 0.10)).normalized()
        side = tang.cross(Vector((0.0, 0.0, 1.0))).normalized()
        up2 = side.cross(tang).normalized()
        ring = []
        for p in range(prof_segs):
            pa = (p / prof_segs) * math.tau
            flute = 1.0 + 0.14 * math.sin(pa * 6.0)
            pt = Vector((cx, cy, cz)) + side * math.cos(pa) * tube_r * flute + up2 * math.sin(pa) * tube_r * 0.72 * flute
            ring.append(bm.verts.new(pt))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for p in range(prof_segs):
            p2 = (p + 1) % prof_segs
            bm.faces.new([r0[p], r0[p2], r1[p2], r1[p]])
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    finish_mesh(obj, mat, uv_mode="planar_xy")
    return obj

# ---------------------------------------------------------------------------
# 7. BUILD 04 — Molten Eggless Ganache Heart (`Core_Gooey`)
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
                # Smooth domed plateau near center (eliminates specular pinwheel pole!)
                z = thick * (0.32 + 0.68 * (math.sin(lt * math.pi * 0.5) ** 0.82)) + ripple
            ring.append(bm.verts.new((math.cos(ang) * r, math.sin(ang) * r, z)))
        vert_rings.append(ring)

    # Flat smooth inner n-gon cap instead of sharp cone vertex (zero shading pinch!)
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
    obj.location = Vector((0.0, 0.0, 0.190))
    return obj

# ---------------------------------------------------------------------------
# 8. BUILD 02 — Ivory Patisserie Window Lid (`Box_Lid`, `Box_Trim`, `Box_Window`)
# ---------------------------------------------------------------------------
LID_Z = BOX_H + 0.055  # 0.515

def build_window_lid():
    W, D = BOX_W + 0.08, BOX_D + 0.08  # 2.62 x 1.74
    skirt_h, top_t, wall_t = 0.165, 0.042, 0.036
    # Wide panoramic window centered slightly right of the burgundy ribbon!
    win_cx = 0.15
    win_w, win_d = 1.76, 1.06

    hx, hy = W / 2.0, D / 2.0
    ix, iy = hx - wall_t, hy - wall_t
    wx0, wx1 = win_cx - win_w / 2.0, win_cx + win_w / 2.0
    wy0, wy1 = -win_d / 2.0, win_d / 2.0

    bm = bmesh.new()
    o_top = [bm.verts.new((x, y, 0.0))      for x, y in [(-hx,-hy),(hx,-hy),(hx,hy),(-hx,hy)]]
    o_bot = [bm.verts.new((x, y, -skirt_h)) for x, y in [(-hx,-hy),(hx,-hy),(hx,hy),(-hx,hy)]]
    i_bot = [bm.verts.new((x, y, -skirt_h)) for x, y in [(-ix,-iy),(ix,-iy),(ix,iy),(-ix,iy)]]
    i_top = [bm.verts.new((x, y, -top_t))   for x, y in [(-ix,-iy),(ix,-iy),(ix,iy),(-ix,iy)]]
    w_top = [bm.verts.new((x, y, 0.0))      for x, y in [(wx0,wy0),(wx1,wy0),(wx1,wy1),(wx0,wy1)]]
    w_bot = [bm.verts.new((x, y, -top_t))   for x, y in [(wx0,wy0),(wx1,wy0),(wx1,wy1),(wx0,wy1)]]

    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new([o_bot[i], o_bot[j], o_top[j], o_top[i]])
        bm.faces.new([i_bot[i], i_bot[j], o_bot[j], o_bot[i]])
        bm.faces.new([i_top[i], i_top[j], i_bot[j], i_bot[i]])
        bm.faces.new([o_top[i], o_top[j], w_top[j], w_top[i]])
        bm.faces.new([w_bot[i], w_bot[j], i_top[j], i_top[i]])
        bm.faces.new([w_top[i], w_top[j], w_bot[j], w_bot[i]])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Box_Lid")
    bm.to_mesh(mesh); bm.free()
    lid = bpy.data.objects.new("Box_Lid", mesh)
    finish_mesh(lid, MAT["box_ivory"], uv_mode="box", uv_scale=0.55)
    apply_bevel(lid, width=0.012, segments=3, angle_deg=35.0)
    lid.location = Vector((0.0, 0.0, LID_Z))

    # Fine burgundy trim framing the window
    bm_t = bmesh.new()
    tw = 0.022
    t_out = [bm_t.verts.new((x, y, 0.004))  for x, y in [(wx0-tw,wy0-tw),(wx1+tw,wy0-tw),(wx1+tw,wy1+tw),(wx0-tw,wy1+tw)]]
    t_in  = [bm_t.verts.new((x, y, 0.004))  for x, y in [(wx0,wy0),(wx1,wy0),(wx1,wy1),(wx0,wy1)]]
    t_ob  = [bm_t.verts.new((x, y, -0.004)) for x, y in [(wx0-tw,wy0-tw),(wx1+tw,wy0-tw),(wx1+tw,wy1+tw),(wx0-tw,wy1+tw)]]
    t_ib  = [bm_t.verts.new((x, y, -0.004)) for x, y in [(wx0,wy0),(wx1,wy0),(wx1,wy1),(wx0,wy1)]]
    for i in range(4):
        j = (i + 1) % 4
        bm_t.faces.new([t_out[i], t_out[j], t_in[j], t_in[i]])
        bm_t.faces.new([t_ob[i], t_ob[j], t_out[j], t_out[i]])
        bm_t.faces.new([t_in[i], t_in[j], t_ib[j], t_ib[i]])
    bmesh.ops.recalc_face_normals(bm_t, faces=bm_t.faces)
    mt = bpy.data.meshes.new("Box_Trim")
    bm_t.to_mesh(mt); bm_t.free()
    trim = bpy.data.objects.new("Box_Trim", mt)
    finish_mesh(trim, MAT["trim_burg"], uv_mode="box")
    trim.parent = lid

    # Crystal-clear recessed acetate pane
    bm_w = bmesh.new()
    v0 = bm_w.verts.new((wx0 - 0.015, wy0 - 0.015, -0.022))
    v1 = bm_w.verts.new((wx1 + 0.015, wy0 - 0.015, -0.022))
    v2 = bm_w.verts.new((wx1 + 0.015, wy1 + 0.015, -0.022))
    v3 = bm_w.verts.new((wx0 - 0.015, wy1 + 0.015, -0.022))
    bm_w.faces.new([v0, v1, v2, v3])
    mw = bpy.data.meshes.new("Box_Window")
    bm_w.to_mesh(mw); bm_w.free()
    win = bpy.data.objects.new("Box_Window", mw)
    finish_mesh(win, MAT["window"], uv_mode="planar_xy")
    win.parent = lid
    return lid, trim, win

# ---------------------------------------------------------------------------
# 9. BUILD 01 — Crisp Cherry-Burgundy Satin Ribbon Wrap, Lush Bow & Seal (`Box_Ribbon`)
# ---------------------------------------------------------------------------
def add_oriented_ribbon(bm, pts, width_dir_fn, width=0.145, thick=0.012):
    """Sweep a satin ribbon with explicit width axis (no twisting/flattening on vertical drops!)."""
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
        # Gram-Schmidt orthogonalize width axis against tangent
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

def build_ribbon_and_seal():
    # Authentic First Bite satin ribbon tied along the left margin of the lid (clear of window!)
    rx = -1.02
    hy_lid = (BOX_D + 0.08) / 2.0 + 0.010  # 0.880
    hy_box = BOX_D / 2.0 + 0.014           # 0.844
    z_top = 0.010                          # relative to lid top at z = LID_Z
    z_skirt = -0.172
    z_bot = -LID_Z + 0.008                 # stops cleanly at bottom of Box_Base!

    bm = bmesh.new()
    # Clean continuous ribbon band wrapping front wall -> lid skirt -> top -> back skirt -> back wall
    band_pts = [
        (rx, -hy_box, z_bot),
        (rx, -hy_box, z_skirt - 0.02),
        (rx, -hy_lid, z_skirt),
        (rx, -hy_lid, -0.015),
        (rx, -hy_lid + 0.022, z_top),
        (rx, -0.45, z_top + 0.003),
        (rx,  0.00, z_top + 0.004),
        (rx,  0.45, z_top + 0.003),
        (rx,  hy_lid - 0.022, z_top),
        (rx,  hy_lid, -0.015),
        (rx,  hy_lid, z_skirt),
        (rx,  hy_box, z_skirt - 0.02),
        (rx,  hy_box, z_bot),
    ]
    # Width always points strictly along +X so band lays completely flat on front, top, AND back!
    add_oriented_ribbon(bm, band_pts, lambda i, n, p, t: (1.0, 0.0, 0.0), width=0.145, thick=0.012)

    # Lush sculpted double-loop satin patisserie bow resting proudly on top at (rx, -0.10, z_top + 0.018)
    # Smooth parametric teardrop curve (0 -> 2*pi) with zero pinched crease at the crest!
    bx, by, bz = rx, -0.10, z_top + 0.018
    for sign in (-1.0, 1.0):
        loop_pts = []
        steps = 36
        for i in range(steps):
            t = i / (steps - 1)
            phi = t * math.tau
            # Smooth closed teardrop loop starting at knot (phi=0), arching smoothly out & up, returning to knot (phi=2*pi)
            env = 0.5 - 0.5 * math.cos(phi)  # 0 -> 1 -> 0 smoothly
            ly = sign * (0.33 * (env ** 0.72))
            lz = 0.020 + 0.145 * env + 0.042 * math.sin(phi) * (env ** 0.5)
            lx = 0.018 * math.sin(phi)
            loop_pts.append((bx + lx, by + ly, bz + max(0.012, lz)))
        add_oriented_ribbon(bm, loop_pts, lambda i, n, p, tg: (1.0, 0.0, 0.0), width=0.132, thick=0.012)

    # Two graceful draped satin ribbon tails sweeping forward-left and forward-right cleanly across the lid
    for spread_x, spread_y in ((-0.16, -0.44), (0.18, -0.40)):
        tail_pts = []
        for i in range(16):
            t = i / 15.0
            px = bx + spread_x * (t ** 1.1)
            py = by + spread_y * t
            pz = bz + 0.055 * math.sin(t * math.pi * 0.85) * (1.0 - t * 0.7) + 0.008
            tail_pts.append((px, py, pz))
        # Ribbon lies flat against lid (width perpendicular to tail in XY)
        add_oriented_ribbon(bm, tail_pts, lambda i, n, p, tg: (-tg.y, tg.x, 0.0), width=0.125, thick=0.011)

    # Plump wrapped satin center knot cushion
    ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    for v in ret["verts"]:
        v.co.x = bx + v.co.x * 0.080
        v.co.y = by + v.co.y * 0.068
        v.co.z = bz + 0.055 + v.co.z * 0.050

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Box_Ribbon")
    bm.to_mesh(mesh); bm.free()
    ribbon = bpy.data.objects.new("Box_Ribbon", mesh)
    finish_mesh(ribbon, MAT["ribbon"], uv_mode="box", uv_scale=1.5)
    ribbon.location = Vector((0.0, 0.0, LID_Z))

    # Shape keys:
    # 1) 'Untie': bow loops & tails fan open gracefully as box unties
    # 2) 'OpenTuck': lower vertical wrap straps smoothly curl up to hug the lid skirt when open (zero dangling straps!)
    ribbon.shape_key_add(name="Basis", from_mix=False)
    untie = ribbon.shape_key_add(name="Untie", from_mix=False)
    tuck  = ribbon.shape_key_add(name="OpenTuck", from_mix=False)
    for idx, v in enumerate(ribbon.data.vertices):
        co = v.co.copy()
        if co.z > 0.008:
            co.y += (co.y - by) * 0.22
            co.x += (co.x - bx) * 0.16
            co.z += 0.05 * min(1.0, abs(co.y - by) * 2.4)
        untie.data[idx].co = co

        ct = v.co.copy()
        if ct.z < -0.155:
            # Smoothly tuck dangling lower box-base straps up to hug the lid skirt underside
            depth = (-0.155 - ct.z)
            ct.z = -0.155 - depth * 0.06
            ct.y *= 0.94
        tuck.data[idx].co = ct
    # Explicitly zero all rest-pose shape keys before export
    untie.value = 0.0
    tuck.value = 0.0

    # Embossed Circular First Bite Gold & Burgundy Seal sitting cleanly on front-right corner of lid frame
    bm_s = bmesh.new()
    bmesh.ops.create_cone(
        bm_s, cap_ends=True, cap_tris=False, segments=48,
        radius1=0.135, radius2=0.130, depth=0.016
    )
    bmesh.ops.recalc_face_normals(bm_s, faces=bm_s.faces)
    ms = bpy.data.meshes.new("Seal_Emblem")
    bm_s.to_mesh(ms); bm_s.free()
    seal = bpy.data.objects.new("Seal_Emblem", ms)
    finish_mesh(seal, MAT["gold_foil"], uv_mode="planar_xy")
    seal.parent = ribbon
    seal.location = Vector((1.06, -0.68, z_top + 0.008))

    return ribbon, seal

# ---------------------------------------------------------------------------
# 10. ASSEMBLE ALL 6 STORY GROUPS (CALLING view_layer.update() BEFORE PARENTING!)
# ---------------------------------------------------------------------------
box_base = build_hollow_box_base()
# Propped First Bite Burgundy Card & Cream Care Card visible right along inner left-front wall when opened!
card_brand = build_card("Card_Brand", 0.56, 0.34, 0.012, MAT["card_burg"], (-0.82, -0.71, 0.28), (-14, 0, 5))
card_care  = build_card("Card_Care",  0.50, 0.31, 0.010, MAT["card_care"], (-0.58, -0.69, 0.26), (-11, 0, -4))
bpy.context.view_layer.update()
for c in (card_brand, card_care):
    mw = c.matrix_world.copy()
    c.parent = box_base
    c.matrix_parent_inverse = box_base.matrix_world.inverted()
    c.matrix_world = mw

# Group 05: Center Hero Cookie Base + Fluted Liners + Matcha (Left) + Red Velvet (Right)
cookie_hero_base = build_sculpted_cookie_dome(
    "Cookie_Stack_Base", radius=0.435, height=0.165, seed=1.3,
    mat=MAT["cookie_base"], half_mode="base", crinkle_amp=0.042
)
cookie_hero_base.location = Vector((0.0, 0.0, 0.068))

liner_c = build_parchment_liner("Liner_Center", ( 0.00, 0.02), radius=0.495, height=0.105)
liner_l = build_parchment_liner("Liner_Left",   (-0.80, 0.04), radius=0.425, height=0.100)
liner_r = build_parchment_liner("Liner_Right",  ( 0.80, 0.04), radius=0.425, height=0.100)

# Companion 1: AAA Matcha White Chocolate (Left at x = -0.80)
cookie_matcha = build_sculpted_cookie_dome(
    "Cookie_Matcha", radius=0.372, height=0.305, seed=4.7,
    mat=MAT["matcha"], half_mode="full", crinkle_amp=0.076
)
matcha_chunks = build_choc_discs(
    "Matcha_WhiteChoc", cookie_matcha,
    [
        (0.05,  22, 0.070, 0.056, 0.038),
        (0.17, 112, 0.064, 0.050, 0.034),
        (0.16, 224, 0.072, 0.054, 0.036),
        (0.22, 310, 0.062, 0.048, 0.032),
        (0.10, 178, 0.056, 0.046, 0.030),
        (0.24,  58, 0.054, 0.044, 0.030),
        (0.20, 272, 0.052, 0.044, 0.030),
        (0.26, 148, 0.048, 0.040, 0.026),
        (0.12, 342, 0.050, 0.042, 0.028),
    ],
    MAT["white_choc"], height_offset=-0.010, angular=True
)
matcha_chunks.parent = cookie_matcha
cookie_matcha.location = Vector((-0.80, 0.04, 0.070))
cookie_matcha.rotation_euler = Euler((math.radians(4), math.radians(3), math.radians(16)), "XYZ")

# Companion 2: Red Velvet Crinkle + Cream Cheese Rosette + Velvet Crumbs (Right at x = +0.80)
cookie_rv = build_sculpted_cookie_dome(
    "Cookie_RedVelvet", radius=0.372, height=0.295, seed=8.2,
    mat=MAT["red_velvet"], half_mode="full", crinkle_amp=0.074
)
rv_frosting = build_frosting_swirl("RedVelvet_Frosting", cookie_rv, MAT["frosting"])
rv_frosting.parent = cookie_rv
rv_crumbs = build_choc_discs(
    "RedVelvet_Crumbs", rv_frosting,
    [
        (0.04,  30, 0.022, 0.018, 0.014),
        (0.09, 135, 0.020, 0.016, 0.013),
        (0.11, 245, 0.024, 0.019, 0.014),
        (0.06, 315, 0.018, 0.015, 0.012),
        (0.14,  75, 0.020, 0.017, 0.013),
        (0.13, 195, 0.019, 0.015, 0.012),
    ],
    MAT["red_velvet"], height_offset=-0.002, angular=True
)
rv_crumbs.parent = cookie_rv
cookie_rv.location = Vector((0.80, 0.04, 0.070))
cookie_rv.rotation_euler = Euler((math.radians(4), math.radians(-3), math.radians(-14)), "XYZ")

# CRITICAL: update depsgraph so every child's matrix_world reflects its real location BEFORE parenting!
bpy.context.view_layer.update()
for child in (liner_c, liner_l, liner_r, cookie_matcha, cookie_rv):
    mw = child.matrix_world.copy()
    child.parent = cookie_hero_base
    child.matrix_parent_inverse = cookie_hero_base.matrix_world.inverted()
    child.matrix_world = mw

# Group 04: Molten Eggless Ganache Heart
core_gooey = build_gooey_core()

# Group 03: Hero 100g Crinkled Brown Butter Cookie Crown + Melted Couverture Pools & Embedded Chunks
cookie_hero_top = build_sculpted_cookie_dome(
    "Cookie_Hero_Top", radius=0.448, height=0.268, seed=2.4,
    mat=MAT["cookie_hero"], half_mode="top", crinkle_amp=0.088
)
# Mix of glossy melted couverture puddles + chunky semi-submerged chocolate blocks
cookie_discs = build_choc_discs(
    "Cookie_Discs", cookie_hero_top,
    [
        (0.06,  16, 0.104, 0.090, 0.026),
        (0.19, 108, 0.094, 0.082, 0.024),
        (0.17, 214, 0.098, 0.084, 0.025),
        (0.24, 318, 0.084, 0.074, 0.024),
        (0.27,  64, 0.078, 0.066, 0.023),
        (0.13, 160, 0.070, 0.060, 0.022),
        (0.26, 258, 0.076, 0.066, 0.023),
        (0.05, 290, 0.062, 0.054, 0.022),
        (0.31, 140, 0.058, 0.048, 0.024),
        (0.30,  18, 0.056, 0.046, 0.022),
        (0.29, 205, 0.052, 0.044, 0.022),
    ],
    MAT["choc_discs"], height_offset=-0.011, angular=False
)
cookie_discs.parent = cookie_hero_top
cookie_hero_top.location = Vector((0.0, 0.0, 0.212))

# Group 02: Ivory Window Lid
box_lid, box_trim, box_win = build_window_lid()

# Group 01: Deep Burgundy Satin Ribbon, Bow & Embossed Seal (mount Seal_Emblem cleanly on Box_Lid!)
box_ribbon, seal_emblem = build_ribbon_and_seal()
seal_emblem.parent = box_lid
seal_emblem.location = Vector((1.06, -0.68, 0.014))

bpy.context.view_layer.update()

# ---------------------------------------------------------------------------
# 11. Audit Triangle Counts, Scale, UVs, and Rest Pose Shape Keys
# ---------------------------------------------------------------------------
total_tris = 0
mesh_objs = [o for o in col.objects if o.type == "MESH"]
print("\n=== FIRST BITE 3D ASSET AUDIT (v2) ===")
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
# 12. Export Draco-Compressed glTF 2.0 Binary (`assets/3d/hero.glb`)
# ---------------------------------------------------------------------------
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

# ---------------------------------------------------------------------------
# 13. Bright Warm Daylight Studio EEVEE Previews + Transparent Hero Poster
# ---------------------------------------------------------------------------
scene.render.engine = "BLENDER_EEVEE"
scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Punchy"
except Exception:
    pass
scene.view_settings.exposure = 0.25

world = bpy.data.worlds.new("StudioWorld")
scene.world = world
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value = (1.0, 0.965, 0.92, 1.0)
bg.inputs["Strength"].default_value = 0.90

def add_area_light(name, loc, target, energy, size, color):
    ld = bpy.data.lights.new(name, type="AREA")
    ld.energy = energy
    ld.size = size
    ld.color = color
    lo = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(lo)
    lo.location = Vector(loc)
    lo.rotation_euler = (Vector(target) - lo.location).normalized().to_track_quat("-Z", "Y").to_euler()
    return lo

add_area_light("Key_Softbox", ( 3.2, -3.6, 3.6), (0, 0, 0.30), 280, 3.0, (1.0, 0.95, 0.89))
add_area_light("Fill_Blush",  (-3.6, -2.2, 2.2), (0, 0, 0.30), 115, 3.4, (1.0, 0.92, 0.94))
add_area_light("Rim_Warm",    ( 0.5,  3.5, 2.7), (0, 0, 0.30), 150, 2.6, (1.0, 0.94, 0.86))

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

# 1) Hero poster + Closed preview
aim_cam((1.55, -4.35, 2.55), (0.0, 0.0, 0.28), lens=60)
render_shot(OUT_POSTER, res_x=1200, res_y=1000, transparent=True)
render_shot(PREVIEW_DIR / "01_closed.png", res_x=960, res_y=720, transparent=False)

# 2) Open box preview
box_ribbon.location.z = 1.65
box_lid.location = Vector((0.0, 0.68, 1.15))
box_lid.rotation_euler = Euler((math.radians(-35), 0.0, 0.0), "XYZ")
aim_cam((0.85, -3.75, 2.60), (0.0, 0.0, 0.30), lens=56)
render_shot(PREVIEW_DIR / "02_open.png", res_x=960, res_y=720, transparent=False)

# 3) Close-up of all 3 cookies + molten center
box_ribbon.location.z = 3.6
box_lid.location.z = 3.6
cookie_hero_top.location.z = 0.56
aim_cam((0.40, -2.55, 1.38), (0.0, 0.0, 0.28), lens=60)
render_shot(PREVIEW_DIR / "03_closeup.png", res_x=960, res_y=720, transparent=False)

# 4) Calm vertical architectural exploded stack
box_base.location.z = -0.35
cookie_hero_base.location.z = 0.14
core_gooey.location.z = 0.72
cookie_hero_top.location.z = 1.12
box_lid.location = Vector((0.0, 0.0, 1.78))
box_lid.rotation_euler = Euler((0.0, 0.0, 0.0), "XYZ")
box_ribbon.location.z = 2.30
aim_cam((1.05, -6.30, 2.25), (0.0, 0.0, 0.98), lens=54)
render_shot(PREVIEW_DIR / "04_exploded.png", res_x=960, res_y=720, transparent=False)

print("V2 PREVIEWS + POSTER COMPLETE.")
