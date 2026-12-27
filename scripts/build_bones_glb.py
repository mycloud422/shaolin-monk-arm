#!/usr/bin/env python3
"""
Convert the 32 BodyParts3D 3.0 right-arm bone STLs (clavicle -> distal phalanges)
into a single clean indexed GLB in the exact same coordinate frame as muscles.glb.
"""
import json
import os
import struct
import numpy as np

BONES = [
    ("FMA13322", "clavicle", "Clavicle", "shoulder"),
    ("FMA13395", "scapula", "Scapula", "shoulder"),
    ("FMA23130", "humerus", "Humerus", "upper-arm"),
    ("FMA23464", "radius", "Radius", "forearm"),
    ("FMA23467", "ulna", "Ulna", "forearm"),
    ("FMA24435", "scaphoid", "Scaphoid", "wrist"),
    ("FMA24437", "lunate", "Lunate", "wrist"),
    ("FMA24439", "triquetral", "Triquetral", "wrist"),
    ("FMA24441", "pisiform", "Pisiform", "wrist"),
    ("FMA24443", "trapezium", "Trapezium", "wrist"),
    ("FMA23725", "trapezoid", "Trapezoid", "wrist"),
    ("FMA24446", "capitate", "Capitate", "wrist"),
    ("FMA24448", "hamate", "Hamate", "wrist"),
    ("FMA24464", "metacarpal-1", "1st Metacarpal (Thumb)", "hand"),
    ("FMA24466", "metacarpal-2", "2nd Metacarpal (Index)", "hand"),
    ("FMA24468", "metacarpal-3", "3rd Metacarpal (Middle)", "hand"),
    ("FMA24470", "metacarpal-4", "4th Metacarpal (Ring)", "hand"),
    ("FMA24472", "metacarpal-5", "5th Metacarpal (Little)", "hand"),
    ("FMA24450", "proximal-phalanx-1", "Proximal Phalanx (Thumb)", "hand"),
    ("FMA24451", "proximal-phalanx-2", "Proximal Phalanx (Index)", "hand"),
    ("FMA24452", "proximal-phalanx-3", "Proximal Phalanx (Middle)", "hand"),
    ("FMA24453", "proximal-phalanx-4", "Proximal Phalanx (Ring)", "hand"),
    ("FMA24454", "proximal-phalanx-5", "Proximal Phalanx (Little)", "hand"),
    ("FMA24455", "middle-phalanx-2", "Middle Phalanx (Index)", "hand"),
    ("FMA24456", "middle-phalanx-3", "Middle Phalanx (Middle)", "hand"),
    ("FMA24457", "middle-phalanx-4", "Middle Phalanx (Ring)", "hand"),
    ("FMA24458", "middle-phalanx-5", "Middle Phalanx (Little)", "hand"),
    ("FMA24459", "distal-phalanx-1", "Distal Phalanx (Thumb)", "hand"),
    ("FMA24460", "distal-phalanx-2", "Distal Phalanx (Index)", "hand"),
    ("FMA24461", "distal-phalanx-3", "Distal Phalanx (Middle)", "hand"),
    ("FMA24462", "distal-phalanx-4", "Distal Phalanx (Ring)", "hand"),
    ("FMA24463", "distal-phalanx-5", "Distal Phalanx (Little)", "hand"),
]


def read_stl_welded(path: str, center: np.ndarray, scale: float, max_tris: int = 0):
    with open(path, "rb") as f:
        f.read(80)
        ntri = struct.unpack("<I", f.read(4))[0]
        raw = np.frombuffer(
            f.read(ntri * 50),
            dtype=np.dtype([("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")]),
        )
    tris = raw["v"].astype(np.float32)  # (N, 3, 3)

    # Exact manifest transform: (p - center) * scale, axes [x, z, -y]
    q = (tris - center) * scale
    pos = np.stack([q[..., 0], q[..., 2], -q[..., 1]], axis=-1)

    # Weld vertices (0.05 mm quantization in source space = ~0.0002 in scaled space)
    flat = pos.reshape(-1, 3)
    quant = np.round(flat * 5000.0).astype(np.int64)
    # Optional spatial vertex clustering decimation for ultra-dense meshes (e.g. scapula)
    if max_tris > 0 and ntri > max_tris:
        # Increase cell size until triangle count is reasonable (scaled space: ~0.004 = 1 mm)
        for factor in (400.0, 250.0, 160.0, 110.0, 80.0, 60.0, 45.0, 32.0):
            qc = np.round(flat * factor).astype(np.int64)
            uniq_c, inv_c = np.unique(qc, axis=0, return_inverse=True)
            t_idx = inv_c.reshape(-1, 3)
            keep = (t_idx[:, 0] != t_idx[:, 1]) & (t_idx[:, 1] != t_idx[:, 2]) & (t_idx[:, 2] != t_idx[:, 0])
            if keep.sum() <= max_tris:
                # Average positions per cluster
                new_v = np.zeros((len(uniq_c), 3), dtype=np.float32)
                counts = np.zeros(len(uniq_c), dtype=np.float32)
                np.add.at(new_v, inv_c, flat)
                np.add.at(counts, inv_c, 1.0)
                new_v /= counts[:, None]
                indices = t_idx[keep].astype(np.uint32)
                verts = new_v
                # Remap to remove unused vertices
                used, remap = np.unique(indices.ravel(), return_inverse=True)
                verts = verts[used]
                indices = remap.reshape(-1, 3).astype(np.uint32)
                return verts, indices

    uniq, inv = np.unique(quant, axis=0, return_inverse=True)
    # Keep actual float positions (average duplicate verts)
    verts = np.zeros((len(uniq), 3), dtype=np.float32)
    counts = np.zeros(len(uniq), dtype=np.float32)
    np.add.at(verts, inv, flat)
    np.add.at(counts, inv, 1.0)
    verts /= counts[:, None]
    indices = inv.reshape(-1, 3).astype(np.uint32)
    keep = (
        (indices[:, 0] != indices[:, 1])
        & (indices[:, 1] != indices[:, 2])
        & (indices[:, 2] != indices[:, 0])
    )
    indices = indices[keep]
    return verts, indices


