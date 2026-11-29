import React, { useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Cpu,
  Database,
  Flame,
  HardDrive,
  RefreshCw,
  Shield,
  Sparkles,
} from 'lucide-react';
import type {
  FirebaseRuntimeStatus,
  InferenceAuditEntry,
  LocalModelCapability,
  OfflineQueueItem,
  StorageQuotaInfo,
} from '../../contracts';
import type { ServerHealthInfo } from '../../hooks/useLifelineState';
import { APP_CHECK_STATUS_DESCRIPTIONS } from '../../lib/firebase/client';
import {
  runFirebaseAiLogicHealthCheck,
  type FirebaseAiHealthCheckReport,
} from '../../lib/ai/health-check';
import { getInferenceProvenance } from '../../lib/ai/provenance';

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
  const [healthCheckReport, setHealthCheckReport] = useState<FirebaseAiHealthCheckReport | null>(null);
  const [isHealthChecking, setIsHealthChecking] = useState(false);

  const cloudAvg = averageLatency(auditEntries, 'cloud');
  const nanoAvg = averageLatency(auditEntries, 'on_device');
  const fallbackAvg = averageLatency(auditEntries, 'unavailable');
  const maxLatency = Math.max(cloudAvg ?? 0, nanoAvg ?? 0, fallbackAvg ?? 0, 100);

  const quotaPct =
    storageQuota.supported && storageQuota.quotaBytes > 0
      ? Math.min(100, Math.max(1, (storageQuota.usageBytes / storageQuota.quotaBytes) * 100))
      : 0;

  const latestAudit = auditEntries[auditEntries.length - 1];
  const latestProv = getInferenceProvenance(latestAudit);
  const appCheckMeta =
    APP_CHECK_STATUS_DESCRIPTIONS[firebaseStatus.appCheckStatus] ||
    APP_CHECK_STATUS_DESCRIPTIONS.pending_site_key;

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
            data-testid="firebase-ai-health-check-btn"
            disabled={isHealthChecking}
            onClick={async () => {
              setIsHealthChecking(true);
              try {
                const rep = await runFirebaseAiLogicHealthCheck({
                  appCheckStatus: firebaseStatus.appCheckStatus,
                });
                setHealthCheckReport(rep);
              } finally {
                setIsHealthChecking(false);
              }
            }}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] hover:border-[#D92D20] disabled:opacity-50 text-xs font-semibold text-[#B42318] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Activity className={`w-3.5 h-3.5 text-[#B42318] ${isHealthChecking ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isHealthChecking ? 'Running Health Check...' : 'Firebase AI Logic Health Check'}</span>
          </button>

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

      {/* Firebase AI Logic Health Check Result Banner */}
      {healthCheckReport ? (
        <div
          data-testid="firebase-ai-health-report"
          className={`rounded-xl p-4 border text-xs space-y-2 ${
            healthCheckReport.status === 'PASS'
              ? 'bg-[#ECFDF3] border-[#A6DEC2] text-[#0F6242]'
              : 'bg-[#FEF3F2] border-[#FECDCA] text-[#B42318]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
            <div className="flex items-center gap-2">
              {healthCheckReport.status === 'PASS' ? (
                <CheckCircle2 className="w-4 h-4 text-[#0F6242]" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 text-[#B42318]" aria-hidden="true" />
              )}
              <span>Firebase AI Logic Health Check: {healthCheckReport.status}</span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px]">
              <span>Source: {healthCheckReport.inferenceSource}</span>
              <span>Latency: {healthCheckReport.latencyMs} ms</span>
              <span>App Check: {healthCheckReport.appCheckStatus}</span>
            </div>
          </div>
          {healthCheckReport.status === 'FAIL' ? (
            <p className="text-[11px] font-mono text-[#912018] bg-white/70 p-2 rounded-lg border border-[#FECDCA]/60">
              Failure Reason: {healthCheckReport.failureReason || 'Unknown error'}
            </p>
          ) : (
            <p className="text-[11px] text-[#085D3A]">
              Verified valid response from Firebase AI Logic. Runtime proof confirmed ({healthCheckReport.inferenceSource}).
            </p>
          )}
        </div>
      ) : null}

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

          <div className="pt-2.5 border-t border-[#E2DDD2] space-y-2">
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

            {/* App Check Status & Plain English Explanation */}
            <div className="pt-2 border-t border-[#E2DDD2]/70 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1 text-[11px] font-semibold text-[#14191F]">
                  <Shield className="w-3 h-3 text-[#0E5A50]" aria-hidden="true" />
                  <span>App Check Status:</span>
                </span>
                <span
                  data-testid="appcheck-status-badge"
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-semibold ${appCheckMeta.badgeColor}`}
                >
                  {appCheckMeta.label}
                </span>
              </div>
              <p
                data-testid="appcheck-status-explanation"
                className="text-[11px] text-[#525D69] leading-snug"
              >
                {appCheckMeta.explanation}
              </p>
            </div>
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

      {/* Live Inference Provenance & Resilience Telemetry Strip */}
      <div
        data-testid="live-provenance-telemetry-strip"
        className="rounded-xl bg-[#F6F4EE]/60 border border-[#E2DDD2] p-4 text-xs space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DDD2]/70 pb-2">
          <span className="font-semibold text-[#14191F] flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-[#0E5A50]" aria-hidden="true" />
            <span>Active Inference Provenance Audit</span>
          </span>
          <span
            data-testid="telemetry-provenance-badge"
            className="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-[#EDF7F4] text-[#0E5A50] border border-[#BBE0D6]"
          >
            {latestProv.badge}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-[11px] font-mono">
          <div>
            <span className="text-[#525D69] block">Actual Provider</span>
            <span data-testid="telemetry-provider-val" className="font-semibold text-[#14191F]">
              {latestProv.sdkProvider}
            </span>
          </div>
          <div>
            <span className="text-[#525D69] block">Model / Engine</span>
            <span data-testid="telemetry-model-val" className="font-semibold text-[#14191F]">
              {latestProv.model}
            </span>
          </div>
          <div>
            <span className="text-[#525D69] block">Inference Source</span>
            <span data-testid="telemetry-source-val" className="font-semibold text-[#14191F]">
              {latestProv.inferenceSource}
            </span>
          </div>
          <div>
            <span className="text-[#525D69] block">Requested Mode</span>
            <span data-testid="telemetry-requested-val" className="font-semibold text-[#14191F]">
              {latestAudit?.requestedPolicy || 'hybrid_auto'}
            </span>
          </div>
          <div>
            <span className="text-[#525D69] block">Measured Latency</span>
            <span data-testid="telemetry-latency-val" className="font-semibold text-[#14191F]">
              {latestAudit ? `${latestAudit.latencyMs} ms` : 'N/A'}
            </span>
          </div>
          <div>
            <span className="text-[#525D69] block">App Check / Egress</span>
            <span data-testid="telemetry-appcheck-val" className="font-semibold text-[#14191F]">
              {firebaseStatus.appCheckStatus}
            </span>
          </div>
        </div>

        {latestAudit?.fallbackChain && latestAudit.fallbackChain.length > 1 ? (
          <div className="text-[11px] text-[#7A5E0B] font-mono bg-amber-50/70 p-2 rounded border border-amber-200/60">
            Cascade Chain: {latestAudit.fallbackChain.join(' → ')}
          </div>
        ) : null}

        {latestProv.fallbackReason ? (
          <div className="text-[11px] text-[#B42318] font-mono bg-red-50/70 p-2 rounded border border-red-200/60">
            Fallback Reason: {latestProv.fallbackReason}
          </div>
        ) : null}
      </div>
    </section>
  );
};
