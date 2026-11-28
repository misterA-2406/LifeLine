import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  GitBranch,
  Mic,
  ShieldCheck,
} from 'lucide-react';
import type {
  InferenceAuditEntry,
  LocalModelCapability,
  TriageRecord,
} from '../../contracts';
import type { LoadingStep } from '../../hooks/useLifelineState';

interface HybridPipelineStageProps {
  loadingStep: LoadingStep;
  effectivelyOnline: boolean;
  forceLocal: boolean;
  localCapability: LocalModelCapability;
  lastRecord: TriageRecord | null;
  lastAudit?: InferenceAuditEntry;
  pendingSyncCount: number;
}

export const HybridPipelineStage: React.FC<HybridPipelineStageProps> = ({
  loadingStep,
  effectivelyOnline,
  forceLocal,
  localCapability,
  lastRecord,
  lastAudit,
  pendingSyncCount,
}) => {
  const predictedAiPath =
    !effectivelyOnline || forceLocal
      ? localCapability.status === 'available'
        ? 'On-Device Gemini Nano'
        : 'Local Deterministic Parser'
      : localCapability.status === 'available'
      ? 'On-Device Nano → Cloud Enrich'
      : 'Firebase AI / Cloud Gemini';

  const actualModeLabel = lastAudit
    ? lastAudit.actualMode === 'cloud'
      ? `Cloud Gemini (${lastAudit.latencyMs} ms)`
      : lastAudit.actualMode === 'on_device'
      ? `On-Device Nano (${lastAudit.latencyMs} ms)`
      : `Local Parser (${lastAudit.latencyMs} ms)`
    : predictedAiPath;

  const steps = [
    {
      num: '01',
      title: 'Field Capture',
      detail: lastRecord
        ? `${lastRecord.intakeChannel.toUpperCase()} · ${lastRecord.patientLabel}`
        : 'Voice, preset, or rapid vital shortcuts',
      Icon: Mic,
      active: loadingStep === 'capability',
      done: Boolean(lastRecord) && loadingStep === 'idle',
    },
    {
      num: '02',
      title: 'Pre-Flight & Hybrid AI',
      detail:
        loadingStep === 'capability'
          ? 'Checking airgap & Nano capability...'
          : loadingStep === 'inference'
          ? 'Extracting physiological observations...'
          : actualModeLabel,
      Icon: Cpu,
      active: loadingStep === 'capability' || loadingStep === 'inference',
      done: Boolean(lastAudit) && loadingStep === 'idle',
    },
    {
      num: '03',
      title: 'START_ADULT_V1',
      detail:
        loadingStep === 'protocol'
          ? 'Evaluating deterministic rule tree...'
          : lastRecord
          ? `${lastRecord.humanReview.effectiveUrgency} · ${lastRecord.deterministicTriage.triggeredRulePath.length} steps audited`
          : 'Deterministic priority (AI never assigns tag)',
      Icon: GitBranch,
      active: loadingStep === 'protocol',
      done: Boolean(lastRecord) && loadingStep === 'idle',
    },
    {
      num: '04',
      title: 'Write-Ahead Sync',
      detail: !effectivelyOnline
        ? `Airgapped · ${pendingSyncCount} queued in IndexedDB`
        : lastRecord
        ? lastRecord.syncState === 'synced'
          ? 'Committed IndexedDB → Cloud synced'
          : 'Committed to IndexedDB queue'
        : 'IndexedDB first · Firestore auto-flush',
      Icon: Database,
      active: false,
      done: Boolean(lastRecord) && loadingStep === 'idle',
    },
  ];

  return (
    <section
      aria-labelledby="hybrid-pipeline-heading"
      className="bg-[#FFFFFF] border border-[#DDD7CA] rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-[#ECE8DF]">
        <div className="space-y-1 max-w-3xl">
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#0E5A50] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hybrid Edge-to-Cloud Architecture</span>
          </div>
          <h1
            id="hybrid-pipeline-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#14191F]"
          >
            AI extracts observations. Deterministic clinical protocol assigns priority.
          </h1>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono shrink-0 bg-[#F6F4EE] border border-[#E2DDD2] rounded-xl px-3.5 py-2">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[#525D69] block">
              Active Route
            </span>
            <span className="font-semibold text-[#14191F]">{actualModeLabel}</span>
          </div>
        </div>
      </div>

      {/* 4-Stage Pipeline Grid */}
      <ol className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {steps.map((step, index) => {
          const Icon = step.Icon;
          return (
            <li
              key={step.num}
              className={`relative rounded-xl border px-3.5 py-2.5 transition-colors ${
                step.active
                  ? 'bg-[#EDF7F4] border-[#0E5A50]'
                  : step.done
                  ? 'bg-[#FAFAF7] border-[#CFD8D3]'
                  : 'bg-[#F6F4EE]/65 border-[#E6E1D6]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#0E5A50]">
                  {step.num} · {step.title}
                </span>
                <div className="flex items-center gap-1">
                  {step.done && !step.active ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0F6242]" aria-hidden="true" />
                  ) : (
                    <Icon
                      className={`w-3.5 h-3.5 ${
                        step.active ? 'text-[#0E5A50]' : 'text-[#525D69]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  {index < steps.length - 1 ? (
                    <ArrowRight
                      className="w-3 h-3 text-[#9CA3AF] hidden lg:inline"
                      aria-hidden="true"
                    />
                  ) : null}
                </div>
              </div>
              <div className="mt-1 text-[11px] font-mono text-[#525D69] leading-snug break-words">
                {step.detail}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
};
