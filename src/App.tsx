import React, { useMemo, useState } from 'react';
import type { PresetScenario, TriageUrgency } from './contracts';
import { useLifelineState } from './hooks/useLifelineState';
import { AppHeader, type NavTab } from './components/shell/AppHeader';
import { OperationalContextBar } from './components/shell/OperationalContextBar';
import { FirebaseErrorBoundary } from './components/shell/FirebaseErrorBoundary';
import { HybridPipelineStage } from './components/triage/HybridPipelineStage';
import { PriorityKpiStrip } from './components/triage/PriorityKpiStrip';
import { TriageIntakePanel } from './components/triage/TriageIntakePanel';
import { TriageResultCard } from './components/triage/TriageResultCard';
import { FieldReadinessGuide } from './components/triage/FieldReadinessGuide';
import { TelemetryPanel } from './components/ops/TelemetryPanel';
import { TriageQueueView } from './components/queue/TriageQueueView';
import { OfflineOpsView } from './components/ops/OfflineOpsView';
import { CinematicDemoModal } from './components/shell/CinematicDemoModal';

function LifelineWorkspace() {
  const lifeline = useLifelineState();

  const [activeTab, setActiveTab] = useState<NavTab>('operations');
  const [queueFilter, setQueueFilter] = useState<TriageUrgency | 'ALL'>('ALL');
  const [showDemoModal, setShowDemoModal] = useState(false);

  const [narrative, setNarrative] = useState('');
  const [patientLabel, setPatientLabel] = useState('');
  const [activePresetId, setActivePresetId] = useState<string | undefined>(undefined);

  const handleSelectPreset = (preset: PresetScenario) => {
    setActivePresetId(preset.id);
    setNarrative(preset.narrative);
    setPatientLabel(preset.patientLabel);
  };

  const handleSubmit = async (channel: 'text' | 'voice' | 'preset') => {
    await lifeline.submitTriage({
      rawInputText: narrative,
      inputChannel: channel,
      patientLabel: patientLabel || undefined,
      presetScenarioId: activePresetId,
    });
    setNarrative('');
    setPatientLabel('');
    setActivePresetId(undefined);
  };

  const handleFilterFromKpi = (urgency: TriageUrgency) => {
    setQueueFilter(urgency);
    setActiveTab('queue');
  };

  const lastAudit = useMemo(() => {
    if (!lifeline.lastRecord) return undefined;
    return lifeline.auditEntries.find(
      (a) => a.requestId === lifeline.lastRecord?.inferenceAuditId
    );
  }, [lifeline.lastRecord, lifeline.auditEntries]);

  return (
    <div className="min-h-screen bg-[#F6F4EE] text-[#14191F] pb-20 md:pb-12">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#0E5A50] focus:text-white focus:rounded-lg focus:font-semibold"
      >
        Skip to main content
      </a>

      <AppHeader
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        effectivelyOnline={lifeline.effectivelyOnline}
        simulateBlackout={lifeline.simulateBlackout}
        onToggleBlackout={() => lifeline.setSimulateBlackout((v) => !v)}
        pendingSyncCount={lifeline.queueItems.length}
        statusBanner={lifeline.statusBanner}
        onDismissBanner={() => lifeline.setStatusBanner(null)}
        onOpenDemoModal={() => setShowDemoModal(true)}
      />

      <main
        id="main-content"
        className="max-w-[1440px] mx-auto px-4 sm:px-8 pt-5 space-y-6"
      >
        <OperationalContextBar
          incidents={lifeline.incidents}
          activeIncidentId={lifeline.activeIncidentId}
          onSelectIncident={lifeline.setActiveIncidentId}
          effectivelyOnline={lifeline.effectivelyOnline}
          forceLocal={lifeline.forceLocal}
          pendingSyncCount={lifeline.queueItems.length}
          firebaseStatus={lifeline.firebaseStatus}
          onSignInGoogle={lifeline.signInGoogle}
          onSignOutGoogle={lifeline.signOutGoogle}
        />

        {activeTab === 'operations' && (
          <>
            <HybridPipelineStage
              loadingStep={lifeline.loadingStep}
              effectivelyOnline={lifeline.effectivelyOnline}
              forceLocal={lifeline.forceLocal}
              localCapability={lifeline.localCapability}
              lastRecord={lifeline.lastRecord}
              lastAudit={lastAudit}
              pendingSyncCount={lifeline.queueItems.length}
            />

            {/* Primary 2-Column Clinical Stage: Intake on Left, Immediate Result or Readiness Guide on Right */}
            <div className={`grid grid-cols-1 lg:grid-cols-12 gap-6 ${lifeline.lastRecord ? 'items-start' : 'items-stretch'}`}>
              <div className="lg:col-span-6 flex flex-col">
                <TriageIntakePanel
                  narrative={narrative}
                  onNarrativeChange={(val) => {
                    setNarrative(val);
                    if (!val) setActivePresetId(undefined);
                  }}
                  patientLabel={patientLabel}
                  onPatientLabelChange={setPatientLabel}
                  activePresetId={activePresetId}
                  onSelectPreset={handleSelectPreset}
                  loadingStep={lifeline.loadingStep}
                  effectivelyOnline={lifeline.effectivelyOnline}
                  onSubmit={handleSubmit}
                />
              </div>

              <div className="lg:col-span-6">
                {lifeline.lastRecord ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="text-xs font-mono uppercase tracking-[0.12em] font-semibold text-[#525D69]">
                        Latest Deterministic Assessment
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setQueueFilter('ALL');
                          setActiveTab('queue');
                        }}
                        className="text-xs font-semibold text-[#0E5A50] hover:underline cursor-pointer"
                      >
                        Open Full Queue ({lifeline.activeIncidentRecords.length}) →
                      </button>
                    </div>
                    <TriageResultCard
                      record={lifeline.lastRecord}
                      audit={lastAudit}
                      onConfirm={lifeline.confirmAssessment}
                      onOverride={lifeline.overrideAssessment}
                    />
                  </div>
                ) : (
                  <FieldReadinessGuide onSeedBatch={lifeline.seedMciBatch} />
                )}
              </div>
            </div>

            <PriorityKpiStrip
              counts={lifeline.urgencyCounts}
              onFilterByUrgency={handleFilterFromKpi}
            />

            <TelemetryPanel
              auditEntries={lifeline.auditEntries}
              localCapability={lifeline.localCapability}
              storageQuota={lifeline.storageQuota}
              queueItems={lifeline.queueItems}
              totalRecords={lifeline.activeIncidentRecords.length}
              firestoreSyncedCount={lifeline.firestoreSyncedCount}
              effectivelyOnline={lifeline.effectivelyOnline}
              serverHealth={lifeline.serverHealth}
              firebaseStatus={lifeline.firebaseStatus}
              onProbeLocalAi={lifeline.probeLocalAi}
              onDownloadLocalModel={lifeline.downloadLocalModel}
              onFlushSync={async () => {
                await lifeline.flushSyncNow();
              }}
              onSeedBatch={lifeline.seedMciBatch}
            />
          </>
        )}

        {activeTab === 'intake' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6">
              <TriageIntakePanel
                narrative={narrative}
                onNarrativeChange={(val) => {
                  setNarrative(val);
                  if (!val) setActivePresetId(undefined);
                }}
                patientLabel={patientLabel}
                onPatientLabelChange={setPatientLabel}
                activePresetId={activePresetId}
                onSelectPreset={handleSelectPreset}
                loadingStep={lifeline.loadingStep}
                effectivelyOnline={lifeline.effectivelyOnline}
                onSubmit={handleSubmit}
              />
            </div>

            <div className="lg:col-span-6">
              {lifeline.lastRecord ? (
                <TriageResultCard
                  record={lifeline.lastRecord}
                  audit={lastAudit}
                  onConfirm={lifeline.confirmAssessment}
                  onOverride={lifeline.overrideAssessment}
                />
              ) : (
                <FieldReadinessGuide onSeedBatch={lifeline.seedMciBatch} />
              )}
            </div>
          </div>
        )}

        {activeTab === 'queue' && (
          <TriageQueueView
            records={lifeline.activeIncidentRecords}
            auditEntries={lifeline.auditEntries}
            filterUrgency={queueFilter}
            onFilterChange={setQueueFilter}
            onConfirm={lifeline.confirmAssessment}
            onOverride={lifeline.overrideAssessment}
            onJumpToIntake={() => setActiveTab('intake')}
          />
        )}

        {activeTab === 'offline' && (
          <OfflineOpsView
            simulateBlackout={lifeline.simulateBlackout}
            onToggleBlackout={() => lifeline.setSimulateBlackout((v) => !v)}
            forceLocal={lifeline.forceLocal}
            onToggleForceLocal={() => lifeline.setForceLocal((v) => !v)}
            effectivelyOnline={lifeline.effectivelyOnline}
            localCapability={lifeline.localCapability}
            onProbeLocalAi={lifeline.probeLocalAi}
            onDownloadLocalModel={lifeline.downloadLocalModel}
            storageQuota={lifeline.storageQuota}
            queueItems={lifeline.queueItems}
            auditEntries={lifeline.auditEntries}
            firebaseStatus={lifeline.firebaseStatus}
            firestoreSyncedCount={lifeline.firestoreSyncedCount}
            onRefreshRemoteConfig={lifeline.refreshRemoteConfig}
            onSignInGoogle={lifeline.signInGoogle}
            onSignOutGoogle={lifeline.signOutGoogle}
            onFlushSync={async () => {
              await lifeline.flushSyncNow();
            }}
            onClearDemoData={lifeline.resetDemoData}
            onCreateIncident={lifeline.createIncident}
          />
        )}
      </main>

      <footer className="max-w-[1440px] mx-auto px-4 sm:px-8 pt-6 pb-4 mt-10 border-t border-[#DDD7CA] flex flex-wrap items-center justify-between gap-4 text-xs text-[#525D69]">
        <span>Lifeline Hybrid · Apache 2.0 · Synthetic EMS Triage Simulation</span>
        <span>Deterministic START_ADULT_V1 · Firebase AI Logic, Firestore &amp; IndexedDB</span>
      </footer>

      <CinematicDemoModal isOpen={showDemoModal} onClose={() => setShowDemoModal(false)} />
    </div>
  );
}

export default function App() {
  return (
    <FirebaseErrorBoundary>
      <LifelineWorkspace />
    </FirebaseErrorBoundary>
  );
}
