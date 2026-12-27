import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { FULL_MUSCLE_IDS, FULL_MUSCLE_MAP } from '../data/bodyAnatomy';
import { Layer, Mode, SelectedItem } from '../types';

export type CameraPreset = 'full' | 'head' | 'torso' | 'arm' | 'legs';

interface ArmViewerProps {
  mode: Mode;
  activeLayer: Layer;
  showBones: boolean;
  selected: SelectedItem;
  cameraPreset: CameraPreset;
  onSelect: (item: SelectedItem) => void;
  onHover: (label: string | null, sub?: string | null) => void;
  onLoaded: (stats: { muscles: number; bones: number }) => void;
  onBoneMeta: (meta: Map<string, { label: string; region: string }>) => void;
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

const PRESETS: Record<CameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  full: {
    pos: new THREE.Vector3(0.9, 0.25, 11.2),
    target: new THREE.Vector3(0, -0.1, 0),
  },
  head: {
    pos: new THREE.Vector3(0.35, 2.75, 2.55),
    target: new THREE.Vector3(0, 2.55, 0),
  },
  torso: {
    pos: new THREE.Vector3(0.6, 1.35, 4.3),
    target: new THREE.Vector3(0, 1.15, 0),
  },
  arm: {
    pos: new THREE.Vector3(-1.3, 0.55, 3.85),
    target: new THREE.Vector3(-0.92, 0.35, 0),
  },
  legs: {
    pos: new THREE.Vector3(0.85, -1.55, 5.8),
    target: new THREE.Vector3(0, -1.75, 0),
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
    if (id === 'calcaneal-tendon' || id === 'epicranial-aponeurosis' || id === 'linea-alba') return 0x9aa0a8;
    if (region === 'head' || region === 'neck') return 0x767b84;
    if (region === 'torso' || region === 'back') return 0x6b7079;
    if (region === 'hip' || region === 'thigh') return 0x6f747d;
    return 0x737882;
  }
  // Distinct warm ivory for major tendons / aponeuroses
  if (id === 'calcaneal-tendon' || id === 'epicranial-aponeurosis' || id === 'linea-alba') {
    return 0xd8cbb4;
  }
  // Subtle region variation so neighboring muscle groups pop cleanly
  if (region === 'head' || region === 'neck') return 0xa8362a;
  if (region === 'shoulder') return id.includes('deltoid') ? 0xb93e30 : 0x9d3026;
  if (region === 'torso' || region === 'back') {
    if (id === 'pectoralis-major' || id === 'latissimus-dorsi' || id === 'trapezius') return 0xb63c2d;
    if (id === 'rectus-abdominis' || id === 'external-oblique') return 0xbd4232;
    return 0x982e24;
  }
  if (region === 'upper-arm') return id.includes('biceps') ? 0xc44232 : 0xa63327;
  if (region === 'forearm' || region === 'hand') return 0xb83c2c;
  if (region === 'hip') return id === 'gluteus-maximus' ? 0xb73b2c : 0x9d3126;
  if (region === 'thigh') {
    if (id === 'rectus-femoris' || id === 'vastus-lateralis' || id === 'vastus-medialis') return 0xbf4030;
    return 0x9e3226;
  }
  return 0xb2392a;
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

