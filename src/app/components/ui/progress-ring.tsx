/** anel de progresso pequeno, de 0 a 1, ao lado de "você viu X de Y" */
export function ProgressRing({ value, size = 18 }: { value: number; size?: number }) {
  const radius = 7;
  const circumference = 2 * Math.PI * radius;
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true" className="-rotate-90 shrink-0">
      <circle cx={9} cy={9} r={radius} fill="none" strokeWidth={2.5} className="stroke-foreground/15" />
      <circle
        cx={9}
        cy={9}
        r={radius}
        fill="none"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - value)}
        className="stroke-brand-orange"
      />
    </svg>
  );
}
