export function ChartTooltipContent({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: 'rgba(10,7,25,0.97)',
        border: '1px solid rgba(139,92,246,0.3)',
        borderRadius: 10,
        padding: '8px 12px',
        fontFamily: 'DM Mono, monospace',
        fontSize: 12,
      }}
    >
      <p style={{ color: '#64748b', marginBottom: 4, fontSize: 11 }}>{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color || '#a78bfa' }}>
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
}
