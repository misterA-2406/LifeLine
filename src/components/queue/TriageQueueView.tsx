import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import {
  TRIAGE_URGENCY_META,
  type InferenceAuditEntry,
  type TriageRecord,
  type TriageUrgency,
} from '../../contracts';
import { TriageResultCard } from '../triage/TriageResultCard';

interface TriageQueueViewProps {
  records: TriageRecord[];
  auditEntries: InferenceAuditEntry[];
  filterUrgency: TriageUrgency | 'ALL';
  onFilterChange: (urgency: TriageUrgency | 'ALL') => void;
  onConfirm: (recordId: string) => Promise<void>;
  onOverride: (recordId: string, urgency: TriageUrgency, reason: string) => Promise<void>;
  onJumpToIntake: () => void;
}

const FILTERS: Array<{ id: TriageUrgency | 'ALL'; label: string }> = [
  { id: 'ALL', label: 'All Casualties' },
  { id: 'IMMEDIATE', label: 'Immediate' },
  { id: 'DELAYED', label: 'Delayed' },
  { id: 'MINOR', label: 'Minor' },
  { id: 'EXPECTANT', label: 'Expectant' },
];

const TAG_STYLE: Record<TriageUrgency, string> = {
  IMMEDIATE: 'text-[#B42318] bg-[#FEF3F2] border-[#F0B4AE]',
  DELAYED: 'text-[#9A5504] bg-[#FFFAEB] border-[#F2C97D]',
  MINOR: 'text-[#0F6242] bg-[#ECFDF3] border-[#A6DEC2]',
  EXPECTANT: 'text-[#364152] bg-[#F2F4F7] border-[#C7CDD6]',
};

