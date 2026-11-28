import React, { useState } from 'react';
import {
  Cpu,
  Database,
  Flame,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  WifiOff,
} from 'lucide-react';
import type {
  FirebaseRuntimeStatus,
  InferenceAuditEntry,
  LocalModelCapability,
  OfflineQueueItem,
  StorageQuotaInfo,
} from '../../contracts';

interface OfflineOpsViewProps {
  simulateBlackout: boolean;
  onToggleBlackout: () => void;
  forceLocal: boolean;
  onToggleForceLocal: () => void;
  effectivelyOnline: boolean;
  localCapability: LocalModelCapability;
  onProbeLocalAi: () => Promise<LocalModelCapability>;
  onDownloadLocalModel: () => Promise<void>;
  storageQuota: StorageQuotaInfo;
  queueItems: OfflineQueueItem[];
  auditEntries: InferenceAuditEntry[];
  firebaseStatus: FirebaseRuntimeStatus;
  firestoreSyncedCount: number;
  onRefreshRemoteConfig: () => Promise<{ forceLocal: boolean; source: 'remote' | 'default' | 'error' }>;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onFlushSync: () => Promise<void>;
  onClearDemoData: () => Promise<void>;
  onCreateIncident: (name: string, sector: string) => Promise<void>;
}

export const OfflineOpsView: React.FC<OfflineOpsViewProps> = ({
  simulateBlackout,
  onToggleBlackout,
  forceLocal,
  onToggleForceLocal,
  effectivelyOnline,
  localCapability,
  onProbeLocalAi,
  onDownloadLocalModel,
  storageQuota,
  queueItems,
  auditEntries,
  firebaseStatus,
  firestoreSyncedCount,
  onRefreshRemoteConfig,
  onSignInGoogle,
  onSignOutGoogle,
  onFlushSync,
  onClearDemoData,
  onCreateIncident,
}) => {
  const [incName, setIncName] = useState('');
  const [incSector, setIncSector] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleCreateInc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incName.trim()) return;
    await onCreateIncident(incName.trim(), incSector.trim());
    setIncName('');
    setIncSector('');
  };

  return (
    <section
      data-testid="offline-ops-center"
      aria-labelledby="offline-ops-heading"
      className="space-y-6"
    >
      <div>
        <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#0E5A50] font-semibold">
          Resilience &amp; Hybrid Routing
        </div>
        <h1 id="offline-ops-heading" className="mt-1 font-display text-2xl font-bold text-[#14191F]">
          Offline Operations &amp; Hybrid AI Diagnostics
        </h1>
        <p className="text-xs text-[#525D69] mt-0.5">
          Control airgap routing policies, probe Chrome Built-in Gemini Nano, and inspect Firebase AI Logic, App Check, Remote Config &amp; Firestore sync
        </p>
      </div>

      {/* Policy & Capability Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#FFFFFF] border border-[#DDD7CA] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#14191F]">
            <Shield className="w-4 h-4 text-[#0E5A50]" aria-hidden="true" />
            <span>Pre-Flight Routing &amp; Airgap Controls</span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-4 bg-[#F6F4EE]/75 border border-[#E2DDD2] rounded-xl p-3.5">
              <div>
                <div className="font-semibold text-[#14191F]">Comms Blackout Simulator</div>
                <div className="text-[#525D69] mt-0.5">
                  Blocks all cloud API &amp; sync requests at pre-flight to verify zero-network resilience.
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleBlackout}
                className={`min-h-[42px] px-3.5 py-2 rounded-xl font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
                  simulateBlackout
                    ? 'bg-[#FFF7E6] border-[#E0A94F] text-[#8F4800]'
                    : 'bg-[#FFFFFF] border-[#D5CFC2] text-[#14191F] hover:border-[#0E5A50]'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                  {simulateBlackout ? 'Blackout ON' : 'Blackout OFF'}
                </span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 bg-[#F6F4EE]/75 border border-[#E2DDD2] rounded-xl p-3.5">
              <div>
                <div className="font-semibold text-[#14191F]">Force On-Device Inference</div>
                <div className="text-[#525D69] mt-0.5">
                  Bypass Cloud Gemini even while online; route intake strictly to Nano or local parser.
                </div>
              </div>
              <button
                type="button"
                data-testid="force-local-toggle"
                onClick={onToggleForceLocal}
                className={`min-h-[42px] px-3.5 py-2 rounded-xl font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
                  forceLocal
                    ? 'bg-[#EDF7F4] border-[#0E5A50] text-[#0E5A50]'
                    : 'bg-[#FFFFFF] border-[#D5CFC2] text-[#14191F] hover:border-[#0E5A50]'
                }`}
              >
                {forceLocal ? 'Force Local ON' : 'Hybrid Auto'}
              </button>
            </div>
          </div>

          {/* Firebase Services Matrix */}
          <div className="rounded-xl bg-[#F6F4EE]/75 border border-[#E2DDD2] p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-semibold text-[#14191F]">
                <Flame className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                <span>Firebase Hybrid Stack ({firebaseStatus.projectId})</span>
              </span>
              <button
                type="button"
                onClick={() => void onRefreshRemoteConfig()}
                className="text-[11px] font-semibold text-[#0E5A50] hover:underline cursor-pointer"
              >
                Refresh Remote Config
              </button>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono text-[11px]">
              <span className="text-[#525D69]">Firebase AI Logic</span>
              <span className="text-right text-[#0F6242] font-semibold">
                {firebaseStatus.aiLogicInitialized ? 'GoogleAIBackend ready' : 'Unavailable'}
              </span>

              <span className="text-[#525D69]">App Check</span>
              <span className="text-right text-[#14191F]">
                {firebaseStatus.appCheckStatus === 'recaptcha_active'
                  ? 'ReCaptchaV3 active'
                  : firebaseStatus.appCheckStatus === 'debug_token_active'
                  ? 'Debug token active'
                  : 'Awaiting site key / debug token'}
              </span>

              <span className="text-[#525D69]">Remote Config</span>
              <span className="text-right text-[#14191F]">
                force_local={String(firebaseStatus.remoteConfigForceLocal)} ({firebaseStatus.remoteConfigSource})
              </span>

              <span className="text-[#525D69]">Firestore &amp; Auth</span>
              <span className="text-right text-[#14191F]">
                {firebaseStatus.userUid
                  ? `Signed in (${firestoreSyncedCount} docs)`
                  : 'Local queue (Sign in for cloud)'}
              </span>
            </div>

            <div className="pt-2 flex flex-wrap gap-2">
              {firebaseStatus.userUid ? (
                <button
                  type="button"
                  onClick={() => void onSignOutGoogle()}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#D5CFC2] text-xs font-semibold text-[#14191F] flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out ({firebaseStatus.userEmail ?? 'Responder'})</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!effectivelyOnline}
                  onClick={() => void onSignInGoogle()}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#EDF7F4] border border-[#BBE0D6] text-xs font-semibold text-[#0E5A50] hover:border-[#0E5A50] disabled:opacity-45 flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign in with Google for Cloud Firestore</span>
                </button>
              )}
            </div>
          </div>

          {/* Create Custom Incident */}
          <form onSubmit={handleCreateInc} className="pt-3 border-t border-[#ECE8DF] space-y-2.5">
            <div className="text-xs font-semibold text-[#14191F]">Open New Incident Sector</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                aria-label="New incident name"
                value={incName}
                onChange={(e) => setIncName(e.target.value)}
                placeholder="Incident name (e.g. Sector Charlie)"
                className="min-h-[42px] rounded-xl bg-[#F6F4EE]/70 border border-[#D5CFC2] px-3 text-xs text-[#14191F] placeholder:text-[#7A8490]"
              />
              <input
                type="text"
                aria-label="New incident sector location"
                value={incSector}
                onChange={(e) => setIncSector(e.target.value)}
                placeholder="Location / district"
                className="min-h-[42px] rounded-xl bg-[#F6F4EE]/70 border border-[#D5CFC2] px-3 text-xs text-[#14191F] placeholder:text-[#7A8490]"
              />
            </div>
            <button
              type="submit"
              data-testid="new-incident-btn"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#F6F4EE] border border-[#D5CFC2] hover:border-[#0E5A50] text-xs font-semibold text-[#14191F] flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#0E5A50]" aria-hidden="true" />
              <span>Create Incident Session</span>
            </button>
          </form>
        </div>

        {/* Chrome Built-in AI & Storage Diagnostics */}
        <div className="bg-[#FFFFFF] border border-[#DDD7CA] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#14191F]">
              <Cpu className="w-4 h-4 text-[#0E5A50]" aria-hidden="true" />
              <span>Chrome Built-in AI (Gemini Nano)</span>
            </div>
            <button
              type="button"
              onClick={() => void onProbeLocalAi()}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#EDF7F4] border border-[#BBE0D6] text-[#0E5A50] hover:border-[#0E5A50] text-xs font-semibold cursor-pointer"
            >
              Probe LanguageModel
            </button>
          </div>

          <div className="rounded-xl bg-[#F6F4EE]/75 border border-[#E2DDD2] p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#525D69]">API Status</span>
              <span className="font-mono font-semibold text-[#0E5A50] uppercase">
                {localCapability.status}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#525D69]">Browser Exposure</span>
              <span className="font-mono text-[#14191F]">
                {localCapability.supportedInBrowser
                  ? 'globalThis.LanguageModel present'
                  : 'Not exposed'}
              </span>
            </div>
            <p className="text-[#525D69] pt-1 leading-relaxed">{localCapability.detail}</p>
            {localCapability.status === 'downloadable' ? (
              <button
                type="button"
                onClick={() => void onDownloadLocalModel()}
                className="mt-2 w-full min-h-[42px] rounded-xl bg-[#0E5A50] text-white font-semibold text-xs hover:bg-[#0B4941] cursor-pointer"
              >
                Download On-Device Model
              </button>
            ) : null}
          </div>

          <div className="rounded-xl bg-[#F6F4EE]/75 border border-[#E2DDD2] p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-semibold text-[#14191F]">
                <Database className="w-3.5 h-3.5 text-[#0E5A50]" aria-hidden="true" />
                <span>IndexedDB Queue &amp; Storage</span>
              </span>
              <span className="font-mono tabular-nums text-[#525D69]">
                {queueItems.length} pending ·{' '}
                {storageQuota.supported
                  ? `${Math.round(storageQuota.usageBytes / 1024)} KB used`
                  : 'quota N/A'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!effectivelyOnline || queueItems.length === 0}
                onClick={() => void onFlushSync()}
                className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#D5CFC2] hover:border-[#0E5A50] disabled:opacity-45 text-xs font-semibold text-[#14191F] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#0E5A50]" aria-hidden="true" />
                <span>Flush Pending ({queueItems.length})</span>
              </button>

              {confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="confirm-reset-demo-btn"
                    onClick={() => {
                      setConfirmReset(false);
                      void onClearDemoData();
                    }}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#B42318] hover:bg-[#912018] text-xs font-semibold text-white cursor-pointer"
                  >
                    Confirm Wipe
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#D5CFC2] text-xs font-medium text-[#525D69] hover:text-[#14191F] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="reset-demo-btn"
                  onClick={() => setConfirmReset(true)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FEF3F2] border border-[#F0B4AE] hover:bg-[#FEE4E2] text-xs font-semibold text-[#B42318] flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Local Records</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Inference Audit Log */}
      <div
        data-testid="inference-audit-log"
        className="bg-[#FFFFFF] border border-[#DDD7CA] rounded-2xl p-5 sm:p-6 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#14191F]">
            Inference Execution Audit Log
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#525D69]">
            {auditEntries.length} events
          </span>
        </div>

        {auditEntries.length === 0 ? (
          <p className="text-xs text-[#525D69] py-4">
            No inference assessments executed yet. Submit a triage narrative to inspect real routing and latency telemetry.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#DDD7CA] text-[#525D69] font-mono">
                  <th className="py-2.5 pr-4 font-semibold">Time</th>
                  <th className="py-2.5 pr-4 font-semibold">Policy</th>
                  <th className="py-2.5 pr-4 font-semibold">SDK Provider</th>
                  <th className="py-2.5 pr-4 font-semibold">Actual Mode</th>
                  <th className="py-2.5 pr-4 font-semibold">Model / Engine</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Latency</th>
                  <th className="py-2.5 font-semibold">Routing Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8DF]">
                {auditEntries.map((entry) => (
                  <tr key={entry.requestId} className="text-[#14191F] hover:bg-[#F6F4EE]/60">
                    <td className="py-2.5 pr-4 font-mono tabular-nums whitespace-nowrap text-[#525D69]">
                      {new Date(entry.startedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 pr-4 font-mono whitespace-nowrap">
                      {entry.requestedPolicy}
                    </td>
                    <td className="py-2.5 pr-4 font-mono whitespace-nowrap text-[#525D69]">
                      {entry.sdkProvider ?? 'unknown'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono whitespace-nowrap text-[#0E5A50] font-semibold">
                      {entry.actualMode}
                    </td>
                    <td className="py-2.5 pr-4 font-mono whitespace-nowrap">
                      {entry.modelOrCapability}
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-right whitespace-nowrap">
                      {entry.latencyMs} ms
                    </td>
                    <td className="py-2.5 text-[#525D69] min-w-[240px]">
                      {entry.routingReason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
