import type { Art } from "@/lib/types";

// Hand-built flat illustrations: consistent, light and clearly not AI-generated images.
const PALETTES: Record<Art, { sky: [string, string]; accent: string; machine: string }> = {
  line: { sky: ["#0f2a2a", "#123b39"], accent: "#f5b83d", machine: "#2f6f69" },
  warehouse: { sky: ["#1b2233", "#24304a"], accent: "#7cc4ff", machine: "#3d5a80" },
  cobot: { sky: ["#221a33", "#2f2347"], accent: "#c4a5ff", machine: "#5b4b8a" },
  mezzanine: { sky: ["#2a1e12", "#3a2a17"], accent: "#ffb15c", machine: "#8a5a2b" },
  lab: { sky: ["#13243a", "#173252"], accent: "#ff8fb3", machine: "#2c5c8f" },
  packing: { sky: ["#14281c", "#1b3626"], accent: "#9be37c", machine: "#3c7a4f" },
};

export function FactoryArt({ art, className }: { art: Art; className?: string }) {
  const p = PALETTES[art];
  const id = `g-${art}`;
  return (
    <svg viewBox="0 0 400 220" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sky[0]} />
          <stop offset="1" stopColor={p.sky[1]} />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill={`url(#${id})`} />
      {/* roof trusses */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M${i * 80 - 20} 0 L${i * 80 + 20} 40 L${i * 80 + 60} 0`} stroke="white" strokeOpacity=".06" fill="none" strokeWidth="2" />
      ))}
      {/* hanging lights */}
      {[60, 200, 340].map((x) => (
        <g key={x}>
          <line x1={x} y1="0" x2={x} y2="34" stroke="white" strokeOpacity=".15" />
          <path d={`M${x - 12} 40 h24 l-6 -6 h-12z`} fill="white" fillOpacity=".25" />
          <ellipse cx={x} cy="44" rx="40" ry="6" fill={p.accent} fillOpacity=".08" />
        </g>
      ))}
      {/* floor */}
      <rect y="168" width="400" height="52" fill="black" fillOpacity=".25" />
      <rect y="168" width="400" height="3" fill={p.accent} fillOpacity=".9" />
      <path d="M0 196 H400" stroke={p.accent} strokeOpacity=".35" strokeDasharray="14 10" strokeWidth="3" />

      {art === "line" && (
        <g>
          <rect x="40" y="120" width="300" height="14" rx="3" fill={p.machine} />
          {[60, 100, 140, 180, 220, 260, 300].map((x) => (
            <circle key={x} cx={x} cy="134" r="5" fill="black" fillOpacity=".35" />
          ))}
          {[80, 150, 230].map((x) => (
            <rect key={x} x={x} y="98" width="34" height="22" rx="3" fill="#e9dcc4" />
          ))}
          <rect x="280" y="70" width="70" height="98" rx="6" fill={p.machine} />
          <rect x="292" y="84" width="46" height="26" rx="3" fill="black" fillOpacity=".3" />
          <circle cx="300" cy="128" r="6" fill={p.accent} />
          <circle cx="320" cy="128" r="6" fill="#ef4444" />
          <rect x="140" y="134" width="8" height="34" fill={p.machine} />
          <rect x="250" y="134" width="8" height="34" fill={p.machine} />
        </g>
      )}
      {art === "warehouse" && (
        <g>
          {[30, 150].map((x) => (
            <g key={x}>
              <rect x={x} y="60" width="100" height="108" fill="none" stroke={p.machine} strokeWidth="5" />
              {[90, 125].map((y) => (
                <rect key={y} x={x} y={y} width="100" height="5" fill={p.machine} />
              ))}
              {[0, 1, 2].map((i) => (
                <rect key={i} x={x + 8 + i * 30} y="68" width="24" height="20" fill="#e9dcc4" opacity=".9" />
              ))}
              {[0, 1].map((i) => (
                <rect key={i} x={x + 14 + i * 40} y="102" width="30" height="22" fill="#d6c3a0" />
              ))}
            </g>
          ))}
          <rect x="285" y="120" width="70" height="36" rx="6" fill={p.accent} />
          <rect x="300" y="96" width="30" height="26" rx="4" fill={p.accent} fillOpacity=".7" />
          <rect x="268" y="112" width="6" height="50" fill="#94a3b8" />
          <circle cx="300" cy="160" r="8" fill="#111" />
          <circle cx="342" cy="160" r="8" fill="#111" />
        </g>
      )}
      {art === "cobot" && (
        <g>
          <rect x="60" y="130" width="280" height="12" rx="3" fill={p.machine} />
          <rect x="170" y="112" width="60" height="18" rx="4" fill="#e5e7eb" />
          <path d="M200 112 L200 80 L250 58 L282 82" stroke="#e5e7eb" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="200" cy="80" r="10" fill={p.accent} />
          <circle cx="250" cy="58" r="9" fill={p.accent} />
          <path d="M282 82 l10 14 M282 82 l-4 17" stroke="#e5e7eb" strokeWidth="5" strokeLinecap="round" />
          <rect x="96" y="104" width="30" height="26" rx="3" fill="#e9dcc4" />
          <circle cx="90" cy="70" r="12" fill="#f1c9a5" />
          <rect x="78" y="84" width="24" height="46" rx="8" fill={p.accent} fillOpacity=".8" />
        </g>
      )}
      {art === "mezzanine" && (
        <g>
          <rect x="40" y="80" width="240" height="10" fill={p.machine} />
          {[50, 150, 260].map((x) => (
            <rect key={x} x={x} y="90" width="8" height="78" fill={p.machine} />
          ))}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <line key={i} x1={44 + i * 24} y1="60" x2={44 + i * 24} y2="80" stroke={p.accent} strokeWidth="3" />
          ))}
          <line x1="40" y1="60" x2="280" y2="60" stroke={p.accent} strokeWidth="4" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line key={i} x1={300} y1={168 - i * 16} x2={330} y2={168 - i * 16} stroke="#cbd5e1" strokeWidth="4" />
          ))}
          <line x1="300" y1="168" x2="300" y2="70" stroke="#cbd5e1" strokeWidth="4" />
          <line x1="330" y1="168" x2="330" y2="70" stroke="#cbd5e1" strokeWidth="4" />
          <circle cx="200" cy="46" r="10" fill="#f1c9a5" />
          <rect x="190" y="56" width="20" height="24" rx="6" fill={p.accent} />
        </g>
      )}
      {art === "lab" && (
        <g>
          <rect x="40" y="120" width="320" height="10" rx="2" fill={p.machine} />
          {[70, 110, 150, 190, 230, 270, 310].map((x, i) => (
            <g key={x}>
              <rect x={x - 9} y={86} width="18" height="34" rx="5" fill={i === 4 ? "#ef4444" : "#e2f2ff"} fillOpacity=".9" />
              <rect x={x - 5} y={78} width="10" height="9" rx="2" fill={p.accent} />
            </g>
          ))}
          <rect x="60" y="40" width="120" height="30" rx="4" fill="black" fillOpacity=".3" />
          <polyline points="66,62 86,58 106,60 126,52 146,44 170,30" stroke={p.accent} strokeWidth="3" fill="none" />
          <rect x="130" y="130" width="8" height="38" fill={p.machine} />
          <rect x="262" y="130" width="8" height="38" fill={p.machine} />
        </g>
      )}
      {art === "packing" && (
        <g>
          <rect x="50" y="118" width="190" height="12" rx="2" fill={p.machine} />
          {[70, 120, 170].map((x) => (
            <rect key={x} x={x} y="92" width="38" height="26" rx="2" fill="#e9dcc4" />
          ))}
          <path d="M100 92 l19 -10 l19 10" fill="#d6c3a0" />
          <circle cx="290" cy="74" r="12" fill="#f1c9a5" />
          <path d="M278 88 q12 -4 24 0 l6 40 h-34z" fill={p.accent} />
          <path d="M282 96 q-20 10 -36 26" stroke={p.accent} strokeWidth="8" strokeLinecap="round" fill="none" />
          <rect x="268" y="128" width="10" height="40" fill="#334155" />
          <rect x="292" y="128" width="10" height="40" fill="#334155" />
          <rect x="110" y="130" width="8" height="38" fill={p.machine} />
        </g>
      )}
    </svg>
  );
}
