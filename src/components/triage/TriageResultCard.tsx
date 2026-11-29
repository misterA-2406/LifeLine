import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Edit3,
  ShieldCheck,
} from 'lucide-react';
import {
  TRIAGE_URGENCY_META,
  type InferenceAuditEntry,
  type TriageRecord,
  type TriageUrgency,
} from '../../contracts';
import { getInferenceProvenance } from '../../lib/ai/provenance';

interface TriageResultCardProps {
  record: TriageRecord;
  audit?: InferenceAuditEntry;
  onConfirm: (recordId: string) => Promise<void>;
  onOverride: (recordId: string, urgency: TriageUrgency, reason: string) => Promise<void>;
}

const URGENCY_STYLES: Record<
  TriageUrgency,
  {
    border: string;
    headerText: string;
    topBar: string;
    washBg: string;
  }
> = {
  IMMEDIATE: {
    border: 'border-[#F0B4AE]',
    headerText: 'text-[#B42318]',
    topBar: 'bg-[#B42318]',
    washBg: 'bg-[#FEF3F2]',
  },
  DELAYED: {
    border: 'border-[#F2C97D]',
    headerText: 'text-[#9A5504]',
    topBar: 'bg-[#D97706]',
    washBg: 'bg-[#FFFAEB]',
  },
  MINOR: {
    border: 'border-[#A6DEC2]',
    headerText: 'text-[#0F6242]',
    topBar: 'bg-[#0F6242]',
    washBg: 'bg-[#ECFDF3]',
  },
  EXPECTANT: {
    border: 'border-[#C7CDD6]',
    headerText: 'text-[#364152]',
    topBar: 'bg-[#364152]',
    washBg: 'bg-[#F2F4F7]',
  },
};

