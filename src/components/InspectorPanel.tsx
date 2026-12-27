import { useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { MUSCLE_MAP } from '../data/armAnatomy';
import { NON_MUSCLE_SYSTEMS, getBoneInfo } from '../data/nonMuscle';
import { Mode, SelectedItem } from '../types';

interface InspectorPanelProps {
  mode: Mode;
  selected: SelectedItem;
  boneMeta: Map<string, { label: string; region: 'shoulder' | 'upper-arm' | 'forearm' | 'wrist' | 'hand' }>;
  onClose: () => void;
  onSelectMuscle: (id: string) => void;
}

export function InspectorPanel({
  mode,
  selected,
  boneMeta,
  onClose,
  onSelectMuscle,
}: InspectorPanelProps) {
  const [showTraining, setShowTraining] = useState(false);

  if (!selected) return null;

  // UNTRAINED MODE — strictly minimal as requested
  if (mode === 'untrained') {
    return (
      <aside className="inspector" aria-label="Inspector">
        <div className="inspector-header">
          <div>
            <div className="inspector-kicker">Untrained</div>
            <div className="inspector-title">Inspection</div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <div className="untrained-box">
          <div className="untrained-msg">Nothing special.</div>
        </div>
      </aside>
    );
  }

  // FINAL BOSS — Muscle
  if (selected.kind === 'muscle') {
    const m = MUSCLE_MAP.get(selected.id);
    if (!m) return null;

    return (
      <aside className="inspector" aria-label={m.name}>
        <div className="inspector-header">
          <div>
            <div className="inspector-kicker">
              {m.region.replace('-', ' ')} · {m.layer}
            </div>
            <div className="inspector-title">{m.name}</div>
            {m.latin && <div className="inspector-latin">{m.latin}</div>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="inspector-body">
          <div className="punch-quote">{m.punch}</div>

          <div>
            <div className="section-label">In Movement</div>
            <p className="section-text">{m.movement}</p>
          </div>

          <div>
            <div className="section-label">In a Fight</div>
            <p className="section-text">{m.fight}</p>
          </div>

          <div>
            <div className="section-label">Named Arts & Systems</div>
            <div className="pill-wrap">
              {m.arts.map((art) => (
                <span key={art} className="art-pill">
                  {art}
                </span>
              ))}
            </div>
          </div>

          <div>
            <div className="section-label">Chains With · {m.chainsLine}</div>
            <div className="pill-wrap">
              {m.chainsWith.map((cid) => {
                const target = MUSCLE_MAP.get(cid);
                if (!target) return null;
                return (
                  <button
                    key={cid}
                    className="chain-pill"
                    onClick={() => {
                      setShowTraining(false);
                      onSelectMuscle(cid);
                    }}
                  >
                    {target.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <button
              className="expand-btn"
              onClick={() => setShowTraining((s) => !s)}
            >
              <span>How It Trains ({`${m.training.length} ways`})</span>
              {showTraining ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
            {showTraining && (
              <div className="training-list">
                {m.training.map((t, i) => (
                  <div key={i} className="training-item">
                    <div className="training-item-head">{t.label}</div>
                    <div className="training-item-body">{t.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="reality-box">
            <span className={`reality-badge reality-${m.reality.tag}`}>
              {m.reality.tag}
            </span>
            <p className="reality-note">{m.reality.note}</p>
          </div>
        </div>
      </aside>
    );
  }

  // FINAL BOSS — Bone
  if (selected.kind === 'bone') {
    const meta = boneMeta.get(selected.id);
    const b = getBoneInfo(
      selected.id,
      meta?.label || selected.id,
      meta?.region || 'forearm'
    );

    return (
      <aside className="inspector" aria-label={b.name}>
        <div className="inspector-header">
          <div>
            <div className="inspector-kicker">Bone · {b.region}</div>
            <div className="inspector-title">{b.name}</div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="inspector-body">
          <div className="punch-quote">{b.punch}</div>

          <div>
            <div className="section-label">Role</div>
            <p className="section-text">{b.role}</p>
          </div>

          <div>
            <div className="section-label">How It Hardens</div>
            <p className="section-text">{b.conditioning}</p>
          </div>

          <div>
            <div className="section-label">Named Arts & Systems</div>
            <div className="pill-wrap">
              {b.arts.map((art) => (
                <span key={art} className="art-pill">
                  {art}
                </span>
              ))}
            </div>
          </div>

          <div className="reality-box">
            <span className={`reality-badge reality-${b.reality.tag}`}>
              {b.reality.tag}
            </span>
            <p className="reality-note">{b.reality.note}</p>
          </div>
        </div>
      </aside>
    );
  }

  // FINAL BOSS — Non-Muscle System
  const sys = NON_MUSCLE_SYSTEMS.find((s) => s.id === selected.id);
  if (!sys) return null;

  return (
    <aside className="inspector" aria-label={sys.title}>
      <div className="inspector-header">
        <div>
          <div className="inspector-kicker">{sys.subtitle}</div>
          <div className="inspector-title">{sys.title}</div>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>
      </div>

      <div className="inspector-body">
        <div className="punch-quote">{sys.punch}</div>

        <div>
          <div className="section-label">Why It Matters</div>
          <p className="section-text">{sys.whyItMatters}</p>
        </div>

        <div>
          <div className="section-label">How You Forge It</div>
          <div className="training-list" style={{ marginTop: 0 }}>
            {sys.howToBuild.map((line, i) => (
              <div key={i} className="training-item">
                <div className="training-item-body">{line}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="section-label">Named Arts & Systems</div>
          <div className="pill-wrap">
            {sys.arts.map((art) => (
              <span key={art} className="art-pill">
                {art}
              </span>
            ))}
          </div>
        </div>

        <div className="reality-box">
          <span className={`reality-badge reality-${sys.reality.tag}`}>
            {sys.reality.tag}
          </span>
          <p className="reality-note">{sys.reality.note}</p>
        </div>
      </div>
    </aside>
  );
}
