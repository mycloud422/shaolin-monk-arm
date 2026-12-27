import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ARM_MUSCLE_IDS, MUSCLE_MAP } from '../data/armAnatomy';
import { Layer, Mode, SelectedItem } from '../types';

export type CameraPreset = 'full' | 'shoulder' | 'forearm' | 'hand';

interface ArmViewerProps {
  mode: Mode;
  activeLayer: Layer;
  showBones: boolean;
  selected: SelectedItem;
  cameraPreset: CameraPreset;
  onSelect: (item: SelectedItem) => void;
  onHover: (label: string | null, sub?: string | null) => void;
  onLoaded: (stats: { muscles: number; bones: number }) => void;
  onBoneMeta: (meta: Map<string, { label: string; region: 'shoulder' | 'upper-arm' | 'forearm' | 'wrist' | 'hand' }>) => void;
}

interface MeshRecord {
  mesh: THREE.Mesh;
  id: string;
  label: string;
  kind: 'muscle' | 'bone';
  layer: Layer;
  region: string;
  material: THREE.MeshStandardMaterial;
}

/**
 * Keep ONLY triangles belonging to the anatomical RIGHT arm (world X < -0.02 in BodyParts3D coords).
 * Returns a clean cloned BufferGeometry in the node's local space.
 */
function extractRightSideGeometry(mesh: THREE.Mesh): THREE.BufferGeometry | null {
  const geom = mesh.geometry;
  const posAttr = geom.getAttribute('position');
  if (!posAttr) return null;

  mesh.updateMatrixWorld(true);
  const mat = mesh.matrixWorld;
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();

  const index = geom.getIndex();
  const keptIndices: number[] = [];

  if (index) {
    const arr = index.array;
    for (let i = 0; i < arr.length; i += 3) {
      const a = arr[i], b = arr[i + 1], c = arr[i + 2];
      vA.fromBufferAttribute(posAttr, a).applyMatrix4(mat);
      vB.fromBufferAttribute(posAttr, b).applyMatrix4(mat);
      vC.fromBufferAttribute(posAttr, c).applyMatrix4(mat);
      if ((vA.x + vB.x + vC.x) / 3 < -0.02) {
        keptIndices.push(a, b, c);
      }
    }
  } else {
    for (let i = 0; i < posAttr.count; i += 3) {
      vA.fromBufferAttribute(posAttr, i).applyMatrix4(mat);
      vB.fromBufferAttribute(posAttr, i + 1).applyMatrix4(mat);
      vC.fromBufferAttribute(posAttr, i + 2).applyMatrix4(mat);
      if ((vA.x + vB.x + vC.x) / 3 < -0.02) {
        keptIndices.push(i, i + 1, i + 2);
      }
    }
  }

  if (keptIndices.length === 0) return null;

  // Compact used vertices into a fresh world-space geometry
  const usedMap = new Map<number, number>();
  const newPos: number[] = [];
  const newIdx: number[] = [];
  const tmp = new THREE.Vector3();

  for (let i = 0; i < keptIndices.length; i++) {
    const oldI = keptIndices[i];
    let ni = usedMap.get(oldI);
    if (ni === undefined) {
      ni = newPos.length / 3;
      usedMap.set(oldI, ni);
      tmp.fromBufferAttribute(posAttr, oldI).applyMatrix4(mat);
      newPos.push(tmp.x, tmp.y, tmp.z);
    }
    newIdx.push(ni);
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(newPos, 3));
  out.setIndex(newIdx);
  out.computeVertexNormals();
  return out;
}

const PRESETS: Record<CameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  full: {
    pos: new THREE.Vector3(0.45, 0.35, 4.95),
    target: new THREE.Vector3(0, 0.05, 0),
  },
  shoulder: {
    pos: new THREE.Vector3(-0.35, 1.35, 2.35),
    target: new THREE.Vector3(0.18, 0.92, -0.05),
  },
  forearm: {
    pos: new THREE.Vector3(0.35, -0.15, 2.1),
    target: new THREE.Vector3(-0.08, -0.32, 0.04),
  },
  hand: {
    pos: new THREE.Vector3(0.28, -1.05, 1.42),
    target: new THREE.Vector3(-0.22, -1.28, 0.06),
  },
};

function layerOrder(layer: Layer): number {
  if (layer === 'superficial') return 0;
  if (layer === 'intermediate') return 1;
  if (layer === 'deep') return 2;
  return 3;
}

