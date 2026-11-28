import React from 'react';
import { GitBranch, ShieldCheck, Sparkles } from 'lucide-react';

interface FieldReadinessGuideProps {
  onSeedBatch?: () => Promise<void>;
}

const START_PROTOCOL_STEPS = [
  {
    step: '01 · Ambulation',
    rule: 'Can the patient walk?',
    outcome: 'MINOR (P3 · Green)',
    tone: 'text-[#0F6242] bg-[#ECFDF3] border-[#A6DEC2]',
  },
  {
    step: '02 · Respiration',
    rule: 'Apneic after airway open? Or RR > 30 /min?',
    outcome: 'EXPECTANT / IMMEDIATE',
    tone: 'text-[#B42318] bg-[#FEF3F2] border-[#F0B4AE]',
  },
  {
    step: '03 · Perfusion',
    rule: 'Radial pulse absent or cap refill > 2s?',
    outcome: 'IMMEDIATE (P1 · Red)',
    tone: 'text-[#B42318] bg-[#FEF3F2] border-[#F0B4AE]',
  },
  {
    step: '04 · Mental Status',
    rule: 'Fails to obey simple commands?',
    outcome: 'IMMEDIATE / DELAYED',
    tone: 'text-[#9A5504] bg-[#FFFAEB] border-[#F2C97D]',
  },
];

export const FieldReadinessGuide: React.FC<FieldReadinessGuideProps> = ({
  onSeedBatch,
}) => {
  return (
    <section
      data-testid="empty-state-panel"
      aria-labelledby="readiness-guide-heading"
      className="h-full bg-[#FFFFFF] border border-[#DDD7CA] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#0E5A50] font-semibold flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Protocol Reference &amp; Readiness</span>
            </div>
            <h2
              id="readiness-guide-heading"
              className="mt-1 font-display text-lg font-bold text-[#14191F]"
            >
              Awaiting Field Observation
            </h2>
            <p className="text-xs text-[#525D69] mt-0.5 leading-relaxed">
              Select a scenario preset or dictate vitals on the left. Every record runs through the audited START_ADULT_V1 clinical decision tree.
            </p>
          </div>
        </div>

        <ol className="space-y-2">
          {START_PROTOCOL_STEPS.map((item) => (
            <li
              key={item.step}
              className="rounded-xl bg-[#F6F4EE]/75 border border-[#E2DDD2] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div>
                <span className="font-mono font-semibold text-[#14191F]">{item.step}</span>
                <span className="text-[#525D69] ml-2">{item.rule}</span>
              </div>
              <span
                className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md border ${item.tone}`}
              >
                {item.outcome}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="pt-4 border-t border-[#ECE8DF] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#525D69]">
          <ShieldCheck className="w-4 h-4 text-[#0E5A50] shrink-0" aria-hidden="true" />
          <span>Supervisor override &amp; confirmation remain active on every card.</span>
        </div>

        {onSeedBatch ? (
          <button
            type="button"
            onClick={() => void onSeedBatch()}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#F6F4EE] border border-[#D5CFC2] hover:border-[#0E5A50] text-xs font-semibold text-[#0E5A50] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Seed 4-Casualty Drill</span>
          </button>
        ) : null}
      </div>
    </section>
  );
};
