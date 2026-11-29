import React, { useState } from 'react';
import { Play, Volume2 } from 'lucide-react';
import { NagaSvg, PakoRabongSvg, SarimanokSvg } from './OkirOrnaments';

export const HistoricalTimelineInteractive: React.FC = () => {
  const milestones = [
    {
      era: 'Pre-14th Century',
      title: 'Settlement Around Ranao',
      detail:
        'Ancestral communities thrive around alpine Lake Lanao, cultivating terraced rice, forging bronze tools, and singing early oral epics of Bembaran.',
    },
    {
      era: '15th – 16th Century',
      title: 'Arrival of Islam & Sultanates',
      detail:
        'Islamic teachings integrate harmoniously with ancestral adat. The Pat a Pangampong a Ranao—Bayabao, Masiu, Onayan, and Baloi—federate under taritib ago igma.',
    },
    {
      era: '17th – 19th Century',
      title: 'Sovereign Defense & Golden Craft',
      detail:
        'Led by figures such as Sultan Kudarat’s allies and local Maranao datus, Lanao preserves independence while Tugaya brassware and landap weaving flourish.',
    },
    {
      era: '1902 – 1946',
      title: 'Resilience at Bayang & Lake Towns',
      detail:
        'Maranao communities defend Lake Lanao against colonial incursion while building local madaris, literary preservation, and civic leadership.',
    },
    {
      era: '2005 – Present',
      title: 'UNESCO Recognition & Rebuilding',
      detail:
        'The Darangen epic is inscribed by UNESCO (2005). Today, Marawi families, Tugaya artisans, and global diaspora youth carry living heritage forward.',
    },
  ];
  const [selected, setSelected] = useState(0);

  return (
    <div className="my-10 p-6 sm:p-8 rounded-xl border border-[#D4A437]/40 bg-[#4A0A12] text-[#FBF4E4]">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs tracking-widest uppercase text-[#F2C96B]">Interactive Timeline</p>
          <h3 className="font-display text-xl text-[#FBF4E4] mt-1">Chronicle of the People of the Lake</h3>
        </div>
        <span className="text-xs text-[#F5EBD6]/70 tabular-nums">
          {selected + 1} / {milestones.length}
        </span>
      </div>

      <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Historical eras">
        {milestones.map((m, idx) => (
          <button
            key={m.era}
            type="button"
            role="tab"
            aria-selected={selected === idx}
            onClick={() => setSelected(idx)}
            className={`px-3 py-2 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              selected === idx
                ? 'bg-[#D4A437] text-[#2A070C]'
                : 'bg-[#2B060B] text-[#F5EBD6]/80 border border-[#D4A437]/30 hover:border-[#D4A437]'
            }`}
          >
            {m.era}
          </button>
        ))}
      </div>

      <div className="p-5 rounded-lg bg-[#2B060B]/80 border border-[#D4A437]/25">
        <p className="text-xs text-[#F2C96B] font-semibold">{milestones[selected].era}</p>
        <h4 className="font-display text-lg text-[#FBF4E4] mt-1">{milestones[selected].title}</h4>
        <p className="text-sm text-[#F5EBD6]/85 leading-relaxed mt-2">{milestones[selected].detail}</p>
      </div>
    </div>
  );
};

export const MalongWearingGuide: React.FC = () => {
  const styles = [
    {
      name: 'Sinakob (Classic Folded Skirt)',
      occasion: 'Everyday dignity & formal gatherings',
      steps: [
        'Step inside the open tubular malong and pull the top edge to waist height.',
        'Fold excess width neatly toward one hip until snug.',
        'Roll or tuck the upper rim securely at the waist so the langkit panel centers visibly.',
      ],
      drapeDesc: 'Full-length tubular fold centered along the front langkit seam.',
    },
    {
      name: 'Sinalapa (Ceremonial Shoulder Sash)',
      occasion: 'Weddings, royal receptions & Singkil accompaniment',
      steps: [
        'Fold the malong lengthwise into a generous ribbon over one shoulder.',
        'Bring the lower loop gracefully across the waist and rest it over the opposite forearm.',
        'Allow the woven langkit strip to frame the torso like a royal sash.',
      ],
      drapeDesc: 'Diagonal noble drape over one shoulder displaying the tapestry strip.',
    },
    {
      name: 'Kandit (Pleated Waist Tie)',
      occasion: 'Men’s formal attire & dances',
      steps: [
        'Step into the malong and gather fabric symmetrically at the waist.',
        'Form crisp accordion pleats on both sides and secure with a woven belt or tucked knot.',
        'Pair with a collared ceremonial coat and woven tubao.',
      ],
      drapeDesc: 'Crisp waist pleats falling to mid-calf or ankle with balanced symmetry.',
    },
    {
      name: 'Pangabong (Travel & Prayer Cloak)',
      occasion: 'Cool highland evenings & modest covering',
      steps: [
        'Lift the upper edge over the crown like a serene hood.',
        'Cross the front edges gently beneath the chin or hold close around the shoulders.',
        'Leaves arms warm and protected against highland Lake Lanao breezes.',
      ],
      drapeDesc: 'Protective modest head-and-shoulder wrap.',
    },
  ];
  const [active, setActive] = useState(0);

  return (
    <div className="my-10 p-6 sm:p-8 rounded-xl border border-[#D4A437]/40 bg-[#4A0A12] text-[#FBF4E4]">
      <p className="text-xs tracking-widest uppercase text-[#F2C96B]">Interactive Guide</p>
      <h3 className="font-display text-xl mt-1 mb-5">How to Wear a Malong</h3>

      <div className="flex flex-wrap gap-2 mb-6">
        {styles.map((s, idx) => (
          <button
            key={s.name}
            type="button"
            onClick={() => setActive(idx)}
            className={`px-3.5 py-2 rounded text-xs font-medium transition-colors cursor-pointer ${
              active === idx
                ? 'bg-[#D4A437] text-[#2A070C]'
                : 'bg-[#2B060B] text-[#F5EBD6]/85 border border-[#D4A437]/30 hover:border-[#D4A437]'
            }`}
          >
            {s.name.split(' (')[0]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 flex flex-col items-center justify-center p-6 rounded-lg bg-[#2B060B] border border-[#D4A437]/25">
          <svg viewBox="0 0 140 190" className="w-32 h-44" aria-label={`Diagram showing ${styles[active].name}`}>
            <circle cx="70" cy="28" r="14" fill="#F5EBD6" fillOpacity="0.9" />
            {active === 3 && (
              <path d="M46 36C46 14 94 14 94 36L104 168H36L46 36Z" fill="#8B0F1F" stroke="#D4A437" strokeWidth="2" />
            )}
            {active === 0 && (
              <>
                <rect x="46" y="46" width="48" height="36" rx="6" fill="#5E0B16" stroke="#D4A437" strokeWidth="1.4" />
                <path d="M44 82H96L100 170H40L44 82Z" fill="#8B0F1F" stroke="#D4A437" strokeWidth="2" />
                <rect x="64" y="82" width="12" height="88" fill="#1E7F74" stroke="#F2C96B" strokeWidth="1" />
              </>
            )}
            {active === 1 && (
              <>
                <rect x="44" y="48" width="52" height="122" rx="4" fill="#5E0B16" stroke="#D4A437" strokeWidth="1.5" />
                <path d="M46 48L98 118L84 134L36 62Z" fill="#8B0F1F" stroke="#F2C96B" strokeWidth="2" />
              </>
            )}
            {active === 2 && (
              <>
                <rect x="46" y="46" width="48" height="42" rx="6" fill="#230408" stroke="#D4A437" strokeWidth="1.5" />
                <path d="M42 84H98L104 166H36L42 84Z" fill="#8B0F1F" stroke="#D4A437" strokeWidth="2" />
                <rect x="42" y="84" width="56" height="10" fill="#D4A437" />
              </>
            )}
          </svg>
          <p className="text-[11px] text-[#F2C96B] text-center mt-3">{styles[active].drapeDesc}</p>
        </div>

        <div className="md:col-span-8 space-y-3">
          <h4 className="font-display text-lg text-[#F2C96B]">{styles[active].name}</h4>
          <p className="text-xs text-[#F5EBD6]/75">Best worn for: {styles[active].occasion}</p>
          <ol className="space-y-2.5 pt-2">
            {styles[active].steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-sm text-[#F5EBD6]/90 leading-relaxed">
                <span className="font-display text-[#F2C96B] tabular-nums">0{i + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
};

export const OkirPatternExplorer: React.FC = () => {
  const motifs = [
    {
      id: 'pako',
      name: 'Pako Rabong (Growing Fern)',
      tradition: 'Okir a Dato (Curvilinear Carving)',
      meaning: 'Symbolizes young fern fronds unfurling upward toward light—representing continuous vitality, humility, and renewal.',
      component: <PakoRabongSvg className="w-40 h-40" />,
    },
    {
      id: 'sarimanok',
      name: 'Sarimanok (Royal Bird Crest)',
      tradition: 'Courtly Emblem & Okir Sculpture',
      meaning: 'Legendary crested bird clutching a fish—celebrating artistic brilliance, auspicious fortune, and hospitality.',
      component: <SarimanokSvg className="w-40 h-40" />,
    },
    {
      id: 'naga',
      name: 'Naga (Sea Serpent Wave)',
      tradition: 'Panolong Architectural Relief',
      meaning: 'Fluid dragon-serpent curve carved onto Torogan beam prows to evoke maritime bravery and protective guardianship.',
      component: <NagaSvg className="w-40 h-40" />,
    },
  ];
  const [selected, setSelected] = useState(0);

  return (
    <div className="my-10 p-6 sm:p-8 rounded-xl border border-[#D4A437]/40 bg-[#4A0A12] text-[#FBF4E4]">
      <p className="text-xs tracking-widest uppercase text-[#F2C96B]">Interactive Motif Explorer</p>
      <h3 className="font-display text-xl mt-1 mb-5">Reading the Language of Okir</h3>
      <div className="flex flex-wrap gap-2 mb-6">
        {motifs.map((m, idx) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setSelected(idx)}
            className={`px-3.5 py-2 rounded text-xs font-medium cursor-pointer ${
              selected === idx
                ? 'bg-[#D4A437] text-[#2A070C]'
                : 'bg-[#2B060B] text-[#F5EBD6]/85 border border-[#D4A437]/30'
            }`}
          >
            {m.name.split(' (')[0]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center bg-[#2B060B] rounded-lg p-6 border border-[#D4A437]/25">
        <div className="md:col-span-5 flex justify-center">{motifs[selected].component}</div>
        <div className="md:col-span-7 space-y-2">
          <p className="text-xs text-[#F2C96B]">{motifs[selected].tradition}</p>
          <h4 className="font-display text-xl text-[#FBF4E4]">{motifs[selected].name}</h4>
          <p className="text-sm text-[#F5EBD6]/85 leading-relaxed">{motifs[selected].meaning}</p>
        </div>
      </div>
    </div>
  );
};

export const ToroganCutawayInteractive: React.FC = () => {
  const zones = [
    {
      id: 'panolong',
      title: 'Panolong Carved Beams',
      note: 'Wing-like floor beam ends projecting outside the facade, sculpted in naga or pako rabong relief painted crimson and antique gold.',
      cx: 65,
      cy: 128,
    },
    {
      id: 'lamin',
      title: 'Lamin Royal Chamber',
      note: 'Elevated upper sanctuary beneath the steep roof ridge where royal daughters (potre) practiced weaving and courtly diplomacy.',
      cx: 155,
      cy: 68,
    },
    {
      id: 'hall',
      title: 'Open Communal Hall',
      note: 'Single spacious interior draped with colorful lalansay canopies—welcoming royal councils, weddings, and community disputes.',
      cx: 155,
      cy: 112,
    },
    {
      id: 'tukod',
      title: 'Tukod Posts on River Boulders',
      note: 'Massive whole-tree columns rest loosely atop flat stones rather than buried concrete—allowing the house to ride out earthquakes safely.',
      cx: 112,
      cy: 170,
    },
  ];
  const [activeZone, setActiveZone] = useState(zones[0]);

  return (
    <div className="my-10 p-6 sm:p-8 rounded-xl border border-[#D4A437]/40 bg-[#4A0A12] text-[#FBF4E4]">
      <p className="text-xs tracking-widest uppercase text-[#F2C96B]">Architectural Cutaway</p>
      <h3 className="font-display text-xl mt-1 mb-4">Inside the Ancestral Torogan</h3>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-7 bg-[#2B060B] rounded-lg p-4 border border-[#D4A437]/25">
          <svg viewBox="0 0 300 200" className="w-full h-auto" role="img" aria-label="Interactive Torogan architectural cutaway">
            {/* Steep Roof */}
            <path d="M35 88L150 22L265 88H35Z" fill="#5E0B16" stroke="#D4A437" strokeWidth="2" />
            {/* Lamin chamber inside gable */}
            <rect x="115" y="54" width="70" height="32" fill="#8B0F1F" stroke="#F2C96B" strokeWidth="1.2" strokeDasharray="3 2" />
            {/* Main elevated hall */}
            <rect x="65" y="88" width="170" height="44" fill="#3C0810" stroke="#D4A437" strokeWidth="1.8" />
            {/* Flared Panolong beams */}
            <path d="M65 124L24 114L36 136L65 132Z" fill="#8B0F1F" stroke="#F2C96B" strokeWidth="1.6" />
            <path d="M235 124L276 114L264 136L235 132Z" fill="#8B0F1F" stroke="#F2C96B" strokeWidth="1.6" />
            {/* Timber Posts & River Boulders */}
            {[85, 130, 175, 215].map((x) => (
              <g key={x}>
                <rect x={x - 4} y="132" width="8" height="38" fill="#78350F" stroke="#D4A437" strokeWidth="0.9" />
                <ellipse cx={x} cy="174" rx="11" ry="5" fill="#9CA3AF" stroke="#D4A437" strokeWidth="1" />
              </g>
            ))}
            {/* Interactive Hotspots */}
            {zones.map((z) => {
              const isSelected = activeZone.id === z.id;
              return (
                <g
                  key={z.id}
                  onClick={() => setActiveZone(z)}
                  tabIndex={0}
                  role="button"
                  aria-label={`Inspect ${z.title}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveZone(z);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <circle
                    cx={z.cx}
                    cy={z.cy}
                    r={isSelected ? 11 : 8}
                    fill={isSelected ? '#F2C96B' : '#8B0F1F'}
                    stroke="#FBF4E4"
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}
          </svg>
        </div>
        <div className="md:col-span-5 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {zones.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => setActiveZone(z)}
                className={`px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer ${
                  activeZone.id === z.id
                    ? 'bg-[#D4A437] text-[#2A070C]'
                    : 'bg-[#2B060B] text-[#F5EBD6]/80 border border-[#D4A437]/30'
                }`}
              >
                {z.title.split(' ')[0]}
              </button>
            ))}
          </div>
          <h4 className="font-display text-lg text-[#F2C96B]">{activeZone.title}</h4>
          <p className="text-sm text-[#F5EBD6]/85 leading-relaxed">{activeZone.note}</p>
        </div>
      </div>
    </div>
  );
};

export const KulintangStudioInteractive: React.FC = () => {
  const gongPitches = [
    { num: 1, freq: 293.66, name: 'Gong 1 (Low)' },
    { num: 2, freq: 329.63, name: 'Gong 2' },
    { num: 3, freq: 369.99, name: 'Gong 3' },
    { num: 4, freq: 440.0, name: 'Gong 4' },
    { num: 5, freq: 493.88, name: 'Gong 5' },
    { num: 6, freq: 587.33, name: 'Gong 6' },
    { num: 7, freq: 659.25, name: 'Gong 7' },
    { num: 8, freq: 739.99, name: 'Gong 8 (High)' },
  ];
  const [lastPlayed, setLastPlayed] = useState<string>('Tap any brass gong to hear a synthesized kulintang resonance');

  const strikeGong = (freq: number, label: string) => {
    setLastPlayed(`Resonating: ${label}`);
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2.02, now);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 1.35);
      osc2.stop(now + 1.35);
    } catch {
      // Audio playback blocked gracefully
    }
  };

  return (
    <div className="my-10 p-6 sm:p-8 rounded-xl border border-[#D4A437]/40 bg-[#4A0A12] text-[#FBF4E4]">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <p className="text-xs tracking-widest uppercase text-[#F2C96B]">Interactive Gong Resonance</p>
          <h3 className="font-display text-xl mt-1">Eight Voices of the Kulintang</h3>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-[#F2C96B]">
          <Volume2 className="w-4 h-4" />
          <span>{lastPlayed}</span>
        </span>
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 p-4 rounded-lg bg-[#2B060B] border border-[#D4A437]/30">
        {gongPitches.map((g, i) => (
          <button
            key={g.num}
            type="button"
            onClick={() => strikeGong(g.freq, g.name)}
            className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-[#4A0A12] hover:bg-[#8B0F1F] border border-[#D4A437]/45 transition-transform active:scale-95 cursor-pointer"
          >
            <div
              className="rounded-full bg-gradient-to-br from-[#F2C96B] via-[#D4A437] to-[#78520E] border-2 border-[#FBF4E4]/50 flex items-center justify-center shadow-inner"
              style={{ width: `${48 - i * 2}px`, height: `${48 - i * 2}px` }}
            >
              <div className="w-2.5 h-2.5 rounded-full bg-[#FBF4E4]/80" />
            </div>
            <span className="text-[11px] font-medium text-[#F2C96B] mt-2 tabular-nums">#{g.num}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between flex-wrap gap-3 text-xs text-[#F5EBD6]/75">
        <span>Note: Real Tugaya brass kulintang sets are tuned uniquely by ear within each family heirloom.</span>
        <span className="inline-flex items-center gap-1.5 text-[#F2C96B]">
          <Play className="w-3.5 h-3.5" />
          <span>Archival Singkil &amp; Kulintang field recordings slot ready</span>
        </span>
      </div>
    </div>
  );
};

export const DarangenPassageReader: React.FC = () => {
  const passages = [
    {
      title: 'Opening of Bembaran (Invocation)',
      maranao: 'Ino mambo a tig iran sa Bembaran a dalendeg a di kaalonan o ig...',
      english:
        'Thus it is sung of Bembaran, the noble kingdom beside shimmering waters, where counsel is weighed before anger and every guest enters beneath woven gold.',
      note: 'Classical Darangen openings invoke ancestral courtesy and establish the moral dignity of the court before conflict begins.',
    },
    {
      title: 'Counsel of Princess Lawanen',
      maranao: 'Di ka pakaperang ko maratabat o madakel ka so kalilintad i tamok o inged...',
      english:
        'Do not let pride wound the peace of the many, for harmony inside the community is the truest heirloom of the realm.',
      note: 'Highlights how female royal figures (potre / bai) anchor moral diplomacy throughout the epic.',
    },
  ];
  const [idx, setIdx] = useState(0);

  return (
    <div className="my-10 p-6 sm:p-8 rounded-xl border border-[#D4A437]/40 bg-[#4A0A12] text-[#FBF4E4]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <p className="text-xs tracking-widest uppercase text-[#F2C96B]">Read a Passage</p>
          <h3 className="font-display text-xl mt-1">Voices from the Darangen Epic</h3>
        </div>
        <div className="flex gap-2">
          {passages.map((p, i) => (
            <button
              key={p.title}
              type="button"
              onClick={() => setIdx(i)}
              className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
                idx === i ? 'bg-[#D4A437] text-[#2A070C]' : 'bg-[#2B060B] text-[#F5EBD6]/80 border border-[#D4A437]/30'
              }`}
            >
              Excerpt {i + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 rounded-lg bg-[#2B060B] border border-[#D4A437]/30 space-y-4">
        <p className="text-xs text-[#F2C96B] font-semibold">{passages[idx].title}</p>
        <p className="font-editorial italic text-xl text-[#F2C96B]/95 leading-relaxed">
          &ldquo;{passages[idx].maranao}&rdquo;
        </p>
        <p className="text-sm text-[#FBF4E4]/90 leading-relaxed">{passages[idx].english}</p>
        <p className="text-xs text-[#F5EBD6]/70 pt-2 border-t border-[#D4A437]/20">
          Chanter Note: {passages[idx].note}
        </p>
      </div>
    </div>
  );
};
