import React from 'react';

export const LandapDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`w-full overflow-hidden ${className}`} aria-hidden="true">
    <div className="h-2.5 w-full landap-band-bg opacity-90" />
    <div className="h-px w-full bg-[#D4A437]/50" />
  </div>
);

export const OkirHeaderDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center gap-4 my-4 ${className}`} aria-hidden="true">
    <span className="h-px flex-1 max-w-[120px] bg-gradient-to-r from-transparent to-[#D4A437]/70" />
    <svg viewBox="0 0 120 28" className="w-24 h-6 text-[#D4A437]" fill="none">
      <path
        d="M60 4C53 4 49 10 43 13C36 16 28 11 21 14C15 16.5 12 22 6 22M60 4C67 4 71 10 77 13C84 16 92 11 99 14C105 16.5 108 22 114 22"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M44 13C41 8 34 7 31 10.5C29 13 32 16.5 36 16M76 13C79 8 86 7 89 10.5C91 13 88 16.5 84 16"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <polygon points="60,8 65,14 60,20 55,14" fill="currentColor" opacity="0.85" />
    </svg>
    <span className="h-px flex-1 max-w-[120px] bg-gradient-to-l from-transparent to-[#D4A437]/70" />
  </div>
);

export const OkirCornerFlourish: React.FC<{ className?: string; flip?: boolean }> = ({
  className = '',
  flip = false,
}) => (
  <svg
    viewBox="0 0 64 64"
    className={`w-10 h-10 text-[#D4A437]/70 pointer-events-none ${flip ? '-scale-x-100' : ''} ${className}`}
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M6 56V20C6 12.268 12.268 6 20 6H56"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path
      d="M12 42C12 29 19 20 30 16C25 22 26 29 33 29C38 29 41 24 39 19"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <circle cx="14" cy="14" r="2.2" fill="currentColor" />
  </svg>
);

export const SarimanokSvg: React.FC<{ className?: string }> = ({ className = 'w-44 h-44' }) => (
  <svg viewBox="0 0 220 200" className={className} fill="none" role="img" aria-label="Sarimanok royal motif illustration">
    <defs>
      <linearGradient id="goldGradSari" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F2C96B" />
        <stop offset="55%" stopColor="#D4A437" />
        <stop offset="100%" stopColor="#9D6B14" />
      </linearGradient>
    </defs>
    {/* Tail Plumes (Okir Scrolls) */}
    <path
      d="M112 115C142 98 175 74 196 42C182 72 162 92 142 104C168 102 192 92 208 76C190 102 164 118 136 122C162 128 184 128 202 118C180 140 148 144 114 134"
      stroke="url(#goldGradSari)"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="#8B0F1F"
      fillOpacity="0.22"
    />
    {/* Body & Wing */}
    <path
      d="M72 106C82 88 106 86 122 100C132 110 128 132 106 138C86 144 68 128 72 106Z"
      fill="#8B0F1F"
      stroke="url(#goldGradSari)"
      strokeWidth="2.5"
    />
    <path
      d="M84 106C98 98 118 104 124 116C110 120 96 118 84 106Z"
      fill="url(#goldGradSari)"
      opacity="0.85"
    />
    {/* Neck & Head */}
    <path
      d="M82 102C74 84 74 62 62 52C52 44 42 50 44 60C46 68 58 72 64 84"
      fill="#8B0F1F"
      stroke="url(#goldGradSari)"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    {/* Crown Crest */}
    <path
      d="M52 46C48 30 62 22 76 28C66 32 64 40 66 48M60 44C62 28 78 24 88 34C78 36 74 42 74 48"
      stroke="url(#goldGradSari)"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    {/* Beak & Fish */}
    <path d="M44 56L26 60L45 64" fill="url(#goldGradSari)" />
    <path
      d="M24 64C16 74 16 90 28 96C34 86 34 74 24 64Z"
      fill="#1E7F74"
      stroke="url(#goldGradSari)"
      strokeWidth="1.8"
    />
    {/* Legs & Pedestal */}
    <path d="M92 138V166M106 138V166M74 166H126" stroke="url(#goldGradSari)" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="54" cy="54" r="2.2" fill="#FBF4E4" />
  </svg>
);