export const TriageQueueView: React.FC<TriageQueueViewProps> = ({
  records,
  auditEntries,
  filterUrgency,
  onFilterChange,
  onConfirm,
  onOverride,
  onJumpToIntake,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedRecordId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedRecordId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedRecordId]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records
      .filter((r) => {
        if (filterUrgency !== 'ALL' && r.humanReview.effectiveUrgency !== filterUrgency) {
          return false;
        }
        if (!q) return true;
        return (
          r.patientLabel.toLowerCase().includes(q) ||
          r.intakeText.toLowerCase().includes(q) ||
          r.deterministicTriage.rationaleSummary.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const orderA = TRIAGE_URGENCY_META[a.humanReview.effectiveUrgency].priorityOrder;
        const orderB = TRIAGE_URGENCY_META[b.humanReview.effectiveUrgency].priorityOrder;
        if (orderA !== orderB) return orderA - orderB;
        return b.createdAt - a.createdAt;
      });
  }, [records, filterUrgency, searchQuery]);

  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedRecordId) ?? null,
    [records, selectedRecordId]
  );

  const selectedAudit = useMemo(
    () =>
      selectedRecord
        ? auditEntries.find((a) => a.requestId === selectedRecord.inferenceAuditId)
        : undefined,
    [selectedRecord, auditEntries]
  );

  return (
    <section aria-labelledby="queue-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#0E5A50] font-semibold">
            Incident Roster
          </div>
          <h1 id="queue-heading" className="mt-1 font-display text-2xl font-bold text-[#14191F]">
            Tactical Triage Queue
          </h1>
          <p className="text-xs text-[#525D69] mt-0.5">
            Priority-sorted by START urgency · Written ahead to IndexedDB before server sync
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-[#7A8490] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search triage queue"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by tag, symptom, vital..."
            className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-[#FFFFFF] border border-[#D5CFC2] text-xs text-[#14191F] placeholder:text-[#7A8490] focus:border-[#0E5A50]"
          />
        </div>
      </div>

      {/* Segmented Filter Controls */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#FFFFFF] border border-[#DDD7CA] rounded-xl w-fit">
        {FILTERS.map((f) => {
          const active = filterUrgency === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onFilterChange(f.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0E5A50] text-white'
                  : 'text-[#525D69] hover:text-[#14191F] hover:bg-[#F6F4EE]'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Queue List or Empty State */}
      {filteredRecords.length === 0 ? (
        <div
          data-testid="empty-state-panel"
          className="bg-[#FFFFFF] border border-[#DDD7CA] rounded-2xl p-10 text-center space-y-3"
        >
          <p className="font-display text-base font-semibold text-[#14191F]">
            {records.length === 0
              ? 'No casualties recorded in this incident yet.'
              : 'No casualties match the active filter.'}
          </p>
          <p className="text-xs text-[#525D69] max-w-md mx-auto leading-relaxed">
            Capture a patient assessment in Rapid Field Intake or load a disaster preset to populate the tactical queue.
          </p>
          <button
            type="button"
            onClick={onJumpToIntake}
            className="mt-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0E5A50] hover:bg-[#0B4941] text-white text-xs font-semibold cursor-pointer"
          >
            Go to Patient Intake
          </button>
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#DDD7CA] rounded-2xl divide-y divide-[#ECE8DF]">
          {filteredRecords.map((rec) => {
            const eff = rec.humanReview.effectiveUrgency;
            const meta = TRIAGE_URGENCY_META[eff];
            const audit = auditEntries.find((a) => a.requestId === rec.inferenceAuditId);
            const rr = rec.observations.respiratoryRatePerMin.value;
            const pulse = rec.observations.radialPulsePresent.value;

            return (
              <div
                key={rec.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F6F4EE]/55 transition-colors"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span
                      className={`font-mono font-bold uppercase tracking-wide px-2 py-0.5 rounded-md border ${TAG_STYLE[eff]}`}
                    >
                      {meta.label}
                    </span>
                    <span className="font-mono font-semibold text-[#14191F]">
                      {rec.patientLabel}
                    </span>
                    <span aria-hidden="true" className="text-[#C7CDD6]">
                      ·
                    </span>
                    <span className="font-mono text-[#525D69] tabular-nums">
                      {new Date(rec.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </div>

                  <p className="text-sm text-[#14191F] line-clamp-2 leading-relaxed">
                    {rec.intakeText}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#525D69]">
                    <span>RR: {rr !== null ? `${rr}/min` : 'Unverified'}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Pulse: {pulse === null ? 'Unverified' : pulse ? 'Present' : 'Absent'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Mode:{' '}
                      {(audit?.actualMode ?? rec.observations.extractedByMode) === 'cloud'
                        ? 'Cloud Gemini'
                        : (audit?.actualMode ?? rec.observations.extractedByMode) === 'on_device'
                        ? 'On-Device Nano'
                        : 'Local Fallback'}
                      {audit ? ` (${audit.latencyMs} ms)` : ''}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      title={rec.lastSyncError || undefined}
                      className={
                        rec.syncState === 'synced'
                          ? 'text-[#0F6242] font-semibold'
                          : rec.syncState === 'sync_error'
                          ? 'text-[#B42318] font-semibold'
                          : 'text-[#9A5504] font-semibold'
                      }
                    >
                      {rec.syncState === 'synced'
                        ? 'Synced'
                        : rec.syncState === 'sync_error'
                        ? 'Sync Retry Queued'
                        : 'Pending Sync'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedRecordId(rec.id)}
                    className="min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-xl bg-[#F6F4EE] border border-[#D5CFC2] hover:border-[#0E5A50] hover:text-[#0E5A50] text-xs font-semibold text-[#14191F] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#0E5A50]" aria-hidden="true" />
                    <span>Inspect Audit</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Clinical Audit Detail Modal (solid scrim without heavy blur for crisp browser rendering) */}
      {selectedRecord ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="audit-modal-title"
          data-testid="patient-detail-panel"
          className="fixed inset-0 z-50 bg-black/55 overflow-y-auto p-4 sm:p-6 flex items-start justify-center"
        >
          <div className="w-full max-w-3xl my-6 bg-[#F6F4EE] border border-[#DDD7CA] rounded-2xl p-4 sm:p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between gap-4">
              <h2
                id="audit-modal-title"
                className="font-display text-base font-bold text-[#14191F]"
              >
                Clinical Audit Trail — {selectedRecord.patientLabel}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedRecordId(null)}
                aria-label="Close audit modal"
                className="min-h-[42px] min-w-[42px] rounded-xl bg-[#FFFFFF] border border-[#D5CFC2] text-[#525D69] hover:text-[#14191F] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <TriageResultCard
              record={selectedRecord}
              audit={selectedAudit}
              onConfirm={onConfirm}
              onOverride={onOverride}
            />
          </div>
        </div>
      ) : null}
    </section>
  );
};
