interface IECIGaugeProps {
  score: number;
  label: string;
  size?: 'sm' | 'lg';
}

export function IECIGauge({ score, label, size = 'sm' }: IECIGaugeProps) {
  const getColor = (s: number) => (s >= 75 ? '#10b981' : s >= 50 ? '#f59e0b' : '#ef4444');
  const c = getColor(score);
  const cx = 100,
    cy = 105,
    r = 72;

  const toXY = (deg: number) => ({
    x: cx + r * Math.cos((deg * Math.PI) / 180),
    y: cy + r * Math.sin((deg * Math.PI) / 180),
  });

  const arcPath = (from: number, to: number) => {
    const s = toXY(from),
      e = toXY(to);
    const large = Math.abs(to - from) > 180 ? 1 : 0;
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
  };

  const needleAngle = -135 + (score / 100) * 270;
  const nx = cx + (r - 18) * Math.cos((needleAngle * Math.PI) / 180);
  const ny = cy + (r - 18) * Math.sin((needleAngle * Math.PI) / 180);

  const w = size === 'lg' ? 280 : 200;
  const h = size === 'lg' ? 180 : 130;

  return (
    <div className="flex flex-col items-center">
      <svg width={w} height={h} viewBox="0 0 200 130">
        <path d={arcPath(-135, 135)} fill="none" stroke="rgba(139,92,246,0.1)" strokeWidth="10" strokeLinecap="round" />
        <path
          d={arcPath(-135, needleAngle)}
          fill="none"
          stroke={c}
          strokeWidth="10"
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 6px ${c})` }}
        />
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="white" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        <circle cx={cx} cy={cy} r="5" fill="rgba(124,58,237,0.9)" stroke="white" strokeWidth="1.5" />
        <text x={cx} y={cy - 20} textAnchor="middle" fill={c} fontSize="30" fontWeight="bold" fontFamily="DM Mono, monospace">
          {score}
        </text>
        <text x={cx} y={cy - 5} textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="Sora, sans-serif">
          {label}
        </text>
      </svg>
      <p style={{ fontSize: 10, color: '#64748b', letterSpacing: '0.1em' }}>I.E.C.I.™</p>
    </div>
  );
}
