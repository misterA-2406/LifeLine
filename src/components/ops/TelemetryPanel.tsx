import React from 'react';
import { Cpu, Database, Flame, HardDrive, RefreshCw, Sparkles } from 'lucide-react';
import type {
  FirebaseRuntimeStatus,
  InferenceAuditEntry,
  LocalModelCapability,
  OfflineQueueItem,
  StorageQuotaInfo,
} from '../../contracts';
import type { ServerHealthInfo } from '../../hooks/useLifelineState';

interface TelemetryPanelProps {
  auditEntries: InferenceAuditEntry[];
  localCapability: LocalModelCapability;
  storageQuota: StorageQuotaInfo;
  queueItems: OfflineQueueItem[];
  totalRecords: number;
  firestoreSyncedCount: number;
  effectivelyOnline: boolean;
  serverHealth: ServerHealthInfo;
  firebaseStatus: FirebaseRuntimeStatus;
  onProbeLocalAi: () => Promise<LocalModelCapability>;
  onDownloadLocalModel: () => Promise<void>;
  onFlushSync: () => Promise<void>;
  onSeedBatch: () => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function averageLatency(
  entries: InferenceAuditEntry[],
  mode: InferenceAuditEntry['actualMode']
): number | null {
  const matching = entries.filter((e) => e.actualMode === mode);
  if (matching.length === 0) return null;
  const sum = matching.reduce((acc, e) => acc + e.latencyMs, 0);
  return Math.round(sum / matching.length);
}

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({
  auditEntries,
  localCapability,
  storageQuota,
  queueItems,
  totalRecords,
  firestoreSyncedCount,
  effectivelyOnline,
  serverHealth,
  firebaseStatus,
  onProbeLocalAi,
  onDownloadLocalModel,
  onFlushSync,
  onSeedBatch,
}) => {
  const cloudAvg = averageLatency(auditEntries, 'cloud');
  const nanoAvg = averageLatency(auditEntries, 'on_device');
  const fallbackAvg = averageLatency(auditEntries, 'unavailable');
  const maxLatency = Math.max(cloudAvg ?? 0, nanoAvg ?? 0, fallbackAvg ?? 0, 100);

  const quotaPct =
    storageQuota.supported && storageQuota.quotaBytes > 0
      ? Math.min(100, Math.max(1, (storageQuota.usageBytes / storageQuota.quotaBytes) * 100))
      : 0;

  return (
    <section
      aria-labelledby="telemetry-panel-heading"
      className="bg-[#FFFFFF] border border-[#DDD7CA] rounded-2xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#ECE8DF]">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#0E5A50] font-semibold">
            Runtime Telemetry &amp; Resilience
          </div>
          <h2
            id="telemetry-panel-heading"
            className="mt-0.5 font-display text-base font-bold text-[#14191F]"
          >
            Hybrid AI Diagnostics &amp; Write-Ahead Sync Buffer
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void onProbeLocalAi()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F6F4EE] border border-[#D5CFC2] hover:border-[#0E5A50] text-xs font-semibold text-[#14191F] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Cpu className="w-3.5 h-3.5 text-[#0E5A50]" aria-hidden="true" />
            <span>Probe Local AI</span>
          </button>

          <button
            type="button"
            onClick={() => void onSeedBatch()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#EDF7F4] border border-[#BBE0D6] hover:border-[#0E5A50] text-xs font-semibold text-[#0E5A50] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Seed 4-Patient Batch</span>
          </button>
        </div>
      </div>

      {/* 3-Column Flat Structural Diagnostics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Column 1: Measured Session Latency */}
        <div className="rounded-xl bg-[#F6F4EE]/75 border border-[#E2DDD2] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#14191F]">Session Inference Latency</span>
            <span className="font-mono text-[#525D69] tabular-nums">
              {auditEntries.length} {auditEntries.length === 1 ? 'run' : 'runs'}
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            {[
              { label: 'Cloud Gemini', value: cloudAvg, color: 'bg-[#D97706]' },
              { label: 'On-Device Nano', value: nanoAvg, color: 'bg-[#0E5A50]' },
              { label: 'Local Fallback', value: fallbackAvg, color: 'bg-[#0F6242]' },
            ].map((row) => (
              <div key={row.label} className="grid grid-cols-12 items-center gap-2">
                <span className="col-span-4 text-[#525D69] truncate">{row.label}</span>
                <div className="col-span-5 h-2 rounded-full bg-[#E5E0D5] overflow-hidden">
                  <div
                    style={{
                      width:
                        row.value !== null
                          ? `${Math.max(8, (row.value / maxLatency) * 100)}%`
                          : '0%',
                    }}
                    className={`h-full ${row.color} transition-all duration-300`}
                  />
                </div>
                <span className="col-span-3 text-right font-mono tabular-nums text-[#14191F] font-medium">
                  {row.value !== null ? `${row.value} ms` : 'No runs'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Column 2: Capabilities (Chrome Nano + Firebase AI) */}
        <div className="rounded-xl bg-[#F6F4EE]/75 border border-[#E2DDD2] p-4 space-y-3 text-xs">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#14191F]">Chrome Gemini Nano</span>
              <span
                className={`font-mono font-semibold uppercase ${
                  localCapability.status === 'available'
                    ? 'text-[#0F6242]'
                    : localCapability.status === 'downloadable'
                    ? 'text-[#0E5A50]'
                    : 'text-[#525D69]'
                }`}
              >
                {localCapability.status}
              </span>
            </div>
            <p className="text-[11px] text-[#525D69] leading-snug">{localCapability.detail}</p>
            {localCapability.status === 'downloadable' ? (
              <button
                type="button"
                data-testid="local-model-download-btn"
                onClick={() => void onDownloadLocalModel()}
                className="mt-1.5 w-full min-h-[38px] rounded-lg bg-[#0E5A50] text-white font-semibold text-xs hover:bg-[#0B4941] cursor-pointer"
              >
                Download Gemini Nano
              </button>
            ) : null}
          </div>

          <div className="pt-2.5 border-t border-[#E2DDD2] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-semibold text-[#14191F]">
                <Flame className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                <span>Firebase AI &amp; Cloud</span>
              </span>
              <span
                className={`font-mono font-semibold uppercase ${
                  !effectivelyOnline
                    ? 'text-[#8F4800]'
                    : firebaseStatus.aiLogicInitialized || serverHealth.geminiConfigured
                    ? 'text-[#0F6242]'
                    : 'text-[#525D69]'
                }`}
              >
                {!effectivelyOnline
                  ? 'Airgapped'
                  : serverHealth.geminiConfigured
                  ? 'Hybrid Ready'
                  : 'SDK Wired'}
              </span>
            </div>
            <p className="text-[11px] text-[#525D69] leading-snug">
              {!effectivelyOnline
                ? 'Pre-flight guard blocks cloud & Firebase calls during blackout.'
                : `Project ${firebaseStatus.projectId} · force_local=${String(
                    firebaseStatus.remoteConfigForceLocal
                  )} · Server ${serverHealth.geminiConfigured ? 'ready' : 'standby'}.`}
            </p>
          </div>
        </div>

        {/* Column 3: IndexedDB Sync Buffer & Storage Quota */}
        <div className="rounded-xl bg-[#F6F4EE]/75 border border-[#E2DDD2] p-4 flex flex-col justify-between gap-3 text-xs">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-[#0E5A50]" aria-hidden="true" />
                <span className="font-semibold text-[#14191F]">IndexedDB &amp; Firestore</span>
              </div>
              <span
                className={`font-mono font-semibold ${
                  queueItems.length === 0 ? 'text-[#0F6242]' : 'text-[#9A5504]'
                }`}
              >
                {queueItems.length === 0 ? 'Synchronized' : `${queueItems.length} queued`}
              </span>
            </div>

            <div className="text-[11px] font-mono tabular-nums text-[#525D69]">
              {totalRecords} local records · {queueItems.length} pending
              {firebaseStatus.userUid ? ` · ${firestoreSyncedCount} in Firestore` : ''}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[#525D69]">
                <span className="flex items-center gap-1">
                  <HardDrive className="w-3 h-3" aria-hidden="true" />
                  <span>Browser Quota</span>
                </span>
                <span className="font-mono tabular-nums">
                  {storageQuota.supported
                    ? `${formatBytes(storageQuota.usageBytes)} / ${formatBytes(
                        storageQuota.quotaBytes
                      )}`
                    : 'Unavailable'}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#E5E0D5] overflow-hidden">
                <div
                  style={{ width: `${quotaPct}%` }}
                  className="h-full bg-[#0E5A50] transition-all duration-300"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            data-testid="retry-sync-btn"
            disabled={!effectivelyOnline || queueItems.length === 0}
            onClick={() => void onFlushSync()}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#D5CFC2] hover:border-[#0E5A50] disabled:opacity-45 text-xs font-semibold text-[#14191F] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#0E5A50]" aria-hidden="true" />
            <span>Flush Sync Queue</span>
          </button>
        </div>
      </div>
    </section>
  );
};
