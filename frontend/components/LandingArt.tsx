// Line illustrations for the landing sections: one stroke weight (1.5), currentColor lines, palette fills via CSS variables.
// All are decorative (aria-hidden); the text next to each carries the meaning.
const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const icon = (size: number) => ({ width: size, height: size, viewBox: "0 0 24 24", ...line, strokeWidth: 1.8, "aria-hidden": true });

/** Twelve bottles, three flagged: an illustration of products BPOM pulled, not a count. */
export function BottlesArt() {
  const flagged = [2, 7, 10];
  return (
    <svg viewBox="0 0 264 124" aria-hidden className="art">
      {Array.from({ length: 12 }, (_, i) => {
        const x = 12 + (i % 6) * 42, y = 8 + Math.floor(i / 6) * 60, bad = flagged.includes(i);
        return (
          <g key={i} {...line} stroke={bad ? "var(--bad-bd)" : "currentColor"}>
            <rect x={x + 7} y={y} width={12} height={8} rx={2} fill={bad ? "var(--bad-bg)" : "var(--surface)"} />
            <rect x={x} y={y + 8} width={26} height={40} rx={6} fill={bad ? "var(--bad-bg)" : "var(--surface)"} />
            <path d={`M${x + 6} ${y + 24}h14M${x + 6} ${y + 30}h10`} />
            {bad && <path d={`M${x + 18} ${y + 36}l8 8m0-8l-8 8`} strokeWidth={2} />}
          </g>
        );
      })}
    </svg>
  );
}

/** Five people, one highlighted: "about 1 in 5". */
export function PeopleArt({ small = false }: { small?: boolean }) {
  const n = small ? 3 : 5, w = small ? 66 : 230;
  return (
    <svg viewBox={`0 0 ${w} 96`} aria-hidden className="art">
      {Array.from({ length: n }, (_, i) => {
        const hi = i === (small ? 1 : 2), x = small ? 11 + i * 22 : 23 + i * 46;
        return (
          <g key={i} transform={small ? `translate(${x} 30) scale(0.62)` : `translate(${x} 18)`} {...line} fill={hi ? "var(--accent)" : "var(--surface)"} stroke={hi ? "var(--accent)" : "currentColor"}>
            <circle cx={0} cy={12} r={11} />
            <path d="M-20 64v-6a20 20 0 0 1 40 0v6Z" />
          </g>
        );
      })}
    </svg>
  );
}

/** A phone framing the ingredient list on the back of a bottle. */
export function PhoneScanArt() {
  return (
    <svg viewBox="0 0 240 170" aria-hidden className="art">
      <g {...line}>
        <rect x={128} y={22} width={74} height={128} rx={14} fill="var(--surface)" />
        <rect x={150} y={8} width={30} height={16} rx={4} fill="var(--surface)" />
        <path d="M140 62h50M140 72h44M140 82h50M140 92h36M140 102h46M140 112h30" opacity={0.55} />
        <rect x={34} y={18} width={96} height={142} rx={16} fill="var(--surface)" />
        <path d="M70 26h24" />
        <rect x={44} y={40} width={76} height={98} rx={8} fill="var(--sage)" stroke="none" opacity={0.55} />
        <path d="M52 60h56M52 70h50M52 80h56M52 90h40M52 100h52" />
        <path d="M48 52v-8h8M108 44h8v8M116 128v8h-8M56 136h-8v-8" stroke="var(--accent)" strokeWidth={2} />
        <path className="art-scan" d="M48 88h68" stroke="var(--scan)" strokeWidth={2} />
      </g>
    </svg>
  );
}

/** Ingredient bars getting shorter: lists usually run from most to least. */
export function BarsArt() {
  return (
    <svg viewBox="0 0 64 48" aria-hidden className="art">
      {[52, 40, 30, 22, 14].map((w, i) => <rect key={i} x={6} y={6 + i * 8} width={w} height={5} rx={2.5} fill={i ? "var(--sage-2)" : "var(--accent)"} />)}
    </svg>
  );
}


/** A notification-number badge, digits hidden: an example of where the code sits, not a real number. */
export function BadgeArt() {
  return (
    <svg viewBox="0 0 64 48" aria-hidden className="art">
      <rect x={4} y={13} width={56} height={22} rx={6} {...line} fill="var(--surface)" />
      <text x={11} y={28.5} fontSize={10} fontWeight={700} fill="currentColor">NA</text>
      <path d="M28 24h26" {...line} strokeDasharray="2 3" />
    </svg>
  );
}