export const PakoRabongSvg: React.FC<{ className?: string }> = ({ className = 'w-44 h-44' }) => (
  <svg viewBox="0 0 220 200" className={className} fill="none" role="img" aria-label="Pako Rabong fern scroll okir motif">
    <path
      d="M110 176V52"
      stroke="#D4A437"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M110 148C86 146 62 130 58 106C54 88 68 74 82 80C92 84 94 96 84 102C76 106 70 100 72 92"
      stroke="#F2C96B"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M110 148C134 146 158 130 162 106C166 88 152 74 138 80C128 84 126 96 136 102C144 106 150 100 148 92"
      stroke="#F2C96B"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M110 106C88 102 74 84 78 64C82 48 98 42 106 52C112 58 108 70 98 70"
      stroke="#D4A437"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <path
      d="M110 106C132 102 146 84 142 64C138 48 122 42 114 52C108 58 112 70 122 70"
      stroke="#D4A437"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <path d="M110 52C102 34 110 20 110 20C110 20 118 34 110 52Z" fill="#8B0F1F" stroke="#F2C96B" strokeWidth="2" />
    <path d="M68 176H152" stroke="#D4A437" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export const NagaSvg: React.FC<{ className?: string }> = ({ className = 'w-44 h-44' }) => (
  <svg viewBox="0 0 220 200" className={className} fill="none" role="img" aria-label="Naga sea-serpent okir motif">
    <path
      d="M28 136C48 110 72 146 96 120C120 94 144 132 168 104C184 86 190 66 174 52C160 40 142 50 146 66C150 78 164 78 172 68"
      stroke="#F2C96B"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M42 144C62 124 84 152 108 128C132 104 152 138 178 114"
      stroke="#1E7F74"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path d="M174 52L198 44L188 64" fill="#D4A437" />
    <path d="M158 46C152 32 162 22 174 26" stroke="#D4A437" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="166" cy="54" r="2.5" fill="#8B0F1F" stroke="#FBF4E4" strokeWidth="1" />
  </svg>
);

export const LakeLanaoMapSvg: React.FC<{
  activeDomain: string;
  onSelectDomain: (domain: string) => void;
}> = ({ activeDomain, onSelectDomain }) => {
  const domains = [
    { id: 'Baloi', cx: 155, cy: 48, label: 'Baloi', desc: 'Northern gateway guarding river trade & highland passes.' },
    { id: 'Bayabao', cx: 215, cy: 112, label: 'Bayabao', desc: 'Eastern lakeside basin encompassing Marawi & heritage centers.' },
    { id: 'Masiu', cx: 175, cy: 172, label: 'Masiu', desc: 'Southern-eastern shoreline renowned for oral law and weaving.' },
    { id: 'Onayan', cx: 92, cy: 146, label: 'Onayan', desc: 'Western & southern shores anchored by Tugaya artisan guilds.' },
  ];

  return (
    <div className="relative w-full max-w-md mx-auto">
      <svg viewBox="0 0 300 230" className="w-full h-auto" role="img" aria-label="Interactive map of Lake Lanao and the Four Principal Domains">
        {/* Highland Terrain Frame */}
        <rect x="6" y="6" width="288" height="218" rx="14" fill="#4A0A12" stroke="#D4A437" strokeWidth="1.2" strokeOpacity="0.6" />
        {/* Topographic Contour Rings */}
        <ellipse cx="150" cy="118" rx="108" ry="80" stroke="#D4A437" strokeOpacity="0.18" strokeDasharray="4 4" fill="none" />
        <ellipse cx="150" cy="118" rx="84" ry="62" stroke="#D4A437" strokeOpacity="0.28" fill="none" />
        {/* Lake Lanao (Ranao) Water Body */}
        <path
          d="M110 86C132 72 178 76 190 98C202 120 186 154 154 158C122 162 94 146 92 122C90 104 96 94 110 86Z"
          fill="#1E7F74"
          fillOpacity="0.72"
          stroke="#F2C96B"
          strokeWidth="1.6"
        />
        <text x="142" y="118" textAnchor="middle" fill="#FBF4E4" fontSize="11" fontFamily="Cinzel, serif" letterSpacing="1.5">
          RANAO
        </text>
        <text x="142" y="131" textAnchor="middle" fill="#F2C96B" fontSize="7.5" letterSpacing="1">
          700m ASL
        </text>

        {/* Federated Domain Markers */}
        {domains.map((d) => {
          const isActive = activeDomain === d.id;
          return (
            <g
              key={d.id}
              onClick={() => onSelectDomain(d.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectDomain(d.id);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`Inspect ${d.label} domain`}
              className="cursor-pointer focus:outline-none"
            >
              <circle
                cx={d.cx}
                cy={d.cy}
                r={isActive ? 14 : 10}
                fill={isActive ? '#D4A437' : '#8B0F1F'}
                fillOpacity={isActive ? 0.3 : 0.6}
                stroke="#F2C96B"
                strokeWidth={isActive ? 1.8 : 1}
              />
              <circle cx={d.cx} cy={d.cy} r="4.5" fill={isActive ? '#F2C96B' : '#FBF4E4'} />
              <text
                x={d.cx}
                y={d.cy - 15}
                textAnchor="middle"
                fill={isActive ? '#F2C96B' : '#F5F1EA'}
                fontSize="10"
                fontWeight={isActive ? '700' : '500'}
                fontFamily="Cinzel, serif"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
