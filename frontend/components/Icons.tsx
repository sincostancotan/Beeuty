type P = { size?: number };
const base = (size: number) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true });

export const CameraIcon = ({ size = 22 }: P) => (
  <svg {...base(size)}><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2a1 1 0 0 0 .8-.4l.9-1.2a1 1 0 0 1 .8-.4h3.6a1 1 0 0 1 .8.4l.9 1.2a1 1 0 0 0 .8.4h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5Z" /><circle cx="12" cy="12.5" r="3.4" /></svg>
);

export const FaceIcon = ({ size = 22 }: P) => (
  <svg {...base(size)}><path d="M5 8V6.5A1.5 1.5 0 0 1 6.5 5H8M16 5h1.5A1.5 1.5 0 0 1 19 6.5V8M19 16v1.5a1.5 1.5 0 0 1-1.5 1.5H16M8 19H6.5A1.5 1.5 0 0 1 5 17.5V16" /><circle cx="9.3" cy="10.8" r=".6" fill="currentColor" /><circle cx="14.7" cy="10.8" r=".6" fill="currentColor" /><path d="M9.2 14.6c.7.8 1.7 1.2 2.8 1.2s2.1-.4 2.8-1.2" /></svg>
);

export const LabelIcon = ({ size = 22 }: P) => (
  <svg {...base(size)}><path d="M4 8V6.5A1.5 1.5 0 0 1 5.5 5H8M16 5h2.5A1.5 1.5 0 0 1 20 6.5V8M20 16v1.5a1.5 1.5 0 0 1-1.5 1.5H16M8 19H5.5A1.5 1.5 0 0 1 4 17.5V16" /><path d="M8 10h8M8 12.5h8M8 15h5" /></svg>
);