export function MoonArt() {
  return (
    <svg viewBox="0 0 64 48" aria-hidden className="art">
      <path d="M38 8a17 17 0 1 0 14 26A14 14 0 0 1 38 8Z" {...line} fill="var(--sage-2)" />
    </svg>
  );
}

/** Sun on the left, moon on the right: one product in the morning, the other at night. */
export function SunMoonArt() {
  return (
    <svg viewBox="0 0 64 48" aria-hidden className="art">
      <g {...line}>
        <circle cx={17} cy={24} r={7} fill="var(--warn-bg)" />
        <path d="M17 11v3M17 34v3M4 24h3M27 24h3M8 15l2 2M24 31l2 2M8 33l2-2M24 17l2-2" />
        <path d="M32 8v32" strokeDasharray="2 3" opacity={0.6} />
        <path d="M50 14a10 10 0 1 0 8 16 8 8 0 0 1-8-16Z" fill="var(--sage-2)" />
      </g>
    </svg>
  );
}

// The hero's AI face (public/landing/face.webp, 760x950); coordinates below are pixels in that image.
const FACE_IMG = <image href="/landing/face.webp" width={760} height={950} />;

/** The landing face with acne dots per area and their counts: an example result, not a real one. */
export function FaceScanArt() {
  const dots: [number, number][] = [[318, 318], [398, 334], [470, 590], [362, 735]];
  const labels: [number, number, string][] = [[350, 326, "Dahi 2"], [470, 590, "Pipi 1"], [362, 735, "Dagu 1"]];
  return (
    <svg viewBox="90 30 740 830" className="art" aria-hidden>
      {FACE_IMG}
      <g stroke="var(--accent)" strokeWidth={3} strokeDasharray="4 8" fill="none">
        {labels.map(([x, y]) => <path key={y} d={`M${x + 22} ${y}H640`} />)}
      </g>
      {dots.map(([x, y]) => <circle key={x} cx={x} cy={y} r={13} fill="var(--accent)" stroke="#fff" strokeWidth={4} />)}
      <g fontSize={34} fontWeight={600} fill="currentColor">
        {labels.map(([, y, t]) => <text key={t} x={656} y={y + 12}>{t}</text>)}
      </g>
    </svg>
  );
}

/** The landing face with the T-zone (forehead band and nose) tinted. */
export function TZoneArt() {
  return (
    <svg viewBox="90 30 580 830" className="art" aria-hidden>
      {FACE_IMG}
      <path d="M250 290h260v62H410v236h-56V352H250Z" fill="var(--accent)" opacity={0.38} stroke="var(--accent)" strokeWidth={14} strokeLinejoin="round" />
    </svg>
  );
}

export const CheckIcon = ({ size = 18 }) => <svg {...icon(size)}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
export const AlertIcon = ({ size = 18 }) => <svg {...icon(size)}><path d="M12 7v6M12 16.5v.5" /><circle cx={12} cy={12} r={9} /></svg>;
export const RulesIcon = ({ size = 22 }) => (
  <svg {...icon(size)}><path d="M6 4h9l3 3v13H6Z" /><path d="M9 11l2 2 4-4M9 16h6" /></svg>
);
export const ResultIcon = ({ size = 22 }) => (
  <svg {...icon(size)}><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6Z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></svg>
);
export const CloudOffIcon = ({ size = 22 }) => (
  <svg {...icon(size)}><path d="M7 18h10a4 4 0 0 0 .7-7.9A6 6 0 0 0 6.3 9 4.5 4.5 0 0 0 7 18Z" /><path d="M4 4l16 16" /></svg>
);
export const DoctorIcon = ({ size = 22 }) => (
  <svg {...icon(size)}><circle cx={12} cy={12} r={9} /><path d="M12 8v8M8 12h8" /></svg>
);
export const QuizIcon = ({ size = 22 }) => (
  <svg {...icon(size)}><circle cx={12} cy={12} r={9} /><path d="M9.6 9.5a2.5 2.5 0 1 1 3.3 2.4c-.6.3-.9.8-.9 1.4v.4M12 16.6v.4" /></svg>
);
export const BoxIcon = ({ size = 22 }) => (
  <svg {...icon(size)}><path d="M4 8l8-4 8 4v8l-8 4-8-4Z" /><path d="M4 8l8 4 8-4M12 12v8" /></svg>
);
export const SunIcon = ({ size = 16 }) => (
  <svg {...icon(size)}><circle cx={12} cy={12} r={4} /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>
);
export const MoonIcon = ({ size = 16 }) => <svg {...icon(size)}><path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10Z" /></svg>;
export const ArrowIcon = ({ size = 18 }) => <svg {...icon(size)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