  const applyVisualState = () => {
    const { mode: curMode, activeLayer: curLayer, showBones: curBones, selected: curSel } = propsRef.current;
    const peelOrder = layerOrder(curLayer);

    let chainSet = new Set<string>();
    if (curMode === 'boss' && curSel?.kind === 'muscle') {
      const m = FULL_MUSCLE_MAP.get(curSel.id);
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
        } else if (curSel?.kind === 'system' && curSel.id === 'thick-wrists' && (rec.region === 'wrist' || rec.id.includes('radius') || rec.id.includes('ulna'))) {
          mat.emissive.setHex(0x8a5b14);
          mat.emissiveIntensity = 0.9;
          mat.opacity = 1;
          mat.transparent = false;
        } else if (curSel?.kind === 'system' && curSel.id === 'iron-body' && (rec.id.includes('ulna') || rec.id.includes('tibia') || rec.id === 'sternum')) {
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
          mat.opacity = curLayer === 'bone' ? 0.95 : 0.7;
          mat.transparent = curLayer !== 'bone';
        } else {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
          mat.opacity = 1;
          mat.transparent = false;
        }
        continue;
      }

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
        mat.opacity = 0.95;
        mat.transparent = false;
        mat.depthWrite = true;
      } else if (curSel?.kind === 'muscle' || curSel?.kind === 'bone') {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        mat.opacity = isHovered ? 0.42 : 0.14;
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
          (curSel.id === 'tendons' && (rec.id === 'calcaneal-tendon' || rec.region === 'forearm' || rec.region === 'shin')) ||
          (curSel.id === 'iron-body' && (rec.region === 'forearm' || rec.region === 'shin' || rec.region === 'torso')) ||
          (curSel.id === 'breath' && (rec.id === 'diaphragm' || rec.region === 'torso')) ||
          (curSel.id === 'mind' && (rec.region === 'head' || rec.region === 'neck'));
        mat.emissive.setHex(hitRegion ? 0x4a1d12 : 0x000000);
        mat.emissiveIntensity = hitRegion ? 0.6 : 0;
        mat.opacity = hitRegion ? 0.9 : 0.25;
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
    const camera = new THREE.PerspectiveCamera(36, host.clientWidth / host.clientHeight, 0.05, 80);
    camera.position.copy(PRESETS.full.pos);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.0;
    controls.maxDistance = 18.0;
    controls.target.copy(PRESETS.full.target);
    controls.addEventListener('start', () => {
      camGoalRef.current = null;
    });
    controlsRef.current = controls;

    // Dramatic museum lighting
    const hemi = new THREE.HemisphereLight(0xf6ede0, 0x1b1a22, 0.72);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1dc, 2.25);
    key.position.set(4.5, 6.0, 6.5);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xd99a62, 1.4);
    rim.position.set(-5.5, 2.8, -4.0);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(0x8899bb, 0.65);
    fill.position.set(-4.0, -2.5, 4.5);
    scene.add(fill);

    const bodyGroup = new THREE.Group();
    scene.add(bodyGroup);

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    let cancelled = false;
    const baseUrl = import.meta.env.BASE_URL || './';

    Promise.all([
      loader.loadAsync(`${baseUrl}models/muscles.glb`),
      loader.loadAsync(`${baseUrl}models/full-body-bones.glb`),
    ]).then(([musclesGltf, bonesGltf]) => {
      if (cancelled) return;

      const records: MeshRecord[] = [];
      const boneMeta = new Map<string, { label: string; region: string }>();

      // Compute shared center from full-body muscles
      const mBox = new THREE.Box3().setFromObject(musclesGltf.scene);
      const center = mBox.getCenter(new THREE.Vector3());

      // 1. Add ALL 177 real BodyParts3D muscles (unpack KHR_mesh_quantization Int16 positions cleanly into Float32 world coords)
      musclesGltf.scene.updateMatrixWorld(true);
      const tmpV = new THREE.Vector3();
      musclesGltf.scene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const extras = (obj.userData ?? {}) as { structureId?: string };
        const id = extras.structureId || obj.parent?.name || obj.name;
        const info = FULL_MUSCLE_MAP.get(id);
        if (!info || !FULL_MUSCLE_IDS.has(id)) return;

        const srcGeom = obj.geometry;
        const posAttr = srcGeom.getAttribute('position');
        if (!posAttr) return;

        const f32 = new Float32Array(posAttr.count * 3);
        for (let i = 0; i < posAttr.count; i++) {
          tmpV.fromBufferAttribute(posAttr, i).applyMatrix4(obj.matrixWorld).sub(center);
          f32[i * 3] = tmpV.x;
          f32[i * 3 + 1] = tmpV.y;
          f32[i * 3 + 2] = tmpV.z;
        }

        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(f32, 3));
        const idx = srcGeom.getIndex();
        if (idx) geom.setIndex(idx.clone());
        geom.computeVertexNormals();

        const mat = new THREE.MeshStandardMaterial({
          color: getMuscleBaseColor(id, propsRef.current.mode, info.region),
          roughness: 0.48,
          metalness: 0.08,
          side: THREE.DoubleSide,
        });

        const mesh = new THREE.Mesh(geom, mat);
        mesh.name = id;
        mesh.userData = { id, kind: 'muscle' };
        bodyGroup.add(mesh);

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

      // 2. Add ALL 68 real full-body BodyParts3D bones
      bonesGltf.scene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const extras = (obj.userData ?? {}) as { structureId?: string; label?: string; region?: string };
        const id = extras.structureId || obj.name;
        const label = extras.label || id;
        const region = extras.region || 'torso';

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
        bodyGroup.add(mesh);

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

      recordsRef.current = records;
      onBoneMeta(boneMeta);
      applyVisualState();

      // Fit camera generously around full body (head to toes) with breathing room for HUD
      const fitBox = new THREE.Box3().setFromObject(bodyGroup);
      const size = fitBox.getSize(new THREE.Vector3());
      const mid = fitBox.getCenter(new THREE.Vector3());
      const fovRad = THREE.MathUtils.degToRad(camera.fov);
      const fitDist = Math.max(((size.y * 0.5) / Math.tan(fovRad * 0.5)) * 1.32, 9.8);

      PRESETS.full.target.set(mid.x, mid.y - size.y * 0.025, mid.z);
      PRESETS.full.pos.set(mid.x + 1.0, mid.y + 0.1, fitDist);

      PRESETS.head.target.set(mid.x, fitBox.max.y - size.y * 0.10, mid.z);
      PRESETS.head.pos.set(mid.x + 0.45, fitBox.max.y - size.y * 0.07, fitDist * 0.25);

      PRESETS.torso.target.set(mid.x, fitBox.max.y - size.y * 0.34, mid.z);
      PRESETS.torso.pos.set(mid.x + 0.65, fitBox.max.y - size.y * 0.30, fitDist * 0.50);

      PRESETS.arm.target.set(mid.x - size.x * 0.32, fitBox.max.y - size.y * 0.32, mid.z);
      PRESETS.arm.pos.set(mid.x - size.x * 0.48, fitBox.max.y - size.y * 0.28, fitDist * 0.48);

      PRESETS.legs.target.set(mid.x, fitBox.min.y + size.y * 0.27, mid.z);
      PRESETS.legs.pos.set(mid.x + 0.85, fitBox.min.y + size.y * 0.32, fitDist * 0.64);

      camera.position.copy(PRESETS.full.pos);
      controls.target.copy(PRESETS.full.target);
      controls.update();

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
      return recordsRef.current.find((r) => r.mesh === hits[0].object) || null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = pick(e);
      const newId = hit ? hit.id : null;
      if (newId !== hoveredIdRef.current) {
        hoveredIdRef.current = newId;
        renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
        propsRef.current.onHover(hit ? hit.label : null, hit ? (hit.kind === 'bone' ? 'bone' : hit.layer) : null);
        applyVisualState();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
      const hit = pick(e);
      propsRef.current.onSelect(hit ? { kind: hit.kind, id: hit.id } : null);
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
          camera.position.distanceTo(camGoalRef.current.pos) < 0.02 &&
          controls.target.distanceTo(camGoalRef.current.target) < 0.02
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
