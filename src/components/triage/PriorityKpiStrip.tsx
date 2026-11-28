import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { TriageUrgency } from '../../contracts';

interface PriorityKpiStripProps {
  counts: Record<TriageUrgency, number>;
  onFilterByUrgency: (urgency: TriageUrgency) => void;
}

const KPI_CONFIG: Array<{
  urgency: TriageUrgency;
  label: string;
  subtitle: string;
  dotColor: string;
  textColor: string;
  barColor: string;
}> = [
  {
    urgency: 'IMMEDIATE',
    label: 'Immediate',
    subtitle: 'P1 · Red Tag',
    dotColor: 'bg-[#B42318]',
    textColor: 'text-[#B42318]',
    barColor: 'bg-[#B42318]',
  },
  {
    urgency: 'DELAYED',
    label: 'Delayed',
    subtitle: 'P2 · Yellow Tag',
    dotColor: 'bg-[#D97706]',
    textColor: 'text-[#9A5504]',
    barColor: 'bg-[#D97706]',
  },
  {
    urgency: 'MINOR',
    label: 'Minor',
    subtitle: 'P3 · Green Tag',
    dotColor: 'bg-[#0F6242]',
    textColor: 'text-[#0F6242]',
    barColor: 'bg-[#0F6242]',
  },
  {
    urgency: 'EXPECTANT',
    label: 'Expectant',
    subtitle: 'P4 · Black Tag',
    dotColor: 'bg-[#475467]',
    textColor: 'text-[#364152]',
    barColor: 'bg-[#475467]',
  },
];

export const PriorityKpiStrip: React.FC<PriorityKpiStripProps> = ({
  counts,
  onFilterByUrgency,
}) => {
  const total =
    counts.IMMEDIATE + counts.DELAYED + counts.MINOR + counts.EXPECTANT;

  return (
    <section
      aria-labelledby="kpi-strip-heading"
      className="bg-[#FFFFFF] border border-[#DDD7CA] rounded-2xl overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b border-[#ECE8DF] flex flex-wrap items-baseline justify-between gap-3">
        <h2
          id="kpi-strip-heading"
          className="text-xs font-mono uppercase tracking-[0.12em] font-semibold text-[#525D69]"
        >
          Incident Casualty Priority Ledger
        </h2>
        <span className="text-xs font-mono tabular-nums text-[#14191F] font-medium">
          {total} {total === 1 ? 'casualty' : 'casualties'} logged in incident
        </span>
      </div>

      {/* Unified Architectural 4-Column Ledger */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-[#ECE8DF]">
        {KPI_CONFIG.map((cfg) => {
          const val = counts[cfg.urgency];
          const pct = total > 0 ? Math.round((val / total) * 100) : 0;
          return (
            <button
              key={cfg.urgency}
              type="button"
              onClick={() => onFilterByUrgency(cfg.urgency)}
              className="group text-left px-5 py-4 hover:bg-[#F6F4EE]/75 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold uppercase tracking-wider flex items-center gap-2 ${cfg.textColor}`}>
                  <span aria-hidden="true" className={`w-2 h-2 rounded-full ${cfg.dotColor}`} />
                  {cfg.label}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#525D69]">
                  {pct}%
                </span>
              </div>

              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-3xl font-bold font-mono tabular-nums text-[#14191F]">
                  {val}
                </span>
                <span className="text-[11px] text-[#525D69] group-hover:text-[#0E5A50] flex items-center gap-1 transition-colors">
                  <span>{cfg.subtitle}</span>
                  <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Integrated Proportional Density Bar */}
      <div className="px-5 py-3 bg-[#F6F4EE]/60 border-t border-[#ECE8DF] flex flex-col sm:flex-row sm:items-center gap-3">
        <div
          className="h-2.5 flex-1 rounded-full bg-[#E5E0D5] overflow-hidden flex"
          role="img"
          aria-label={`Casualty breakdown: ${counts.IMMEDIATE} Immediate, ${counts.DELAYED} Delayed, ${counts.MINOR} Minor, ${counts.EXPECTANT} Expectant`}
        >
          {total === 0 ? (
            <div className="w-full h-full bg-[#E5E0D5]" />
          ) : (
            KPI_CONFIG.map((cfg) => {
              const pct = (counts[cfg.urgency] / total) * 100;
              if (pct <= 0) return null;
              return (
                <div
                  key={cfg.urgency}
                  style={{ width: `${pct}%` }}
                  className={`${cfg.barColor} h-full transition-all duration-300`}
                  title={`${cfg.label}: ${counts[cfg.urgency]} (${pct.toFixed(1)}%)`}
                />
              );
            })
          )}
        </div>
        <span className="text-[11px] font-mono text-[#525D69] shrink-0">
          Select any priority tier to inspect filtered queue
        </span>
      </div>
    </section>
  );
};
