import { NonMuscleEntry, BoneEntry } from '../types';

export const NON_MUSCLE_SYSTEMS: NonMuscleEntry[] = [
  {
    id: 'thick-wrists',
    title: 'Thick Wrists',
    subtitle: 'Carpals · Distal Radius & Ulna',
    punch: 'A sledgehammer on a twig breaks the twig.',
    whyItMatters:
      'Every ounce of leg and hip torque dies at impact if the wrist buckles. Dense distal bone and ligament stiffness turn the forearm and fist into one locked steel rod.',
    howToBuild: [
      'Knuckle & wrist push-ups on escalating hardness (mat → wood → sand).',
      'Sledgehammer levering & thick-bar (Fat Gripz) holds.',
      'Heavy mace/gada swings & rice-bucket torquing.',
      'Gradual Iron Palm striking with herbal liniment recovery.',
    ],
    arts: ['Iron Palm', 'Eagle Claw', 'Armwrestling', 'Boxing', 'Catch Wrestling'],
    focusRegion: 'wrist',
    reality: {
      tag: 'established',
      note: 'Wolff’s Law: mechanical loading thickens cortical bone over months/years. Adult bone width grows modestly compared to tendon/muscle girth—it is built over years, not weeks.',
    },
  },
  {
    id: 'tendons',
    title: 'Tendons',
    subtitle: 'Collagen Cables · Elastic Recoil',
    punch: 'Muscles move. Tendons whip.',
    whyItMatters:
      'Stiff, dense tendons store and snap back elastic energy faster than muscle fibers can contract. That is where “whip” power and joint armor actually live.',
    howToBuild: [
      'Heavy yielding isometrics (30–45s) at long muscle lengths.',
      'Slow eccentrics for tendon remodeling.',
      'The Shock Method (depth/plyo drops, clap/ballistic catches).',
      'Long-arm hanging & straight-arm Gymnastic Strength Training.',
    ],
    arts: ['Yi Jin Jing', 'Gymnastic Strength Training', 'The Shock Method', 'Knees Over Toes'],
    focusRegion: 'all',
    reality: {
      tag: 'established',
      note: 'Tendons remodel slower than muscle (lower blood flow) and respond strongly to heavy tension and plyometrics. “Changing the tendons” in Yi Jin Jing echoes real collagen adaptation, though ancient qi lore is metaphor.',
    },
  },
  {
    id: 'fascia',
    title: 'Fascia',
    subtitle: 'Arm Lines · Spiral Tensegrity',
    punch: 'One unbroken sheet from heel to fingertip.',
    whyItMatters:
      'Fascia wraps every muscle and links the lat, ribcage, shoulder, forearm, and hand into force-transfer highways. Coiled spiral tension turns the whole torso into the arm.',
    howToBuild: [
      'Coiled spiral drills (Chansijin / silk-reeling).',
      'Elastic throwing, heavy clubs, and rope/whip strikes.',
      'Loaded end-range stretching (Functional Range Conditioning PAILs/RAILs).',
      'Multi-planar carries and crawling patterns.',
    ],
    arts: ['Yi Jin Jing', 'Functional Range Conditioning', 'Muay Thai', 'Qing Gong'],
    focusRegion: 'all',
    reality: {
      tag: 'model',
      note: 'Thomas Myers’ Anatomy Trains arm lines are a useful anatomical/biomechanical dissection map. Exact force-transmission percentages across fascia vs bone/muscle are still actively researched.',
    },
  },
  {
    id: 'iron-body',
    title: 'Iron Body',
    subtitle: 'Cortical Bone · Skin · Pain Tolerance',
    punch: 'Hit him and your own hand breaks.',
    whyItMatters:
      'Progressive impact conditioning hardens skin calluses, desensitizes superficial nerves, thickens forearm bone ridges (radius/ulna), and teaches the nervous system not to flinch.',
    howToBuild: [
      'Impact progression: canvas bag → bean bag → gravel → iron shot.',
      'Forearm-to-forearm conditioning (3-Star / Muay Thai shin-and-arm drills).',
      'Sand-thrusting and slapping Iron Palm reps with strict rest days.',
      'Post-session warmth/massage to clear swelling.',
    ],
    arts: ['Iron Shirt', 'Iron Palm', 'Muay Thai'],
    focusRegion: 'forearm',
    reality: {
      tag: 'legend',
      note: 'Bone thickening, callus formation, and nerve habituation are real (Wolff’s Law + pain gating). Legends of “blocking swords” or “killing with a soft touch” are myth—over-conditioning causes arthritis and stress fractures.',
    },
  },
  {
    id: 'coordination',
    title: 'Coordination',
    subtitle: 'CNS · Rate Coding · Double Peak',
    punch: 'Relaxed like silk. Hard like iron at impact.',
    whyItMatters:
      'Elite strikers fire a sharp pulse to launch the limb, relax completely in mid-flight, then lock every joint for a millisecond at impact (McGill’s “double peak”). Zero wasted brakes.',
    howToBuild: [
      'Dynamic Effort speed work (Westside Conjugate bands/chains).',
      'Ballistic shadowboxing, whip strikes, and plyo throws.',
      'High-speed limb deceleration catches.',
      'Slow-to-fast technical patterning (Tai Chi / boxing mitts).',
    ],
    arts: ['Westside Conjugate', 'The Shock Method', 'Muay Thai', 'Boxing'],
    focusRegion: 'all',
    reality: {
      tag: 'established',
      note: 'Stuart McGill’s EMG research on elite fighters directly measured the “double peak” contraction-relaxation-contraction pattern. Maximum speed requires turning antagonists OFF, not flexing harder.',
    },
  },
  {
    id: 'breath',
    title: 'Breath',
    subtitle: 'IAP · Vagal Control · Martial Exhale',
    punch: 'Air is the piston that locks the spine.',
    whyItMatters:
      'A sharp hiss/exhale locks the ribcage and intra-abdominal pressure so shoulder force doesn’t leak backward. Slow nasal breathing drops heart rate between exchanges.',
    howToBuild: [
      'Timed bracing exhales on heavy strikes and max-effort lifts.',
      'Low-abdominal diaphragmatic breathing in Ma Bu.',
      'CO₂ tolerance holds and nasal-only conditioning.',
      'Rapid down-regulation exhales between rounds.',
    ],
    arts: ['Iron Shirt', 'Ma Bu', 'Yi Jin Jing', 'Chan Meditation'],
    focusRegion: 'shoulder',
    reality: {
      tag: 'established',
      note: 'Intra-abdominal pressure (IAP) genuinely stabilizes the spine and boosts peak force transfer. “Packing qi into the dantian” is a traditional somatic cue for diaphragmatic bracing and pelvic-floor tension.',
    },
  },
  {
    id: 'mind',
    title: 'Mind',
    subtitle: 'Chan Stillness · Stress Inoculation',
    punch: 'Zero panic. Zero telegraph. Zero wasted thought.',
    whyItMatters:
      'Under violence, adrenaline kills fine motor control and balloons reaction time. Chan stillness strips away anticipation noise so perception goes straight to action.',
    howToBuild: [
      'Daily seated Chan meditation (stillness under discomfort).',
      'Long isometric Ma Bu sits where the mind wants to quit.',
      'Live sparring and grip-fighting under fatigue.',
      'Deliberate pain exposure with steady breath.',
    ],
    arts: ['Chan Meditation', 'Ma Bu', 'Catch Wrestling', 'Muay Thai'],
    focusRegion: 'all',
    reality: {
      tag: 'theory',
      note: 'Meditation and stress exposure measurably improve autonomic control and perceived effort. Claims of mystical telepathy or invulnerability are legend, not biology.',
    },
  },
  {
    id: 'recovery',
    title: 'Recovery',
    subtitle: 'Sleep · Collagen · Deload',
    punch: 'Training breaks the arm. Recovery builds the weapon.',
    whyItMatters:
      'Tendons, periosteum, and the central nervous system only upgrade when inflammation clears. Grinding Iron Palm every day just builds brittle hands and tendonitis.',
    howToBuild: [
      '8–9 hours of deep sleep (peak GH and tissue repair).',
      '48–72h between heavy impact/tendon loading sessions.',
      'Vitamin C + collagen/gelatin ~1h before tendon loading.',
      'Heat, contrast, soft-tissue flushing, and scheduled deload weeks.',
    ],
    arts: ['Yi Jin Jing', 'Chan Meditation', 'Westside Conjugate'],
    focusRegion: 'all',
    reality: {
      tag: 'established',
      note: 'Keith Baar’s research supports targeted isometric loading + vitamin C/gelatin for collagen synthesis. Traditional Iron Palm manuals also strictly forbade daily smashing without rest and liniment.',
    },
  },
];

