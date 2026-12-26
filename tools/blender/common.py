"""Shared helpers for the headless Blender asset scripts."""
import math
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color=(0.8, 0.8, 0.8), rough=0.8, metal=0.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


def mesh_object(name, verts, faces, uvs=None, mat=None, face_mats=None, mats=None, smooth=True):
    """uvs is per-vertex (Blender convention, v up)."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(map(int, f)) for f in faces])
    if mats:
        for m in mats:
            me.materials.append(m)
        if face_mats is not None:
            me.polygons.foreach_set("material_index", list(map(int, face_mats)))
    elif mat:
        me.materials.append(mat)
    if uvs is not None:
        layer = me.uv_layers.new(name="UVMap")
        li = np.empty(len(me.loops), dtype=np.int32)
        me.loops.foreach_get("vertex_index", li)
        layer.data.foreach_set("uv", np.asarray(uvs, dtype=np.float32)[li].ravel())
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def hemisphere_dirs(n):
    pts = []
    for i in range(n):
        z = (i + 0.5) / n
        r = math.sqrt(1 - z * z)
        a = i * 2.399963
        pts.append((r * math.cos(a), r * math.sin(a), z))
    return pts


def bake_ao(ob, samples=40, dist=0.25, floor=0.35, gamma=1.0):
    """Ray-cast ambient occlusion into a vertex colour layer that glTF exports as COLOR_0."""
    me = ob.data
    vs = [v.co.copy() for v in me.vertices]
    bvh = BVHTree.FromPolygons(vs, [tuple(p.vertices) for p in me.polygons])
    dirs = hemisphere_dirs(samples)
    out = np.ones(len(vs))
    for i, v in enumerate(me.vertices):
        n = v.normal
        if n.length < 1e-6:
            continue
        t = n.orthogonal().normalized()
        b = n.cross(t)
        o = v.co + n * 0.0025
        hit = 0.0
        for d in dirs:
            w = t * d[0] + b * d[1] + n * d[2]
            loc, _, _, ds = bvh.ray_cast(o, w, dist)
            if loc is not None:
                hit += 1 - 0.6 * ds / dist
        out[i] = 1 - hit / samples
    out = floor + (1 - floor) * np.clip(out, 0, 1) ** gamma
    layer = me.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
    cols = np.ones((len(vs), 4), dtype=np.float32)
    cols[:, :3] = out[:, None]
    layer.data.foreach_set("color", cols.ravel())
    me.color_attributes.active_color = layer
    return out


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    o.data.name = name
    return o


def duplicate_decimated(ob, name, ratio):
    d = ob.copy()
    d.data = ob.data.copy()
    d.name = name
    bpy.context.scene.collection.objects.link(d)
    bpy.context.view_layer.objects.active = d
    m = d.modifiers.new("dec", "DECIMATE")
    m.ratio = ratio
    bpy.ops.object.select_all(action="DESELECT")
    d.select_set(True)
    bpy.ops.object.modifier_apply(modifier="dec")
    d.data.validate()
    d.data.name = name
    return d


def export(path, objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True,
        export_vertex_color="ACTIVE", export_all_vertex_colors=False,
        export_materials="EXPORT", export_animations=False, export_yup=True,
        export_apply=False,
    )


def tube(path, r, sides=8, closed=False):
    """Sweep a circle along a polyline. Returns verts, faces."""
    P = [Vector(p) for p in path]
    n = len(P)
    verts, faces = [], []
    prev = None
    for i, p in enumerate(P):
        a = P[(i - 1) % n] if (closed or i > 0) else P[i]
        b = P[(i + 1) % n] if (closed or i < n - 1) else P[i]
        t = (b - a).normalized()
        u = t.orthogonal().normalized() if prev is None else (prev - t * prev.dot(t)).normalized()
        prev = u
        w = t.cross(u)
        rr = r(i / (n - 1)) if callable(r) else r
        for k in range(sides):
            an = 2 * math.pi * k / sides
            verts.append(p + u * math.cos(an) * rr + w * math.sin(an) * rr)
    segs = n if closed else n - 1
    for i in range(segs):
        for k in range(sides):
            a = i * sides + k
            b = i * sides + (k + 1) % sides
            c = ((i + 1) % n) * sides + (k + 1) % sides
            d = ((i + 1) % n) * sides + k
            faces.append((a, b, c, d))
    if not closed:
        faces.append(tuple(reversed(range(sides))))
        faces.append(tuple(range((n - 1) * sides, n * sides)))
    return [tuple(v) for v in verts], faces


def bezier(p0, p1, p2, p3, n):
    out = []
    for i in range(n + 1):
        t = i / n
        k = 1 - t
        out.append(tuple(k**3 * a + 3 * k * k * t * b + 3 * k * t * t * c + t**3 * d for a, b, c, d in zip(p0, p1, p2, p3)))
    return out
