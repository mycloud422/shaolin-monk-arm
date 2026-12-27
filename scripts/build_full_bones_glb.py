#!/usr/bin/env python3
"""
Convert 68 real BodyParts3D 3.0 skeleton STLs into public/models/full-body-bones.glb
in the exact same coordinate frame as public/models/muscles.glb.
"""
import json
import os
import struct
import numpy as np

# (path, id, label, region)
BONES = [
    # Axial
    ("raw/bones_full/FMA52748.stl", "mandible", "Mandible (Jaw)", "head"),
    ("raw/bones_full/FMA7487.stl", "sternum", "Sternum", "torso"),
    ("raw/bones_full/FMA16202.stl", "sacrum", "Sacrum", "pelvis"),
    ("raw/bones_full/FMA16586.stl", "right-hip-bone", "Right Hip Bone", "pelvis"),
    ("raw/bones_full/FMA16587.stl", "left-hip-bone", "Left Hip Bone", "pelvis"),
    ("raw/bones_full/FMA12521.stl", "vertebra-c3", "Cervical Vertebra C3", "neck"),
    ("raw/bones_full/FMA12522.stl", "vertebra-c4", "Cervical Vertebra C4", "neck"),
    ("raw/bones_full/FMA12523.stl", "vertebra-c5", "Cervical Vertebra C5", "neck"),
    ("raw/bones_full/FMA12524.stl", "vertebra-c6", "Cervical Vertebra C6", "neck"),
    ("raw/bones_full/FMA12525.stl", "vertebra-c7", "Cervical Vertebra C7", "neck"),
    ("raw/bones_full/FMA10014.stl", "vertebra-t9", "Thoracic Vertebra T9", "back"),
    ("raw/bones_full/FMA10037.stl", "vertebra-t10", "Thoracic Vertebra T10", "back"),
    ("raw/bones_full/FMA10059.stl", "vertebra-t11", "Thoracic Vertebra T11", "back"),
    ("raw/bones_full/FMA10081.stl", "vertebra-t12", "Thoracic Vertebra T12", "back"),
    ("raw/bones_full/FMA13072.stl", "vertebra-l1", "Lumbar Vertebra L1", "back"),
    ("raw/bones_full/FMA13073.stl", "vertebra-l2", "Lumbar Vertebra L2", "back"),
    ("raw/bones_full/FMA13074.stl", "vertebra-l3", "Lumbar Vertebra L3", "back"),
    ("raw/bones_full/FMA13075.stl", "vertebra-l4", "Lumbar Vertebra L4", "back"),
    ("raw/bones_full/FMA13076.stl", "vertebra-l5", "Lumbar Vertebra L5", "back"),
    # Left shoulder & arm
    ("raw/bones_full/FMA13323.stl", "left-clavicle", "Left Clavicle", "shoulder"),
    ("raw/bones_full/FMA13396.stl", "left-scapula", "Left Scapula", "shoulder"),
    ("raw/bones_full/FMA23131.stl", "left-humerus", "Left Humerus", "upper-arm"),
    ("raw/bones_full/FMA23465.stl", "left-radius", "Left Radius", "forearm"),
    ("raw/bones_full/FMA23468.stl", "left-ulna", "Left Ulna", "forearm"),
    # Right shoulder, arm & hand (reuse from raw/bones/)
    ("raw/bones/FMA13322.stl", "clavicle", "Right Clavicle", "shoulder"),
    ("raw/bones/FMA13395.stl", "scapula", "Right Scapula", "shoulder"),
    ("raw/bones/FMA23130.stl", "humerus", "Right Humerus", "upper-arm"),
    ("raw/bones/FMA23464.stl", "radius", "Right Radius", "forearm"),
    ("raw/bones/FMA23467.stl", "ulna", "Right Ulna", "forearm"),
    ("raw/bones/FMA24435.stl", "scaphoid", "Scaphoid", "wrist"),
    ("raw/bones/FMA24437.stl", "lunate", "Lunate", "wrist"),
    ("raw/bones/FMA24439.stl", "triquetral", "Triquetral", "wrist"),
    ("raw/bones/FMA24441.stl", "pisiform", "Pisiform", "wrist"),
    ("raw/bones/FMA24443.stl", "trapezium", "Trapezium", "wrist"),
    ("raw/bones/FMA23725.stl", "trapezoid", "Trapezoid", "wrist"),
    ("raw/bones/FMA24446.stl", "capitate", "Capitate", "wrist"),
    ("raw/bones/FMA24448.stl", "hamate", "Hamate", "wrist"),
    ("raw/bones/FMA24464.stl", "metacarpal-1", "1st Metacarpal", "hand"),
    ("raw/bones/FMA24466.stl", "metacarpal-2", "2nd Metacarpal", "hand"),
    ("raw/bones/FMA24468.stl", "metacarpal-3", "3rd Metacarpal", "hand"),
    ("raw/bones/FMA24470.stl", "metacarpal-4", "4th Metacarpal", "hand"),
    ("raw/bones/FMA24472.stl", "metacarpal-5", "5th Metacarpal", "hand"),
    ("raw/bones/FMA24450.stl", "proximal-phalanx-1", "Proximal Phalanx (Thumb)", "hand"),
    ("raw/bones/FMA24451.stl", "proximal-phalanx-2", "Proximal Phalanx (Index)", "hand"),
    ("raw/bones/FMA24452.stl", "proximal-phalanx-3", "Proximal Phalanx (Middle)", "hand"),
    ("raw/bones/FMA24453.stl", "proximal-phalanx-4", "Proximal Phalanx (Ring)", "hand"),
    ("raw/bones/FMA24454.stl", "proximal-phalanx-5", "Proximal Phalanx (Little)", "hand"),
    ("raw/bones/FMA24455.stl", "middle-phalanx-2", "Middle Phalanx (Index)", "hand"),
    ("raw/bones/FMA24456.stl", "middle-phalanx-3", "Middle Phalanx (Middle)", "hand"),
    ("raw/bones/FMA24457.stl", "middle-phalanx-4", "Middle Phalanx (Ring)", "hand"),
    ("raw/bones/FMA24458.stl", "middle-phalanx-5", "Middle Phalanx (Little)", "hand"),
    ("raw/bones/FMA24459.stl", "distal-phalanx-1", "Distal Phalanx (Thumb)", "hand"),
    ("raw/bones/FMA24460.stl", "distal-phalanx-2", "Distal Phalanx (Index)", "hand"),
    ("raw/bones/FMA24461.stl", "distal-phalanx-3", "Distal Phalanx (Middle)", "hand"),
    ("raw/bones/FMA24462.stl", "distal-phalanx-4", "Distal Phalanx (Ring)", "hand"),
    ("raw/bones/FMA24463.stl", "distal-phalanx-5", "Distal Phalanx (Little)", "hand"),
    # Legs & Ankles / Heels
    ("raw/bones_full/FMA24474.stl", "right-femur", "Right Femur", "thigh"),
    ("raw/bones_full/FMA24475.stl", "left-femur", "Left Femur", "thigh"),
    ("raw/bones_full/FMA24486.stl", "right-patella", "Right Patella (Kneecap)", "thigh"),
    ("raw/bones_full/FMA24487.stl", "left-patella", "Left Patella (Kneecap)", "thigh"),
    ("raw/bones_full/FMA24477.stl", "right-tibia", "Right Tibia (Shin)", "shin"),
    ("raw/bones_full/FMA24478.stl", "left-tibia", "Left Tibia (Shin)", "shin"),
    ("raw/bones_full/FMA24480.stl", "right-fibula", "Right Fibula", "shin"),
    ("raw/bones_full/FMA24481.stl", "left-fibula", "Left Fibula", "shin"),
    ("raw/bones_full/FMA24482.stl", "right-talus", "Right Talus (Ankle)", "foot"),
    ("raw/bones_full/FMA24483.stl", "left-talus", "Left Talus (Ankle)", "foot"),
    ("raw/bones_full/FMA24497.stl", "right-calcaneus", "Right Calcaneus (Heel)", "foot"),
    ("raw/bones_full/FMA24498.stl", "left-calcaneus", "Left Calcaneus (Heel)", "foot"),
]