export function getBoneInfo(id: string, label: string, region: BoneEntry['region']): BoneEntry {
  if (id === 'clavicle') {
    return {
      id, name: label, region,
      punch: 'The strut that braces the whole arm against the chest.',
      role: 'Transfers every punch and frame force from shoulder straight into the sternum.',
      conditioning: 'Scapular retraction strength, overhead carries, Iron Shirt shoulder bracing.',
      arts: ['Iron Shirt', 'Catch Wrestling', 'Westside Conjugate'],
      reality: { tag: 'established', note: 'The clavicle is the most frequently fractured bone in falls—strong surrounding traps and delts shield it.' },
    };
  }
  if (id === 'scapula') {
    return {
      id, name: label, region,
      punch: 'The floating gun turret behind the shoulder.',
      role: 'Slides, tilts, and locks the shoulder socket onto the ribcage so power launches without tearing the labrum.',
      conditioning: 'Serratus punches, scapular pull-ups, FRC CARs, straight-arm GST holds.',
      arts: ['Gymnastic Strength Training', 'Functional Range Conditioning', 'Yi Jin Jing'],
      reality: { tag: 'established', note: 'Scapulohumeral rhythm keeps the rotator cuff clear of impingement under heavy striking and overhead loads.' },
    };
  }
  if (id === 'humerus') {
    return {
      id, name: label, region,
      punch: 'The main cannon barrel.',
      role: 'Anchors the deltoid, rotator cuff, biceps, brachialis, and triceps. Converts rotation into whip speed.',
      conditioning: 'Heavy pressing/pulling, throwing torque, torsional armwrestling holds.',
      arts: ['Westside Conjugate', 'Muay Thai', 'Catch Wrestling'],
      reality: { tag: 'established', note: 'Throwers develop measurable humeral shaft thickening and retrotorsion from high-velocity torque (Wolff’s Law).' },
    };
  }
  if (id === 'radius' || id === 'ulna') {
    return {
      id, name: label, region,
      punch: id === 'ulna' ? 'The striking blade of the forearm.' : 'The rotating crank that snaps the wrist over.',
      role: id === 'ulna'
        ? 'Forms the bony hinge of the elbow (olecranon) and the hard ridge used to block kicks and deliver forearm smashes.'
        : 'Pivots around the ulna for pronation/supination—adds corkscrew whip to jabs, hooks, and wristlocks.',
      conditioning: 'Gradual forearm-to-forearm conditioning, heavy pronation/supination levers, thick-bar carries.',
      arts: ['Iron Shirt', 'Muay Thai', 'Armwrestling', 'Eagle Claw'],
      reality: { tag: 'established', note: 'Progressive axial and transverse impact thickens cortical bone over years. Acute smashing without recovery causes stress fractures.' },
    };
  }
  if (region === 'wrist') {
    return {
      id, name: label, region,
      punch: 'One of eight interlocking stones that refuse to buckle.',
      role: 'The carpal arch absorbs massive compression when punching and locks rigidly under Eagle Claw gripping.',
      conditioning: 'Knuckle push-ups, wrist rollers, Iron Palm slaps, thick-handle hangs, rice-bucket torque.',
      arts: ['Iron Palm', 'Eagle Claw', 'Boxing', 'Armwrestling'],
      reality: { tag: 'established', note: 'Dense carpal ligaments and forearm flexor/extensor co-contraction protect the wrist from buckling on impact.' },
    };
  }
  if (id.startsWith('metacarpal')) {
    return {
      id, name: label, region,
      punch: 'The steel ribs of the fist.',
      role: 'Columnar struts transferring knuckle impact straight into the carpal arch and radius.',
      conditioning: 'Progressive knuckle alignment, heavy bag with bare-knuckle awareness, Iron Palm conditioning.',
      arts: ['Iron Palm', 'Boxing', 'Muay Thai'],
      reality: { tag: 'established', note: 'Aligned punches load the 2nd and 3rd metacarpals straight into the wrist—misaligned hits cause “boxer’s fracture” (5th metacarpal).' },
    };
  }
  return {
    id, name: label, region,
    punch: 'The talons at the end of the whip.',
    role: 'Articulate hooks and crush points for Eagle Claw seizing, climbing edges, and choking grips.',
    conditioning: 'Crimp/half-crimp fingerboard hangs, fingertip push-ups, clay/sand grabbing, Eagle Claw jar holds.',
    arts: ['Eagle Claw', 'Iron Palm', 'Bouldering', 'Catch Wrestling'],
    reality: { tag: 'established', note: 'Finger pulleys (A2–A4) adapt slowly over years of progressive loading. Sudden max fingertip jumps rupture pulleys.' },
  };
}
