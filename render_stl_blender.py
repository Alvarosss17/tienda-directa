#!/usr/bin/env python
# Script de Blender para renderizar videos de 10s de modelos STL (uno a la vez).
# Lee el STL binario directamente (no necesita addons de Blender).
# Uso: blender --background --python render_stl_blender.py -- <stl> <salida>

import bpy
import os
import sys
import struct


def leer_stl_binario(ruta):
    """Lee un STL binario y devuelve lista de triángulos (cada uno: 3 vértices de 3 floats)."""
    triangulos = []
    with open(ruta, 'rb') as f:
        f.read(80)  # header
        (n,) = struct.unpack('<I', f.read(4))
        for _ in range(n):
            datos = f.read(48)  # 12 floats = 48 bytes
            if len(datos) < 48:
                break
            vals = struct.unpack('<12f', datos)
            v1 = vals[3:6]
            v2 = vals[6:9]
            v3 = vals[9:12]
            triangulos.append((v1, v2, v3))
            f.read(2)  # atributos
    return triangulos


def limpiar_escena():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
    bpy.ops.outliner.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)


def configurar_mundo():
    world = bpy.data.worlds.new("WorldRender")
    bpy.context.scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.05, 0.05, 0.06, 1.0)
        bg.inputs[1].default_value = 1.0


def configurar_camara():
    bpy.ops.object.camera_add(location=(6, -6, 4))
    cam = bpy.context.object
    cam.rotation_euler = (1.15, 0, 0.85)
    bpy.context.scene.camera = cam
    return cam


def configurar_luces():
    bpy.ops.object.light_add(type='SUN', location=(6, 6, 10))
    sol = bpy.context.object
    sol.data.energy = 4
    sol.rotation_euler = (0.8, 0.4, 0.2)

    bpy.ops.object.light_add(type='AREA', location=(-6, -4, 5))
    relleno = bpy.context.object
    relleno.data.energy = 80
    relleno.data.size = 12


def importar_y_preparar(ruta_stl):
    triangulos = leer_stl_binario(ruta_stl)
    if not triangulos:
        raise RuntimeError(f"STL vacío o inválido: {ruta_stl}")

    verts = []
    faces = []
    for v1, v2, v3 in triangulos:
        base = len(verts)
        verts.extend([v1, v2, v3])
        faces.append((base, base + 1, base + 2))

    mesh = bpy.data.meshes.new("STLMesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()

    obj = bpy.data.objects.new("STLModel", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj

    bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='BOUNDS')
    obj.location = (0, 0, 0)

    d = obj.dimensions
    maximo = max(d.x, d.y, d.z)
    if maximo > 0:
        s = 2.0 / maximo
        obj.scale = (s, s, s)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        obj.location = (0, 0, 0)

    return obj


SEGUNDOS = 10
RES_X = 1280
RES_Y = 720


def configurar_render(ruta_salida):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = RES_X
    scene.render.resolution_y = RES_Y
    scene.render.fps = 30
    scene.frame_end = 30 * SEGUNDOS
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = ruta_salida.replace('.mp4', '_frame_')


def agregar_material(obj, color=(0.85, 0.15, 0.15, 1.0)):
    """Asigna un material coloreado al objeto. color es RGBA (0-1)."""
    mat = bpy.data.materials.new(name="STLColor")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Roughness"].default_value = 0.6
        bsdf.inputs["Metallic"].default_value = 0.2
    obj.data.materials.append(mat)


def animar_rotacion(obj, frames_totales):
    obj.rotation_euler = (0, 0, 0)
    obj.keyframe_insert(data_path="rotation_euler", frame=1)
    obj.rotation_euler = (0, 0, 6.283185307)
    obj.keyframe_insert(data_path="rotation_euler", frame=frames_totales)


def main():
    base = r"C:\Users\Alvaro\Downloads\STL TRANSPORTE"

    # Un solo STL a la vez para no saturar memoria
    pares = []
    if len(sys.argv) > 1:
        args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
        if len(args) >= 2:
            pares = [(args[0], args[1])]
    else:
        # Por defecto: TREN.stl (cambia el nombre para renderizar otro)
        pares = [(os.path.join(base, "TREN.stl"), os.path.join(base, "TREN_10s.mp4"))]

    for stl, salida in pares:
        if not os.path.exists(stl):
            print(f"[SKIP] No encontrado: {stl}")
            continue
        print(f"[RENDER] {stl} -> {salida}")
        limpiar_escena()
        configurar_mundo()
        configurar_camara()
        configurar_luces()
        obj = importar_y_preparar(stl)
        agregar_material(obj, color=(0.85, 0.15, 0.15, 1.0))  # rojo tren; cambia aquí el RGBA
        configurar_render(salida)
        animar_rotacion(obj, bpy.context.scene.frame_end)
        bpy.ops.render.render(animation=True)
        print(f"[OK] {salida}")


if __name__ == "__main__":
    main()