export const TriageResultCard: React.FC<TriageResultCardProps> = ({
  record,
  audit,
  onConfirm,
  onOverride,
}) => {
  const [showOverrideForm, setShowOverrideForm] = useState(false);
  const [overrideUrgency, setOverrideUrgency] = useState<TriageUrgency>(
    record.humanReview.effectiveUrgency
  );
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideError, setOverrideError] = useState<string | null>(null);
  const [savingReview, setSavingReview] = useState(false);

  const effective = record.humanReview.effectiveUrgency;
  const meta = TRIAGE_URGENCY_META[effective];
  const style = URGENCY_STYLES[effective];

  const provenance = getInferenceProvenance(audit);

  const handleConfirm = async () => {
    setSavingReview(true);
    try {
      await onConfirm(record.id);
    } finally {
      setSavingReview(false);
    }
  };

  const handleOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOverrideError(null);
    if (!overrideReason.trim()) {
      setOverrideError('Clinical justification is required to override START priority.');
      return;
    }
    setSavingReview(true);
    try {
      await onOverride(record.id, overrideUrgency, overrideReason.trim());
      setShowOverrideForm(false);
      setOverrideReason('');
    } catch (err) {
      setOverrideError(err instanceof Error ? err.message : 'Override failed');
    } finally {
      setSavingReview(false);
    }
  };

  const obs = record.observations;

  return (
    <article
      data-testid={`triage-card-${record.id}`}
      className={`relative overflow-hidden bg-[#FFFFFF] border ${style.border} rounded-2xl p-5 sm:p-6 space-y-5`}
    >
      <span aria-hidden="true" className={`absolute top-0 left-0 right-0 h-1.5 ${style.topBar}`} />

      {/* Top Row: Urgency + Inference Provenance */}
      <div className="flex flex-wrap items-start justify-between gap-4 pt-1">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="text-xs font-mono text-[#525D69]">
            {record.patientLabel} · {record.incidentId}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h3
              data-testid="triage-urgency-badge"
              className={`font-display text-2xl sm:text-[26px] font-bold tracking-tight ${style.headerText}`}
            >
              {meta.label}
            </h3>
            <span
              className={`text-[11px] font-mono font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md border ${style.washBg} ${style.border} ${style.headerText}`}
            >
              P{meta.priorityOrder} · {meta.colorTag} Tag
            </span>
          </div>
          <p className="text-sm text-[#14191F] leading-relaxed">
            {record.deterministicTriage.rationaleSummary}
          </p>
        </div>

        <div className="sm:text-right space-y-1.5 font-mono text-xs bg-[#F6F4EE] border border-[#E2DDD2] rounded-xl px-3.5 py-2.5 shrink-0 max-w-xs">
          <div
            data-testid="triage-inference-mode-badge"
            className={`font-semibold flex items-center sm:justify-end gap-1.5 ${
              provenance.variant === 'server_fallback'
                ? 'text-[#B54708]'
                : provenance.variant === 'firebase_nano' || provenance.variant === 'firebase_cloud'
                ? 'text-[#0E5A50]'
                : provenance.variant === 'chrome_direct'
                ? 'text-[#027A48]'
                : 'text-[#475467]'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{provenance.badge}</span>
          </div>
          <div data-testid="triage-latency-value" className="text-[#14191F] tabular-nums">
            Measured latency: {audit ? `${audit.latencyMs} ms` : 'local'}
          </div>
          <div className="text-[11px] text-[#525D69]">
            Source: <span className="font-semibold text-[#14191F]">{provenance.inferenceSource}</span>
            {audit?.requestedPolicy ? ` · Req: ${audit.requestedPolicy}` : ''}
          </div>
          {audit?.fallbackChain && audit.fallbackChain.length > 1 ? (
            <div className="text-[10px] text-[#7A5E0B] truncate" title={audit.fallbackChain.join(' → ')}>
              Cascade: {audit.fallbackChain.join(' → ')}
            </div>
          ) : null}
          {provenance.fallbackReason ? (
            <div className="text-[10px] text-[#B42318] truncate" title={provenance.fallbackReason}>
              Reason: {provenance.fallbackReason}
            </div>
          ) : null}
          <div
            data-testid="triage-sync-badge"
            className={record.syncState === 'sync_error' ? 'text-[#B42318] font-semibold' : 'text-[#525D69]'}
            title={record.lastSyncError || undefined}
          >
            Sync:{' '}
            {record.syncState === 'synced'
              ? 'Synced to Server Queue'
              : record.syncState === 'sync_error'
              ? 'Sync Retry Queued'
              : 'Queued in IndexedDB'}
          </div>
        </div>
      </div>

      {/* Extracted Physiological Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-4 border-t border-[#ECE8DF] text-xs">
        <div className="bg-[#F6F4EE]/70 border border-[#E8E3D9] rounded-xl p-2.5">
          <span className="text-[11px] text-[#525D69] block">Ambulatory</span>
          <span className="font-mono font-semibold text-[#14191F] mt-0.5 block">
            {obs.ambulatory.value === null ? 'Unknown' : obs.ambulatory.value ? 'Yes' : 'No'}
          </span>
        </div>
        <div className="bg-[#F6F4EE]/70 border border-[#E8E3D9] rounded-xl p-2.5">
          <span className="text-[11px] text-[#525D69] block">Resp. Rate</span>
          <span className="font-mono font-semibold text-[#14191F] tabular-nums mt-0.5 block">
            {obs.respiratoryRatePerMin.value !== null
              ? `${obs.respiratoryRatePerMin.value} /min`
              : obs.breathing.value === false
              ? 'Apneic'
              : 'Not measured'}
          </span>
        </div>
        <div className="bg-[#F6F4EE]/70 border border-[#E8E3D9] rounded-xl p-2.5">
          <span className="text-[11px] text-[#525D69] block">Radial Pulse</span>
          <span className="font-mono font-semibold text-[#14191F] mt-0.5 block">
            {obs.radialPulsePresent.value === null
              ? 'Unknown'
              : obs.radialPulsePresent.value
              ? 'Present'
              : 'Absent'}
          </span>
        </div>
        <div className="bg-[#F6F4EE]/70 border border-[#E8E3D9] rounded-xl p-2.5">
          <span className="text-[11px] text-[#525D69] block">Cap. Refill</span>
          <span className="font-mono font-semibold text-[#14191F] tabular-nums mt-0.5 block">
            {obs.capillaryRefillSec.value !== null
              ? `${obs.capillaryRefillSec.value} s`
              : 'Not measured'}
          </span>
        </div>
        <div className="col-span-2 sm:col-span-1 bg-[#F6F4EE]/70 border border-[#E8E3D9] rounded-xl p-2.5">
          <span className="text-[11px] text-[#525D69] block">Commands</span>
          <span className="font-mono font-semibold text-[#14191F] mt-0.5 block">
            {obs.followsSimpleCommands.value === null
              ? 'Unknown'
              : obs.followsSimpleCommands.value
              ? 'Obeys'
              : 'Altered / No'}
          </span>
        </div>
      </div>

      {/* Conservative Escalation Notice if Missing Observations */}
      {record.deterministicTriage.requiresHumanReview ? (
        <div className="rounded-xl bg-[#FFFAEB] border border-[#FEDF89] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#8F4800]">
          <AlertTriangle className="w-4 h-4 text-[#C47000] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Conservative escalation: verify missing observations (
            {record.deterministicTriage.missingObservations.join(', ')}) at patient side.
          </span>
        </div>
      ) : null}

      {/* Step-by-Step START Audit Traversal */}
      <div className="pt-4 border-t border-[#ECE8DF] space-y-2.5">
        <div className="text-[11px] font-mono uppercase tracking-wider font-semibold text-[#525D69]">
          START_ADULT_V1 Decision Audit Path
        </div>
        <ol className="space-y-1.5 text-xs font-mono">
          {record.deterministicTriage.triggeredRulePath.map((step, idx) => (
            <li
              key={`${step.stepId}-${idx}`}
              className="flex flex-wrap items-baseline justify-between gap-2 text-[#14191F] bg-[#F6F4EE]/80 border border-[#E2DDD2] rounded-lg px-3 py-2"
            >
              <span>
                <span className="text-[#0E5A50] font-semibold">{step.stepId}</span> ·{' '}
                {step.observedAnswer}
              </span>
              {step.outcome ? (
                <span className="font-semibold text-[#14191F]">→ {step.outcome}</span>
              ) : null}
            </li>
          ))}
        </ol>
      </div>

      {/* Cloud Logistics Checklist (when Cloud Gemini enriched) */}
      {record.cloudSummary ? (
        <div className="pt-4 border-t border-[#ECE8DF] space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#0E5A50]">
              Cloud Receiving Logistics Checklist
            </span>
            <span className="font-mono text-[#525D69]">{record.cloudSummary.modelUsed}</span>
          </div>
          <p className="text-xs text-[#14191F] leading-relaxed">
            {record.cloudSummary.dispatcherHandoffNotes}
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#14191F]">
            {record.cloudSummary.hospitalReadinessChecklist.map((item, i) => (
              <li
                key={i}
                className="bg-[#EDF7F4]/60 border border-[#C6E3DA] rounded-lg px-3 py-2"
              >
                {item}
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-[#525D69]">{record.cloudSummary.disclaimer}</p>
        </div>
      ) : null}

      {/* Human Supervisor Review Bar */}
      <div className="pt-4 border-t border-[#ECE8DF] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <ShieldCheck className="w-4 h-4 text-[#0E5A50] shrink-0" aria-hidden="true" />
          <span className="text-[#525D69]">
            Supervisor Status:{' '}
            <strong className="font-mono text-[#14191F] uppercase">
              {record.humanReview.status}
            </strong>
            {record.humanReview.overrideReason
              ? ` · "${record.humanReview.overrideReason}"`
              : ''}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="review-confirm-btn"
            disabled={savingReview || record.humanReview.status === 'confirmed'}
            onClick={() => void handleConfirm()}
            className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl bg-[#ECFDF3] border border-[#A6DEC2] text-[#0F6242] hover:bg-[#D1FADF] disabled:opacity-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {record.humanReview.status === 'confirmed' ? 'Confirmed' : 'Confirm Assessment'}
            </span>
          </button>
          <button
            type="button"
            data-testid="review-override-btn"
            onClick={() => setShowOverrideForm((v) => !v)}
            className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F6F4EE] border border-[#D5CFC2] text-[#14191F] hover:border-[#0E5A50] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Override</span>
          </button>
        </div>
      </div>

      {showOverrideForm ? (
        <form
          onSubmit={handleOverrideSubmit}
          className="rounded-xl bg-[#F6F4EE] border border-[#DDD7CA] p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor={`override-select-${record.id}`}
                className="block text-xs font-semibold text-[#14191F] mb-1"
              >
                New Priority
              </label>
              <select
                id={`override-select-${record.id}`}
                data-testid="review-override-select"
                value={overrideUrgency}
                onChange={(e) => setOverrideUrgency(e.target.value as TriageUrgency)}
                className="w-full min-h-[42px] rounded-lg bg-[#FFFFFF] border border-[#D5CFC2] px-2.5 text-xs font-mono text-[#14191F]"
              >
                <option value="IMMEDIATE">IMMEDIATE (RED)</option>
                <option value="DELAYED">DELAYED (YELLOW)</option>
                <option value="MINOR">MINOR (GREEN)</option>
                <option value="EXPECTANT">EXPECTANT (BLACK)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor={`override-reason-${record.id}`}
                className="block text-xs font-semibold text-[#14191F] mb-1"
              >
                Clinical Override Justification
              </label>
              <input
                id={`override-reason-${record.id}`}
                data-testid="review-override-reason"
                type="text"
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="e.g., Deteriorating radial pulse on re-check"
                className="w-full min-h-[42px] rounded-lg bg-[#FFFFFF] border border-[#D5CFC2] px-3 text-xs text-[#14191F] placeholder:text-[#7A8490]"
              />
            </div>
          </div>
          {overrideError ? (
            <p className="text-xs font-semibold text-[#B42318]">{overrideError}</p>
          ) : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowOverrideForm(false)}
              className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-[#525D69] hover:text-[#14191F] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="review-override-submit"
              disabled={savingReview}
              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0E5A50] text-white font-semibold text-xs hover:bg-[#0B4941] cursor-pointer"
            >
              Save Clinical Override
            </button>
          </div>
        </form>
      ) : null}
    </article>
  );
};