def read_stl_welded(path: str, center: np.ndarray, scale: float):
    with open(path, "rb") as f:
        f.read(80)
        ntri = struct.unpack("<I", f.read(4))[0]
        raw = np.frombuffer(
            f.read(ntri * 50),
            dtype=np.dtype([("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")]),
        )
    tris = raw["v"].astype(np.float32)
    q = (tris - center) * scale
    pos = np.stack([q[..., 0], q[..., 2], -q[..., 1]], axis=-1)
    flat = pos.reshape(-1, 3)
    quant = np.round(flat * 5000.0).astype(np.int64)
    uniq, inv = np.unique(quant, axis=0, return_inverse=True)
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
    return verts, indices[keep]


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
    return np.divide(normals, np.maximum(lengths, 1e-8)).astype(np.float32)


def classify_extra_region(name: str) -> str:
    nl = name.lower()
    if any(k in nl for k in ["frontal", "parietal", "occipital", "temporal", "sphenoid", "ethmoid", "maxilla", "zygomatic", "nasal", "lacrimal", "vomer", "palatine"]):
        return "head"
    if "rib" in nl or "manubrium" in nl or "xiphoid" in nl:
        return "torso"
    if any(k in nl for k in ["atlas", "axis"]):
        return "neck"
    if "thoracic" in nl or "coccyx" in nl:
        return "back"
    if any(k in nl for k in ["scaphoid", "lunate", "triquetral", "pisiform", "trapezium", "trapezoid", "capitate", "hamate"]):
        return "wrist"
    if "metacarpal" in nl or "finger" in nl or "thumb" in nl:
        return "hand"
    return "foot"