def compute_smooth_normals(verts: np.ndarray, indices: np.ndarray) -> np.ndarray:
    v0 = verts[indices[:, 0]]
    v1 = verts[indices[:, 1]]
    v2 = verts[indices[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    normals = np.zeros_like(verts, dtype=np.float32)
    np.add.at(normals, indices[:, 0], fn)
    np.add.at(normals, indices[:, 1], fn)
    np.add.at(normals, indices[:, 2], fn)
    lengths = np.linalg.norm(normals, axis=1, keepdims=True)
    normals = np.divide(normals, np.maximum(lengths, 1e-8))
    return normals.astype(np.float32)


def main():
    manifest = json.load(open("raw/manifest.json"))
    center = np.array(manifest["transform"]["centerMm"], dtype=np.float32)
    scale = float(manifest["transform"]["scale"])

    os.makedirs("public/models", exist_ok=True)
    bin_chunks = []
    byte_offset = 0

    def append_bytes(data: bytes) -> tuple[int, int]:
        nonlocal byte_offset
        pad = (4 - (len(data) % 4)) % 4
        start = byte_offset
        bin_chunks.append(data)
        if pad:
            bin_chunks.append(b"\x00" * pad)
        byte_offset += len(data) + pad
        return start, len(data)

    buffer_views = []
    accessors = []
    meshes = []
    nodes = []

    total_tris = 0
    for fma, bid, label, region in BONES:
        path = f"raw/bones/{fma}.stl"
        # Preserve full clean geometry (no grid-clustering that collapses thin bone plates like scapula)
        verts, indices = read_stl_welded(path, center, scale, max_tris=0)
        normals = compute_smooth_normals(verts, indices)
        total_tris += len(indices)

        pos_off, pos_len = append_bytes(verts.tobytes())
        bv_pos = len(buffer_views)
        buffer_views.append({"buffer": 0, "byteOffset": pos_off, "byteLength": pos_len, "target": 34962})

        acc_pos = len(accessors)
        accessors.append({
            "bufferView": bv_pos,
            "componentType": 5126,
            "count": int(len(verts)),
            "type": "VEC3",
            "min": [float(x) for x in verts.min(0)],
            "max": [float(x) for x in verts.max(0)],
        })

        nrm_off, nrm_len = append_bytes(normals.tobytes())
        bv_nrm = len(buffer_views)
        buffer_views.append({"buffer": 0, "byteOffset": nrm_off, "byteLength": nrm_len, "target": 34962})

        acc_nrm = len(accessors)
        accessors.append({
            "bufferView": bv_nrm,
            "componentType": 5126,
            "count": int(len(normals)),
            "type": "VEC3",
        })

        use_u16 = len(verts) < 65535
        idx_arr = indices.astype(np.uint16 if use_u16 else np.uint32).ravel()
        idx_off, idx_len = append_bytes(idx_arr.tobytes())
        bv_idx = len(buffer_views)
        buffer_views.append({"buffer": 0, "byteOffset": idx_off, "byteLength": idx_len, "target": 34963})

        acc_idx = len(accessors)
        accessors.append({
            "bufferView": bv_idx,
            "componentType": 5123 if use_u16 else 5125,
            "count": int(len(idx_arr)),
            "type": "SCALAR",
        })

        mesh_idx = len(meshes)
        meshes.append({
            "name": bid,
            "primitives": [{
                "attributes": {"POSITION": acc_pos, "NORMAL": acc_nrm},
                "indices": acc_idx,
                "material": 0,
            }],
        })

        nodes.append({
            "name": bid,
            "mesh": mesh_idx,
            "extras": {
                "structureId": bid,
                "label": label,
                "fma": fma,
                "region": region,
                "kind": "bone",
            },
        })
        print(f"  {bid:22s} | verts={len(verts):5d} | tris={len(indices):5d}")

    bin_data = b"".join(bin_chunks)
    gltf = {
        "asset": {
            "version": "2.0",
            "generator": "shaolin-arm-explorer BodyParts3D converter",
            "copyright": "BodyParts3D, © The Database Center for Life Science (CC BY-SA 2.1 JP)",
        },
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": meshes,
        "materials": [{
            "name": "bone",
            "pbrMetallicRoughness": {
                "baseColorFactor": [0.89, 0.85, 0.76, 1.0],
                "metallicFactor": 0.0,
                "roughnessFactor": 0.62,
            },
        }],
        "bufferViews": buffer_views,
        "accessors": accessors,
        "buffers": [{"byteLength": len(bin_data)}],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - (len(json_bytes) % 4)) % 4
    json_bytes += b" " * json_pad

    out_path = "public/models/right-arm-bones.glb"
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_data)
    with open(out_path, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_data), 0x004E4942))
        f.write(bin_data)

    print(f"Wrote {out_path} ({total_len/1024:.1f} KB, {len(BONES)} bones, {total_tris} tris)")


if __name__ == "__main__":
    main()
