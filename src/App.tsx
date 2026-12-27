import { useCallback, useState } from 'react';
import { ArmViewer, CameraPreset } from './components/ArmViewer';
import { InspectorPanel } from './components/InspectorPanel';
import { NON_MUSCLE_SYSTEMS } from './data/nonMuscle';
import { Layer, Mode, SelectedItem } from './types';

const LAYERS: { id: Layer; label: string }[] = [
  { id: 'superficial', label: 'Outer' },
  { id: 'intermediate', label: 'Mid' },
  { id: 'deep', label: 'Deep' },
  { id: 'bone', label: 'Bone' },
];

const CAMS: { id: CameraPreset; label: string }[] = [
  { id: 'full', label: 'Full Arm' },
  { id: 'shoulder', label: 'Shoulder' },
  { id: 'forearm', label: 'Forearm' },
  { id: 'hand', label: 'Hand' },
];

export default function App() {
  const [mode, setMode] = useState<Mode>('boss');
  const [activeLayer, setActiveLayer] = useState<Layer>('superficial');
  const [showBones, setShowBones] = useState(true);
  const [selected, setSelected] = useState<SelectedItem>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('full');
  const [hover, setHover] = useState<{ label: string; sub?: string | null } | null>(null);
  const [stats, setStats] = useState<{ muscles: number; bones: number } | null>(null);
  const [boneMeta, setBoneMeta] = useState<
    Map<string, { label: string; region: 'shoulder' | 'upper-arm' | 'forearm' | 'wrist' | 'hand' }>
  >(new Map());

  const handleHover = useCallback((label: string | null, sub?: string | null) => {
    setHover(label ? { label, sub } : null);
  }, []);

  return (
    <div className={`app-root mode-${mode}`}>
      <ArmViewer
        mode={mode}
        activeLayer={activeLayer}
        showBones={showBones}
        selected={selected}
        cameraPreset={cameraPreset}
        onSelect={setSelected}
        onHover={handleHover}
        onLoaded={setStats}
        onBoneMeta={setBoneMeta}
      />

      {!stats && (
        <div className="loading-overlay">
          <div className="loading-ring" />
          <div className="loading-text">Loading Right Arm · BodyParts3D</div>
        </div>
      )}

      {/* Title & Mode toggle */}
      <header className="hud-top-left">
        <div className="brand">
          <div className="brand-eyebrow">Step 01 · Right Arm Only</div>
          <h1 className="brand-title">THE ULTIMATE SHAOLIN MONK</h1>
          <div className="brand-sub">
            {stats
              ? `${stats.muscles} distinct muscles · ${stats.bones} bones · Click any piece`
              : 'Shoulder to fingertips'}
          </div>
        </div>

        <div className="mode-switch" role="group" aria-label="Mode">
          <button
            className={`mode-btn ${mode === 'untrained' ? 'active-untrained' : ''}`}
            onClick={() => setMode('untrained')}
          >
            Untrained
          </button>
          <button
            className={`mode-btn ${mode === 'boss' ? 'active-boss' : ''}`}
            onClick={() => setMode('boss')}
          >
            Final Boss
          </button>
        </div>
      </header>

      {/* Camera presets */}
      <nav className="hud-top-right" aria-label="Camera focus">
        {CAMS.map((c) => (
          <button
            key={c.id}
            className={`cam-btn ${cameraPreset === c.id ? 'active' : ''}`}
            onClick={() => setCameraPreset(c.id)}
          >
            {c.label}
          </button>
        ))}
      </nav>

      {/* Hover indicator */}
      {hover && (
        <div className="hover-pill">
          {hover.label}
          {hover.sub && <span>{hover.sub}</span>}
        </div>
      )}

      {/* Bottom-left: non-muscle systems & license attribution */}
      <div className="hud-bottom-left">
        {mode === 'boss' && (
          <div className="systems-row">
            {NON_MUSCLE_SYSTEMS.map((sys) => (
              <button
                key={sys.id}
                className={`sys-pill ${
                  selected?.kind === 'system' && selected.id === sys.id ? 'active' : ''
                }`}
                onClick={() =>
                  setSelected((prev) =>
                    prev?.kind === 'system' && prev.id === sys.id
                      ? null
                      : { kind: 'system', id: sys.id }
                  )
                }
              >
                {sys.title}
              </button>
            ))}
          </div>
        )}
        <div className="attrib-line">
          3D anatomy:{' '}
          <a
            href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html"
            target="_blank"
            rel="noreferrer"
          >
            BodyParts3D
          </a>{' '}
          © DBCLS (CC BY-SA 2.1 JP) ·{' '}
          <a
            href="https://github.com/organui/muscles-3d"
            target="_blank"
            rel="noreferrer"
          >
            muscles.glb
          </a>
        </div>
      </div>

      {/* Bottom-center: layer peeler */}
      <div className="hud-bottom-center">
        {!hover && <div className="hint-chip">Drag to rotate · Scroll to zoom · Click to isolate</div>}
        <div className="layer-bar" role="group" aria-label="Peel layers">
          <span className="layer-label">Peel</span>
          {LAYERS.map((l) => (
            <button
              key={l.id}
              className={`layer-btn ${activeLayer === l.id ? 'active' : ''}`}
              onClick={() => setActiveLayer(l.id)}
            >
              {l.label}
            </button>
          ))}
          <button
            className={`layer-btn ${showBones ? 'bones-on' : ''}`}
            onClick={() => setShowBones((b) => !b)}
            title="Toggle bones underneath"
          >
            Skeleton
          </button>
        </div>
      </div>

      {/* Inspector panel */}
      <InspectorPanel
        mode={mode}
        selected={selected}
        boneMeta={boneMeta}
        onClose={() => setSelected(null)}
        onSelectMuscle={(id) => setSelected({ kind: 'muscle', id })}
      />
    </div>
  );
}