def main():
    manifest = json.load(open("raw/manifest.json"))
    center = np.array(manifest["transform"]["centerMm"], dtype=np.float32)
    scale = float(manifest["transform"]["scale"])

    # Append all 125 extra bones (skull, all 24 ribs, C1-C2 & T1-T8 spine, left hand, both feet)
    all_bones = list(BONES)
    if os.path.exists("raw/bones_extra_manifest.json"):
        for fma, name in json.load(open("raw/bones_extra_manifest.json")):
            bid = name.lower().replace(" ", "-")
            all_bones.append((f"raw/bones_extra/{fma}.stl", bid, name.title(), classify_extra_region(name)))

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

    buffer_views, accessors, meshes, nodes = [], [], [], []
    total_tris = 0

    for path, bid, label, region in all_bones:
        verts, indices = read_stl_welded(path, center, scale)
        normals = compute_smooth_normals(verts, indices)
        total_tris += len(indices)

        pos_off, pos_len = append_bytes(verts.tobytes())
        bv_pos = len(buffer_views)
        buffer_views.append({"buffer": 0, "byteOffset": pos_off, "byteLength": pos_len, "target": 34962})
        acc_pos = len(accessors)
        accessors.append({
            "bufferView": bv_pos, "componentType": 5126, "count": int(len(verts)), "type": "VEC3",
            "min": [float(x) for x in verts.min(0)], "max": [float(x) for x in verts.max(0)],
        })

        nrm_off, nrm_len = append_bytes(normals.tobytes())
        bv_nrm = len(buffer_views)
        buffer_views.append({"buffer": 0, "byteOffset": nrm_off, "byteLength": nrm_len, "target": 34962})
        acc_nrm = len(accessors)
        accessors.append({"bufferView": bv_nrm, "componentType": 5126, "count": int(len(normals)), "type": "VEC3"})

        use_u16 = len(verts) < 65535
        idx_arr = indices.astype(np.uint16 if use_u16 else np.uint32).ravel()
        idx_off, idx_len = append_bytes(idx_arr.tobytes())
        bv_idx = len(buffer_views)
        buffer_views.append({"buffer": 0, "byteOffset": idx_off, "byteLength": idx_len, "target": 34963})
        acc_idx = len(accessors)
        accessors.append({"bufferView": bv_idx, "componentType": 5123 if use_u16 else 5125, "count": int(len(idx_arr)), "type": "SCALAR"})

        mesh_idx = len(meshes)
        meshes.append({"name": bid, "primitives": [{"attributes": {"POSITION": acc_pos, "NORMAL": acc_nrm}, "indices": acc_idx, "material": 0}]})
        nodes.append({"name": bid, "mesh": mesh_idx, "extras": {"structureId": bid, "label": label, "region": region, "kind": "bone"}})

    bin_data = b"".join(bin_chunks)
    gltf = {
        "asset": {"version": "2.0", "generator": "shaolin-monk full-body BodyParts3D converter"},
        "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes, "meshes": meshes,
        "materials": [{"name": "bone", "pbrMetallicRoughness": {"baseColorFactor": [0.89, 0.85, 0.76, 1.0], "metallicFactor": 0.0, "roughnessFactor": 0.6}}],
        "bufferViews": buffer_views, "accessors": accessors, "buffers": [{"byteLength": len(bin_data)}],
    }
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_bytes += b" " * ((4 - (len(json_bytes) % 4)) % 4)
    out_path = "public/models/full-body-bones.glb"
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_data)
    with open(out_path, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_data), 0x004E4942))
        f.write(bin_data)
    print(f"Wrote {out_path} ({total_len/1024/1024:.2f} MB, {len(all_bones)} bones, {total_tris} tris)")


if __name__ == "__main__":
    main()