function getMuscleBaseColor(id: string, mode: Mode, region: string): number {
  if (mode === 'untrained') {
    if (region === 'shoulder') return 0x6f747d;
    if (region === 'upper-arm') return 0x696e77;
    if (region === 'forearm') return 0x727780;
    return 0x787d86;
  }
  // Distinct warm anatomical crimson palette by region so neighboring muscles read clearly
  if (region === 'shoulder') return id.includes('deltoid') ? 0xb53c2e : 0x9b3026;
  if (region === 'upper-arm') {
    if (id.includes('biceps')) return 0xc24030;
    if (id.includes('triceps')) return 0xab3428;
    return 0x962c22;
  }
  if (region === 'forearm') {
    if (id.startsWith('flexor') || id.startsWith('pronator') || id === 'palmaris-longus') return 0xb83c2c;
    if (id.startsWith('extensor') || id.startsWith('abductor') || id === 'supinator') return 0xa43428;
    return 0xc64c38;
  }
  return 0xbf4734;
}

export function ArmViewer({
  mode,
  activeLayer,
  showBones,
  selected,
  cameraPreset,
  onSelect,
  onHover,
  onLoaded,
  onBoneMeta,
}: ArmViewerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const recordsRef = useRef<MeshRecord[]>([]);
  const hoveredIdRef = useRef<string | null>(null);
  const camGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const propsRef = useRef({ mode, activeLayer, showBones, selected, onSelect, onHover });
  propsRef.current = { mode, activeLayer, showBones, selected, onSelect, onHover };

  // Apply material/layer visual state without rebuilding scene
  const applyVisualState = () => {
    const { mode: curMode, activeLayer: curLayer, showBones: curBones, selected: curSel } = propsRef.current;
    const peelOrder = layerOrder(curLayer);

    let chainSet = new Set<string>();
    if (curMode === 'boss' && curSel?.kind === 'muscle') {
      const m = MUSCLE_MAP.get(curSel.id);
      if (m) chainSet = new Set(m.chainsWith);
    }

    for (const rec of recordsRef.current) {
      const isSelected =
        curSel !== null &&
        ((curSel.kind === 'muscle' && rec.kind === 'muscle' && rec.id === curSel.id) ||
          (curSel.kind === 'bone' && rec.kind === 'bone' && rec.id === curSel.id));
      const isHovered = hoveredIdRef.current === rec.id;
      const isChain = curMode === 'boss' && rec.kind === 'muscle' && chainSet.has(rec.id);

      const mat = rec.material;

      if (rec.kind === 'bone') {
        const boneVisible = curBones || curLayer === 'bone' || isSelected;
        rec.mesh.visible = boneVisible;
        if (!boneVisible) continue;

        const baseBone = curMode === 'untrained' ? 0xb8b2a6 : 0xe4dac6;
        mat.color.setHex(baseBone);
        mat.roughness = 0.56;
        mat.metalness = 0.04;

        if (isSelected) {
          mat.emissive.setHex(curMode === 'boss' ? 0x5c3e12 : 0x222933);
          mat.emissiveIntensity = 0.8;
          mat.opacity = 1;
          mat.transparent = false;
        } else if (curSel?.kind === 'system' && curSel.id === 'thick-wrists' && rec.region === 'wrist') {
          mat.emissive.setHex(0x8a5b14);
          mat.emissiveIntensity = 0.9;
          mat.opacity = 1;
          mat.transparent = false;
        } else if (curSel?.kind === 'system' && curSel.id === 'iron-body' && (rec.id === 'ulna' || rec.id === 'radius')) {
          mat.emissive.setHex(0x7c2d1f);
          mat.emissiveIntensity = 0.85;
          mat.opacity = 1;
          mat.transparent = false;
        } else if (isHovered) {
          mat.emissive.setHex(0x2d2820);
          mat.emissiveIntensity = 0.6;
          mat.opacity = 1;
          mat.transparent = false;
        } else if (curSel?.kind === 'muscle') {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
          mat.opacity = curLayer === 'bone' ? 0.95 : 0.82;
          mat.transparent = curLayer !== 'bone';
        } else {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
          mat.opacity = 1;
          mat.transparent = false;
        }
        continue;
      }

      // Muscle visibility by peel layer
      const mOrder = layerOrder(rec.layer);
      const inCurrentLayer = curLayer === 'bone' ? false : mOrder >= peelOrder;

      if (!inCurrentLayer && !isSelected && !isChain) {
        rec.mesh.visible = false;
        continue;
      }

      rec.mesh.visible = true;
      const base = getMuscleBaseColor(rec.id, curMode, rec.region);
      mat.color.setHex(base);
      mat.roughness = curMode === 'untrained' ? 0.78 : 0.48;
      mat.metalness = curMode === 'untrained' ? 0.02 : 0.08;

      if (isSelected) {
        mat.emissive.setHex(curMode === 'boss' ? 0x6b180e : 0x262f3b);
        mat.emissiveIntensity = curMode === 'boss' ? 0.95 : 0.55;
        mat.opacity = 1;
        mat.transparent = false;
        mat.depthWrite = true;
      } else if (isChain) {
        mat.color.setHex(0xd4a54a);
        mat.emissive.setHex(0x5a3e0d);
        mat.emissiveIntensity = 0.65;
        mat.opacity = 0.94;
        mat.transparent = false;
        mat.depthWrite = true;
      } else if (curSel?.kind === 'muscle' || curSel?.kind === 'bone') {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        mat.opacity = isHovered ? 0.45 : 0.16;
        mat.transparent = true;
        mat.depthWrite = false;
      } else if (isHovered) {
        mat.emissive.setHex(curMode === 'boss' ? 0x3b120d : 0x1f252e);
        mat.emissiveIntensity = 0.75;
        mat.opacity = 1;
        mat.transparent = false;
        mat.depthWrite = true;
      } else if (curSel?.kind === 'system') {
        const hitRegion =
          (curSel.id === 'thick-wrists' && (rec.region === 'forearm' || rec.region === 'hand')) ||
          (curSel.id === 'iron-body' && rec.region === 'forearm');
        mat.emissive.setHex(hitRegion ? 0x451c12 : 0x000000);
        mat.emissiveIntensity = hitRegion ? 0.55 : 0;
        mat.opacity = hitRegion ? 0.85 : 0.35;
        mat.transparent = true;
        mat.depthWrite = hitRegion;
      } else {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        mat.opacity = 1;
        mat.transparent = false;
        mat.depthWrite = true;
      }
    }
  };

  useEffect(() => {
    hoveredIdRef.current = null;
    propsRef.current.onHover(null, null);
    applyVisualState();
  }, [activeLayer, showBones, cameraPreset]);

  useEffect(() => {
    applyVisualState();
  }, [mode, selected]);

  useEffect(() => {
    const p = PRESETS[cameraPreset];
    if (p) {
      camGoalRef.current = { pos: p.pos.clone(), target: p.target.clone() };
    }
  }, [cameraPreset]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, host.clientWidth / host.clientHeight, 0.05, 50);
    camera.position.copy(PRESETS.full.pos);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.55;
    controls.maxDistance = 8.5;
    controls.target.copy(PRESETS.full.target);
    controls.addEventListener('start', () => {
      camGoalRef.current = null;
    });
    controlsRef.current = controls;

    // Dramatic museum lighting
    const hemi = new THREE.HemisphereLight(0xf6ede0, 0x1b1a22, 0.72);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
    key.position.set(2.5, 4.0, 3.8);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xd99a62, 1.35);
    rim.position.set(-3.8, 1.8, -2.5);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(0x8899bb, 0.65);
    fill.position.set(-2.5, -1.5, 3.0);
    scene.add(fill);

    const armGroup = new THREE.Group();
    scene.add(armGroup);

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    let cancelled = false;
    const baseUrl = import.meta.env.BASE_URL || './';

    Promise.all([
      loader.loadAsync(`${baseUrl}models/muscles.glb`),
      loader.loadAsync(`${baseUrl}models/right-arm-bones.glb`),
    ]).then(([musclesGltf, bonesGltf]) => {
      if (cancelled) return;

      const records: MeshRecord[] = [];
      const boneMeta = new Map<string, { label: string; region: 'shoulder' | 'upper-arm' | 'forearm' | 'wrist' | 'hand' }>();

      // Compute right-arm bounding box from bones first so muscles + bones share the exact centering offset
      const bonesBox = new THREE.Box3().setFromObject(bonesGltf.scene);
      const center = bonesBox.getCenter(new THREE.Vector3());

      // 1. Add the 32 real BodyParts3D right-arm bones
      bonesGltf.scene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const extras = (obj.userData ?? {}) as { structureId?: string; label?: string; region?: string };
        const id = extras.structureId || obj.name;
        const label = extras.label || id;
        const region = (extras.region || 'forearm') as 'shoulder' | 'upper-arm' | 'forearm' | 'wrist' | 'hand';

        const geom = obj.geometry.clone();
        geom.translate(-center.x, -center.y, -center.z);
        geom.computeVertexNormals();

        const mat = new THREE.MeshStandardMaterial({
          color: 0xe4dac6,
          roughness: 0.56,
          metalness: 0.04,
        });

        const mesh = new THREE.Mesh(geom, mat);
        mesh.name = id;
        mesh.userData = { id, kind: 'bone' };
        armGroup.add(mesh);

        boneMeta.set(id, { label, region });
        records.push({
          mesh,
          id,
          label,
          kind: 'bone',
          layer: 'bone',
          region,
          material: mat,
        });
      });

      // 2. Extract ONLY the 40 RIGHT-arm muscles from muscles.glb (exact triangle split at X < -0.02)
      musclesGltf.scene.updateMatrixWorld(true);
      musclesGltf.scene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const extras = (obj.userData ?? {}) as { structureId?: string };
        const id = extras.structureId || obj.parent?.name || obj.name;
        if (!ARM_MUSCLE_IDS.has(id)) return;

        const info = MUSCLE_MAP.get(id)!;
        const geom = extractRightSideGeometry(obj);
        if (!geom) return;
        geom.translate(-center.x, -center.y, -center.z);

        const mat = new THREE.MeshStandardMaterial({
          color: getMuscleBaseColor(id, propsRef.current.mode, info.region),
          roughness: 0.48,
          metalness: 0.08,
          side: THREE.DoubleSide,
        });

        const mesh = new THREE.Mesh(geom, mat);
        mesh.name = id;
        mesh.userData = { id, kind: 'muscle' };
        armGroup.add(mesh);

        records.push({
          mesh,
          id,
          label: info.name,
          kind: 'muscle',
          layer: info.layer,
          region: info.region,
          material: mat,
        });
      });

      recordsRef.current = records;
      onBoneMeta(boneMeta);
      applyVisualState();

      // Update full preset to frame the arm generously with room for top title and bottom Peel bar
      const fitBox = new THREE.Box3().setFromObject(armGroup);
      const size = fitBox.getSize(new THREE.Vector3());
      const mid = fitBox.getCenter(new THREE.Vector3());
      const fovRad = THREE.MathUtils.degToRad(camera.fov);
      const neededDistV = (size.y * 0.5) / Math.tan(fovRad * 0.5);
      const fitDist = Math.max(neededDistV * 1.38, 4.9);
      PRESETS.full.target.set(mid.x, mid.y - size.y * 0.04, mid.z);
      PRESETS.full.pos.set(mid.x + 0.55, mid.y + 0.05, fitDist);
      camera.position.copy(PRESETS.full.pos);
      controls.target.copy(PRESETS.full.target);
      controls.update();

      // Recenter close-up presets relative to the actual arm bounds
      PRESETS.shoulder.target.set(mid.x + size.x * 0.25, fitBox.max.y - size.y * 0.14, mid.z);
      PRESETS.shoulder.pos.set(mid.x - 0.15, fitBox.max.y - size.y * 0.05, fitDist * 0.42);
      PRESETS.forearm.target.set(mid.x - size.x * 0.05, mid.y - size.y * 0.12, mid.z);
      PRESETS.forearm.pos.set(mid.x + 0.42, mid.y - size.y * 0.04, fitDist * 0.42);
      PRESETS.hand.target.set(mid.x - size.x * 0.18, fitBox.min.y + size.y * 0.14, mid.z);
      PRESETS.hand.pos.set(mid.x + 0.22, fitBox.min.y + size.y * 0.22, fitDist * 0.30);

      const muscleCount = records.filter((r) => r.kind === 'muscle').length;
      const boneCount = records.filter((r) => r.kind === 'bone').length;
      onLoaded({ muscles: muscleCount, bones: boneCount });
    }).catch((err) => {
      console.error('Failed to load anatomy models:', err);
    });

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0, downY = 0;

    const pick = (e: PointerEvent): MeshRecord | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const candidates = recordsRef.current
        .filter((r) => r.mesh.visible && (r.material.opacity > 0.25 || !r.material.transparent))
        .map((r) => r.mesh);

      const hits = raycaster.intersectObjects(candidates, false);
      if (hits.length === 0) return null;
      const hitMesh = hits[0].object;
      return recordsRef.current.find((r) => r.mesh === hitMesh) || null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = pick(e);
      const newId = hit ? hit.id : null;
      if (newId !== hoveredIdRef.current) {
        hoveredIdRef.current = newId;
        renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
        if (hit) {
          propsRef.current.onHover(hit.label, hit.kind === 'bone' ? 'bone' : hit.layer);
        } else {
          propsRef.current.onHover(null, null);
        }
        applyVisualState();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 5) return; // was dragging orbit
      const hit = pick(e);
      if (hit) {
        propsRef.current.onSelect({ kind: hit.kind, id: hit.id });
      } else {
        propsRef.current.onSelect(null);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!host) return;
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
    };
    window.addEventListener('resize', onResize);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        camGoalRef.current = { pos: PRESETS.full.pos.clone(), target: PRESETS.full.target.clone() };
      } else if (e.key === 'Escape') {
        propsRef.current.onSelect(null);
      }
    };
    window.addEventListener('keydown', onKey);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (camGoalRef.current) {
        camera.position.lerp(camGoalRef.current.pos, 0.1);
        controls.target.lerp(camGoalRef.current.target, 0.1);
        if (
          camera.position.distanceTo(camGoalRef.current.pos) < 0.015 &&
          controls.target.distanceTo(camGoalRef.current.target) < 0.015
        ) {
          camGoalRef.current = null;
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={hostRef} className="canvas-host" />;
}
