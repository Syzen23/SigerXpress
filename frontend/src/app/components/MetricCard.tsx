"use client";

interface MetricCardProps {
  icon: string;
  label: string;
  value: string | number;
  unit?: string;
}

export default function MetricCard({ icon, label, value, unit }: MetricCardProps) {
  return (
    <div className="glass-card p-5 flex flex-col gap-2 animate-fade-in-up">
      <div className="flex items-center gap-2">
        <span className="text-lg">{icon}</span>
        <span className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">
          {label}
        </span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold text-[var(--color-text)]">{value}</span>
        {unit && (
          <span className="text-sm text-[var(--color-text-secondary)]">{unit}</span>
        )}
      </div>
    </div>
  );
}
