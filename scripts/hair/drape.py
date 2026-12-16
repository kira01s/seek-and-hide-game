# ce au in comun frizurile lungi (long.py, sidepart.py): parul care trece de umeri se asaza peste corp, cum ar cadea:
# suvitele din fata pe piept, cele din spate pe spate, si atarna drept de unde nu mai ating corpul (nu se lipesc sub
# sani sau in scobitura spatelui); greutatile, ca sa se miste cu capul sus si cu trunchiul jos
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree


def ramp(x, a, b):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def body_tree(body, smooth=4, inflate=0.003):
    # corpul putin netezit (fara santurile dintre muschi, unde parul s-ar agata) si umflat cat s-a strans
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bm.transform(body.matrix_world)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    for _ in range(smooth):
        bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * inflate
    bm.normal_update()
    tree = BVHTree.FromBMesh(bm)
    bm.free()
    return tree


# punctele hainelor, cu oasele de care tin: parul de pe piept ia oasele hainei de sub el (altfel, cand umerii se misca
# in animatie, haina tinuta mai mult de clavicula si parul tinut de coloana se despart, si parul intra sub haina)
SAMPLES = []


def garment_trees(paths):
    # hainele peste care sta parul (cele mai voluminoase: hanoracul, geaca, tricoul), din fisierele lor, in poza de baza
    import bpy
    trees = []
    for path in paths:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=path)
        new = [o for o in bpy.data.objects if o not in before]
        for o in new:
            if o.type == "MESH":
                bm = bmesh.new()
                bm.from_mesh(o.data)
                bm.transform(o.matrix_world)
                trees.append(BVHTree.FromBMesh(bm))
                bm.free()
                names = {g.index: g.name for g in o.vertex_groups}
                for v in o.data.vertices:
                    SAMPLES.append((o.matrix_world @ v.co, {names[g.group]: g.weight for g in v.groups if g.weight > 0.001}))
        for o in new:
            bpy.data.objects.remove(o, do_unlink=True)
    return trees


class Drape:
    # fata (front=True) sau spatele corpului, vazut dinspre fata / dinspre spate: unde ar ajunge o raza trasa drept
    # inainte-inapoi la inaltimea z. Parul de la (x, z) nu poate fi in spatele suprafetei de la nicio inaltime dintre
    # umar si el (cade drept de unde se desprinde)
    def __init__(self, tree, top, clear=0.006):
        # tree: corpul, sau o lista (corpul si hainele: conteaza suprafata cea mai din fata / din spate)
        self.trees = tree if isinstance(tree, list) else [tree]
        self.top, self.clear = top, clear
        self.cache = {}

    def surface(self, x, z, front):
        key = (round(x, 3), round(z, 3), front)
        if key not in self.cache:
            y0 = -0.6 if front else 0.6
            best = None
            for tree in self.trees:
                hit = tree.ray_cast(Vector((x, y0, z)), Vector((0, 1 if front else -1, 0)), 1.2)[0]
                if hit is not None and (best is None or (hit.y < best if front else hit.y > best)):
                    best = hit.y
            self.cache[key] = best
        return self.cache[key]

    def limit(self, x, z, front):
        # cel mai in fata (front) / cel mai in spate punct al corpului intre z si varful zonei
        best = None
        zz = z
        while zz <= self.top:
            s = self.surface(x, zz, front)
            if s is not None:
                s = s - self.clear if front else s + self.clear
                best = s if best is None else (min(best, s) if front else max(best, s))
            zz += 0.005
        return best

    def apply(self, co, front):
        if co.z > self.top:
            return co
        lim = self.limit(co.x, co.z, front)
        if lim is None:
            return co
        if front and co.y > lim:
            co = Vector((co.x, lim, co.z))
        elif not front and co.y < lim:
            co = Vector((co.x, lim, co.z))
        return co

    def apply_layered(self, co, front, inner, gap=0.003):
        # ca apply, pentru suvitele cu grosime: punct cu punct, fata si spatele suvitei s-ar opri la aceeasi distanta
        # de corp, una peste alta, iar fata dinauntru (intoarsa spre corp, intunecata) ar iesi pe alocuri in fata:
        # pete negre, si suvita pare ca intra sub haina. Fata dinauntru (inner) se opreste putin mai aproape de corp
        if inner:
            lim = self.limit(co.x, co.z, front) if co.z <= self.top else None
            if lim is not None:
                lim += gap if front else -gap
                if front and co.y > lim or not front and co.y < lim:
                    return Vector((co.x, lim, co.z))
            return co
        return self.apply(co, front)


def body_weights(ob, body, groups_ok, head_from, head_full):
    # sus (de la urechi in sus) parul tine de cap; mai jos, treptat, de oasele trunchiului de sub el (gat, spate,
    # clavicule; nu de brate: parul nu se misca cu bratul). Nu de la barbie: cand capul se apleaca, ce e sub el (langa
    # gat) s-ar duce inapoi, sub bretele / sub guler
    names = {g.index: g.name for g in body.vertex_groups}
    pts = [(body.matrix_world @ v.co, {names[g.group]: g.weight for g in v.groups if g.weight > 0.001}) for v in body.data.vertices]
    kd = KDTree(len(pts))
    for i, (co, _) in enumerate(pts):
        kd.insert(co, i)
    kd.balance()
    # langa haina peste care s-a asezat (vezi SAMPLES), parul ia doar oasele ei: se misca exact ca ea
    gkd = KDTree(max(1, len(SAMPLES)))
    for i, (co, _) in enumerate(SAMPLES):
        gkd.insert(co, i)
    gkd.balance()
    vg = {g.name: g for g in ob.vertex_groups}

    def group(n):
        if n not in vg:
            vg[n] = ob.vertex_groups.new(name=n)
        return vg[n]

    for v in ob.data.vertices:
        co = ob.matrix_world @ v.co
        h = ramp(co.z, head_from, head_full)
        acc = {}
        near = gkd.find_n(co, 6) if SAMPLES else []
        src, found = (SAMPLES, near) if near and near[0][2] < 0.04 else (pts, kd.find_n(co, 6))
        for c, i, d in found:
            w = 1.0 / (d + 0.004) ** 2
            for n, gw in src[i][1].items():
                # ce tine de oasele nepermise (bratele: pe umeri, hainele tin mai ales de ele) trece pe spate, nu se
                # imparte intre celelalte: altfel parul de pe umar ramanea legat doar de clavicula, care urca la
                # ghemuit si il ridica in tepi deasupra capului
                acc[n if n in groups_ok else "spine_03"] = acc.get(n if n in groups_ok else "spine_03", 0) + gw * w
        tot = sum(acc.values())
        if tot <= 0:
            acc, tot = {"spine_03": 1.0}, 1.0
        for g in list(ob.vertex_groups):
            g.remove([v.index])
        if h > 0:
            group("Head").add([v.index], h, "REPLACE")
        for n, x in acc.items():
            w = (1 - h) * x / tot
            if w > 0.001:
                group(n).add([v.index], w, "ADD")
