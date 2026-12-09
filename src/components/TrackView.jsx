import { useMemo } from 'react';

// Tracé épuré du circuit (SVG, sans fond de carte) avec le solex et sa vitesse.
const W = 1000;
const H = 1000;
const PAD = 70;

const DOT = {
  track: '#2bd47d',
  pit: '#3b9cff',
  stopped: '#ff9d2e',
  alert: '#ff9d2e',
  signal: '#ff3b3b',
  waiting: '#8b93a3',
};

export default function TrackView({ circuit, snapshot }) {
  const proj = useMemo(() => {
    const pts = [...(circuit?.track || []), ...(circuit?.pit || [])];
    if (pts.length < 2) return null;
    const lat0 = (pts.reduce((s, p) => s + p[0], 0) / pts.length) * (Math.PI / 180);
    const k = Math.cos(lat0);
    const xs = pts.map((p) => p[1] * k);
    const ys = pts.map((p) => -p[0]);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const scale = Math.min((W - 2 * PAD) / (maxX - minX || 1e-9), (H - 2 * PAD) / (maxY - minY || 1e-9));
    const ox = (W - (maxX - minX) * scale) / 2;
    const oy = (H - (maxY - minY) * scale) / 2;
    return ([lat, lon]) => [ox + (lon * k - minX) * scale, oy + (-lat - minY) * scale];
  }, [circuit?.track, circuit?.pit]);

  if (!proj) {
    return <div className="trackview empty">Aucun tracé de circuit</div>;
  }

  const path = (pts, closed) =>
    pts.map((p, i) => `${i ? 'L' : 'M'}${proj(p).map((v) => v.toFixed(1)).join(',')}`).join('') + (closed ? 'Z' : '');

  const sf = circuit.startFinish;
  const last = snapshot.lastPoint;
  const dot = last ? proj([last.lat, last.lon]) : null;
  const color = DOT[snapshot.status] || DOT.track;
  const speed = last ? Math.round(snapshot.speedKmh) : null;
  // Étiquette côté intérieur de l'écran pour ne pas sortir du cadre
  const labelLeft = dot && dot[0] > W * 0.62;
  const labelUp = dot && dot[1] > H * 0.85;

  return (
    <svg className="trackview" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
      {circuit.pit?.length >= 3 && (
        <path d={path(circuit.pit, true)} fill="rgba(59,156,255,0.18)" stroke="#3b9cff" strokeWidth="4" strokeDasharray="14 10" />
      )}
      <path d={path(circuit.track, true)} fill="none" stroke="#3a404d" strokeWidth="34" strokeLinejoin="round" strokeLinecap="round" />
      <path d={path(circuit.track, true)} fill="none" stroke="#8b93a3" strokeWidth="4" strokeLinejoin="round" strokeDasharray="2 18" strokeLinecap="round" />
      {sf?.a && sf?.b && (() => {
        const [x1, y1] = proj(sf.a);
        const [x2, y2] = proj(sf.b);
        return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffd23f" strokeWidth="10" strokeLinecap="round" />;
      })()}
      {snapshot.trail.length > 1 && (
        <path d={path(snapshot.trail, false)} fill="none" stroke={color} strokeOpacity="0.55" strokeWidth="12" strokeLinejoin="round" strokeLinecap="round" />
      )}
      {dot && (
        <g className={snapshot.status === 'signal' ? 'tv-lost' : ''}>
          <circle cx={dot[0]} cy={dot[1]} r="38" fill={color} opacity="0.25" />
          <circle cx={dot[0]} cy={dot[1]} r="22" fill={color} stroke="#fff" strokeWidth="6" />
          <text
            x={dot[0] + (labelLeft ? -48 : 48)}
            y={dot[1] + (labelUp ? -40 : 22)}
            textAnchor={labelLeft ? 'end' : 'start'}
            className="tv-speed"
          >
            {speed}<tspan className="tv-unit"> km/h</tspan>
          </text>
        </g>
      )}
    </svg>
  );
}
