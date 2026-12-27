# The Ultimate Shaolin Monk — Right Arm Explorer (Step 1)

Interactive 3D anatomy explorer of **one right arm** (shoulder to fingertips) built with real, openly licensed **BodyParts3D 3.0** geometry (40 distinct right upper-limb muscles + 32 bones).

- **Two modes**: `Untrained` (same body size; clicking shows only *"Nothing special."*) and `Final Boss` (combat role, fascial chains, named arts & systems, expandable multi-modal training, and honest reality-check tags).
- **Layer peeling**: `Outer` → `Mid` → `Deep` → `Bone` + `Skeleton` toggle.
- **Click to isolate**: dims other muscles and highlights fascial chain partners in gold.

## Attribution & License

- 3D anatomy: **BodyParts3D**, © The Database Center for Life Science (DBCLS), licensed under [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en).
- Muscle GLB source: [`organui/muscles-3d`](https://github.com/organui/muscles-3d) (`muscles.glb`, filtered & right-side split at runtime).
- Bone STLs source: [`Kevin-Mattheus-Moerman/BodyParts3D`](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D) (converted to `public/models/right-arm-bones.glb` via `scripts/build_bones_glb.py`).
- Preserve this attribution and CC BY-SA 2.1 JP terms when redistributing the 3D assets or derived renders.
