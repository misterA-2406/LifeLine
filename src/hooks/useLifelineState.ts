import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  FirebaseRuntimeStatus,
  IncidentSession,
  InferenceAuditEntry,
  LocalModelCapability,
  OfflineQueueItem,
  StorageQuotaInfo,
  SyncFlushResult,
  TriageRecord,
  TriageUrgency,
} from '../contracts';
import { initializeChromeLanguageModel, probeChromeLanguageModel } from '../lib/ai/chrome-nano';
import { runHybridInference } from '../lib/ai/hybrid-inference';
import { runFirebaseAiLogicInference } from '../lib/firebase/ai-logic';
import {
  signInWithGoogleResponder,
  signOutResponder,
  subscribeResponderAuth,
} from '../lib/firebase/auth';
import {
  appCheckStatus,
  fetchRemoteForceLocal,
  firebaseProjectInfo,
  testFirestoreConnection,
} from '../lib/firebase/client';
import {
  hybridFirestoreSyncTransport,
  subscribeIncidentFirestoreDocs,
} from '../lib/firebase/firestore-sync';
import { getLocalStore } from '../lib/storage/idb-store';
import { getBrowserStorageQuota, SyncEngine } from '../lib/storage/sync-engine';
import { DEFAULT_INCIDENTS, PRESET_SCENARIOS } from '../lib/triage/presets';
import { generateUuidV4, sanitizeFieldInput } from '../lib/triage/sanitizer';
import {
  createInitialHumanReview,
  evaluateHumanReview,
  evaluateStartAdult,
} from '../lib/triage/start-protocol';

export type LoadingStep = 'idle' | 'capability' | 'inference' | 'protocol';

export interface ServerHealthInfo {
  checked: boolean;
  reachable: boolean;
  geminiConfigured: boolean;
}

export function useLifelineState() {
  const storeRef = useRef(getLocalStore());
  const syncEngineRef = useRef(new SyncEngine(storeRef.current, hybridFirestoreSyncTransport));

  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulateBlackout, setSimulateBlackout] = useState<boolean>(false);
  const [manualForceLocal, setManualForceLocal] = useState<boolean>(false);

  const [incidents, setIncidents] = useState<IncidentSession[]>(DEFAULT_INCIDENTS);
  const [activeIncidentId, setActiveIncidentId] = useState<string>(DEFAULT_INCIDENTS[0].id);
  const [records, setRecords] = useState<TriageRecord[]>([]);
  const [queueItems, setQueueItems] = useState<OfflineQueueItem[]>([]);
  const [auditEntries, setAuditEntries] = useState<InferenceAuditEntry[]>([]);
  const [firestoreSyncedCount, setFirestoreSyncedCount] = useState<number>(0);

  const [localCapability, setLocalCapability] = useState<LocalModelCapability>({
    status: 'unsupported',
    supportedInBrowser: false,
    checkedAt: Date.now(),
    detail: 'Checking Chrome Built-in AI availability...',
  });
  const [storageQuota, setStorageQuota] = useState<StorageQuotaInfo>({
    usageBytes: 0,
    quotaBytes: 0,
    supported: false,
  });
  const [serverHealth, setServerHealth] = useState<ServerHealthInfo>({
    checked: false,
    reachable: false,
    geminiConfigured: false,
  });
  const [firebaseStatus, setFirebaseStatus] = useState<FirebaseRuntimeStatus>({
    projectId: firebaseProjectInfo.projectId,
    firestoreDatabaseId: firebaseProjectInfo.firestoreDatabaseId,
    aiLogicInitialized: true,
    appCheckStatus,
    remoteConfigForceLocal: false,
    remoteConfigSource: 'default',
    authReady: false,
    userUid: null,
    userEmail: null,
    userDisplayName: null,
    firestoreConnected: false,
  });

  const [loadingStep, setLoadingStep] = useState<LoadingStep>('idle');
  const [isHydrated, setIsHydrated] = useState<boolean>(false);
  const [lastRecordId, setLastRecordId] = useState<string | null>(null);
  const [lastSyncResult, setLastSyncResult] = useState<SyncFlushResult | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'info' | 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const effectivelyOnline = browserOnline && !simulateBlackout;
  const forceLocal = manualForceLocal || firebaseStatus.remoteConfigForceLocal;

  const refreshFromLocalStore = useCallback(async () => {
    const store = storeRef.current;
    const [storedIncidents, storedRecords, storedQueue, storedAudits, quota] = await Promise.all([
      store.listIncidents(),
      store.listTriageRecords(),
      store.listQueueItems(),
      store.listAuditEntries(),
      getBrowserStorageQuota(),
    ]);

    if (storedIncidents.length === 0) {
      for (const inc of DEFAULT_INCIDENTS) {
        await store.saveIncident(inc);
      }
      setIncidents(DEFAULT_INCIDENTS);
    } else {
      setIncidents(storedIncidents);
    }

    setRecords(storedRecords);
    setQueueItems(storedQueue);
    setAuditEntries(storedAudits);
    setStorageQuota(quota);
    setIsHydrated(true);
  }, []);

  const checkServerHealth = useCallback(async (canConnect: boolean) => {
    if (!canConnect) {
      setServerHealth({ checked: true, reachable: false, geminiConfigured: false });
      return;
    }
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (!res.ok) throw new Error('Health check failed');
      const data = (await res.json()) as { geminiConfigured?: boolean };
      setServerHealth({
        checked: true,
        reachable: true,
        geminiConfigured: Boolean(data.geminiConfigured),
      });
    } catch {
      setServerHealth({ checked: true, reachable: false, geminiConfigured: false });
    }
  }, []);

  const refreshRemoteConfig = useCallback(async () => {
    const rc = await fetchRemoteForceLocal(effectivelyOnline);
    setFirebaseStatus((prev) => ({
      ...prev,
      remoteConfigForceLocal: rc.forceLocal,
      remoteConfigSource: rc.source,
    }));
    return rc;
  }, [effectivelyOnline]);

  const probeLocalAi = useCallback(async () => {
    const cap = await probeChromeLanguageModel();
    setLocalCapability(cap);
    return cap;
  }, []);

  const downloadLocalModel = useCallback(async () => {
    setLocalCapability((prev) => ({
      ...prev,
      status: 'downloading',
      downloadProgress: 0,
      detail: 'Downloading Gemini Nano weights locally...',
    }));
    const cap = await initializeChromeLanguageModel((percent) => {
      setLocalCapability((prev) => ({
        ...prev,
        status: 'downloading',
        downloadProgress: percent,
        detail: `Downloading Gemini Nano locally (${percent}%)...`,
      }));
    });
    setLocalCapability(cap);
  }, []);

  const flushSyncNow = useCallback(
    async (overrideOnline?: boolean) => {
      const canTransmit = overrideOnline ?? effectivelyOnline;
      const result = await syncEngineRef.current.flushQueue(canTransmit);
      setLastSyncResult(result);
      await refreshFromLocalStore();
      if (!result.skippedOffline && result.flushedCount > 0) {
        setStatusBanner({
          type: 'success',
          message: firebaseStatus.userUid
            ? `Synced ${result.flushedCount} queued triage record${result.flushedCount === 1 ? '' : 's'} to Cloud Firestore & server queue.`
            : `Synced ${result.flushedCount} queued triage record${result.flushedCount === 1 ? '' : 's'} to server queue.`,
        });
      } else if (result.failedCount > 0) {
        setStatusBanner({
          type: 'warning',
          message: `${result.failedCount} record(s) retained in local IndexedDB queue for retry.`,
        });
      }
      return result;
    },
    [effectivelyOnline, firebaseStatus.userUid, refreshFromLocalStore]
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = subscribeResponderAuth((user) => {
      setFirebaseStatus((prev) => ({
        ...prev,
        authReady: true,
        userUid: user?.uid ?? null,
        userEmail: user?.email ?? null,
        userDisplayName: user?.displayName ?? null,
      }));
    });
    return () => unsubscribe();
  }, []);

  // Firestore startup testConnection + Remote Config fetch
  useEffect(() => {
    let active = true;
    void (async () => {
      const [connected, rc] = await Promise.all([
        effectivelyOnline ? testFirestoreConnection() : Promise.resolve(false),
        fetchRemoteForceLocal(effectivelyOnline),
      ]);
      if (!active) return;
      setFirebaseStatus((prev) => ({
        ...prev,
        firestoreConnected: connected,
        remoteConfigForceLocal: rc.forceLocal,
        remoteConfigSource: rc.source,
      }));
    })();
    return () => {
      active = false;
    };
  }, [effectivelyOnline]);

  // Authenticated Firestore real-time subscription (only when auth ready + signed in + online)
  useEffect(() => {
    if (!firebaseStatus.authReady || !firebaseStatus.userUid || !effectivelyOnline) {
      setFirestoreSyncedCount(0);
      return;
    }
    const unsubscribe = subscribeIncidentFirestoreDocs(
      activeIncidentId,
      firebaseStatus.userUid,
      (docs) => {
        setFirestoreSyncedCount(docs.length);
      }
    );
    return () => unsubscribe();
  }, [activeIncidentId, effectivelyOnline, firebaseStatus.authReady, firebaseStatus.userUid]);

  // Initial hydration + online/offline listeners
  useEffect(() => {
    void refreshFromLocalStore();
    void probeLocalAi();
    void checkServerHealth(effectivelyOnline);
  }, [refreshFromLocalStore, probeLocalAi, checkServerHealth, effectivelyOnline]);

  useEffect(() => {
    const handleOnline = () => {
      setBrowserOnline(true);
    };
    const handleOffline = () => {
      setBrowserOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Auto-flush queue when connectivity returns
  const prevOnlineRef = useRef<boolean>(effectivelyOnline);
  useEffect(() => {
    const wasOnline = prevOnlineRef.current;
    prevOnlineRef.current = effectivelyOnline;
    if (effectivelyOnline && !wasOnline) {
      void checkServerHealth(true);
      void flushSyncNow(true);
    } else if (effectivelyOnline && queueItems.length > 0 && isHydrated && !wasOnline) {
      void flushSyncNow(true);
    }
  }, [effectivelyOnline, queueItems.length, isHydrated, checkServerHealth, flushSyncNow]);

  const signInGoogle = useCallback(async () => {
    try {
      const user = await signInWithGoogleResponder();
      setStatusBanner({
        type: 'success',
        message: `Signed in as ${user.email ?? user.displayName ?? 'Responder'}. Cloud Firestore sync enabled.`,
      });
      if (effectivelyOnline && queueItems.length > 0) {
        await flushSyncNow(true);
      }
    } catch (err) {
      setStatusBanner({
        type: 'warning',
        message:
          err instanceof Error
            ? `Google Sign-In cancelled or blocked: ${err.message}`
            : 'Google Sign-In did not complete. Local IndexedDB mode remains active.',
      });
    }
  }, [effectivelyOnline, flushSyncNow, queueItems.length]);

  const signOutGoogle = useCallback(async () => {
    await signOutResponder();
    setStatusBanner({
      type: 'info',
      message: 'Signed out of Cloud Firestore. Local IndexedDB field triage remains operational.',
    });
  }, []);

  const submitTriage = useCallback(
    async (params: {
      rawInputText: string;
      inputChannel: 'text' | 'voice' | 'preset';
      patientLabel?: string;
      presetScenarioId?: string;
    }): Promise<TriageRecord> => {
      const cleanText = sanitizeFieldInput(params.rawInputText);
      if (cleanText.length < 3) {
        throw new Error('Please enter at least 3 characters of clinical observations.');
      }

      const recordId = generateUuidV4();
      const incidentRecords = records.filter((r) => r.incidentId === activeIncidentId);
      const patientLabel =
        params.patientLabel?.trim() ||
        `PT-${activeIncidentId.split('-').pop() ?? 'MCI'}-${String(
          incidentRecords.length + 1
        ).padStart(2, '0')}`;

      try {
        setLoadingStep('capability');
        const hybridResult = await runHybridInference({
          recordId,
          incidentId: activeIncidentId,
          rawInputText: cleanText,
          inputChannel: params.inputChannel,
          isOnline: browserOnline,
          simulateBlackout,
          forceLocal,
          firebaseAiImpl: runFirebaseAiLogicInference,
          onStepChange: (step) => setLoadingStep(step),
        });

        setLoadingStep('protocol');
        const deterministicTriage = evaluateStartAdult(hybridResult.observations);
        const now = Date.now();

        const record: TriageRecord = {
          id: recordId,
          incidentId: activeIncidentId,
          isSyntheticDemo: true,
          presetScenarioId: params.presetScenarioId,
          patientLabel,
          intakeText: cleanText,
          intakeChannel: params.inputChannel,
          observations: hybridResult.observations,
          deterministicTriage,
          cloudSummary: hybridResult.cloudSummary,
          humanReview: createInitialHumanReview(deterministicTriage),
          inferenceAuditId: hybridResult.audit.requestId,
          syncState: 'local_only',
          version: 1,
          createdAt: now,
          updatedAt: now,
        };

        await storeRef.current.saveAuditEntry(hybridResult.audit);
        await syncEngineRef.current.commitLocalAndEnqueue(record);
        setLastRecordId(record.id);

        if (effectivelyOnline) {
          await syncEngineRef.current.flushQueue(true);
        }

        await refreshFromLocalStore();
        setStatusBanner({
          type: effectivelyOnline ? 'success' : 'info',
          message: effectivelyOnline
            ? `Assessed ${patientLabel} as ${deterministicTriage.urgency} and synced.`
            : `Offline Shield active: ${patientLabel} assessed locally as ${deterministicTriage.urgency} and queued in IndexedDB.`,
        });
        return (await storeRef.current.getTriageRecord(record.id)) ?? record;
      } finally {
        setLoadingStep('idle');
      }
    },
    [
      activeIncidentId,
      browserOnline,
      effectivelyOnline,
      forceLocal,
      records,
      refreshFromLocalStore,
      simulateBlackout,
    ]
  );

  const confirmAssessment = useCallback(
    async (recordId: string, reviewerLabel = 'Field Supervisor') => {
      const existing = await storeRef.current.getTriageRecord(recordId);
      if (!existing) return;

      const updated: TriageRecord = {
        ...existing,
        humanReview: evaluateHumanReview(existing.deterministicTriage, {
          type: 'confirm',
          reviewerLabel,
        }),
        version: existing.version + 1,
        updatedAt: Date.now(),
      };

      await syncEngineRef.current.commitLocalAndEnqueue(updated);
      if (effectivelyOnline) {
        await syncEngineRef.current.flushQueue(true);
      }
      await refreshFromLocalStore();
    },
    [effectivelyOnline, refreshFromLocalStore]
  );

  const overrideAssessment = useCallback(
    async (
      recordId: string,
      urgency: TriageUrgency,
      reason: string,
      reviewerLabel = 'Field Supervisor'
    ) => {
      const existing = await storeRef.current.getTriageRecord(recordId);
      if (!existing) return;

      const updated: TriageRecord = {
        ...existing,
        humanReview: evaluateHumanReview(existing.deterministicTriage, {
          type: 'override',
          urgency,
          reason,
          reviewerLabel,
        }),
        version: existing.version + 1,
        updatedAt: Date.now(),
      };

      await syncEngineRef.current.commitLocalAndEnqueue(updated);
      if (effectivelyOnline) {
        await syncEngineRef.current.flushQueue(true);
      }
      await refreshFromLocalStore();
    },
    [effectivelyOnline, refreshFromLocalStore]
  );

  const seedMciBatch = useCallback(async () => {
    const walkingWounded = {
      id: 'walking_wounded',
      patientLabel: 'PT-ALPHA-04',
      narrative:
        '31-year-old female firefighter ambulatory and walking around staging perimeter with minor forearm abrasions and mild smoke exposure. Vitals stable.',
    };

    for (const preset of PRESET_SCENARIOS) {
      await submitTriage({
        rawInputText: preset.narrative,
        inputChannel: 'preset',
        patientLabel: preset.patientLabel,
        presetScenarioId: preset.id,
      });
    }
    await submitTriage({
      rawInputText: walkingWounded.narrative,
      inputChannel: 'preset',
      patientLabel: walkingWounded.patientLabel,
      presetScenarioId: walkingWounded.id,
    });
  }, [submitTriage]);

  const resetDemoData = useCallback(async () => {
    await storeRef.current.clearAll();
    if (effectivelyOnline) {
      try {
        await fetch('/api/triage-queue', {
          method: 'DELETE',
          headers: { 'X-Lifeline-Reset': 'confirm' },
        });
      } catch {
        // ignore if server unavailable
      }
    }
    setLastRecordId(null);
    await refreshFromLocalStore();
    setStatusBanner({
      type: 'info',
      message: 'Cleared local IndexedDB records and reset triage session.',
    });
  }, [effectivelyOnline, refreshFromLocalStore]);

  const createIncident = useCallback(
    async (name: string, sector: string) => {
      const cleanName = sanitizeFieldInput(name);
      const cleanSector = sanitizeFieldInput(sector);
      if (!cleanName) return;
      const newInc: IncidentSession = {
        id: `MCI-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        name: cleanName,
        sector: cleanSector || 'Field Sector',
        createdAt: Date.now(),
        isActive: true,
      };
      await storeRef.current.saveIncident(newInc);
      setActiveIncidentId(newInc.id);
      await refreshFromLocalStore();
    },
    [refreshFromLocalStore]
  );

  const activeIncidentRecords = useMemo(
    () => records.filter((r) => r.incidentId === activeIncidentId),
    [records, activeIncidentId]
  );

  const urgencyCounts = useMemo(() => {
    const counts: Record<TriageUrgency, number> = {
      IMMEDIATE: 0,
      DELAYED: 0,
      MINOR: 0,
      EXPECTANT: 0,
    };
    for (const rec of activeIncidentRecords) {
      counts[rec.humanReview.effectiveUrgency] += 1;
    }
    return counts;
  }, [activeIncidentRecords]);

  const lastRecord = useMemo(
    () => records.find((r) => r.id === lastRecordId) ?? activeIncidentRecords[0] ?? null,
    [records, lastRecordId, activeIncidentRecords]
  );

  return {
    browserOnline,
    simulateBlackout,
    setSimulateBlackout,
    forceLocal,
    manualForceLocal,
    setForceLocal: setManualForceLocal,
    effectivelyOnline,
    incidents,
    activeIncidentId,
    setActiveIncidentId,
    records,
    activeIncidentRecords,
    urgencyCounts,
    queueItems,
    auditEntries,
    firestoreSyncedCount,
    localCapability,
    storageQuota,
    serverHealth,
    firebaseStatus,
    loadingStep,
    isHydrated,
    lastRecord,
    lastSyncResult,
    statusBanner,
    setStatusBanner,
    submitTriage,
    confirmAssessment,
    overrideAssessment,
    flushSyncNow,
    probeLocalAi,
    downloadLocalModel,
    refreshRemoteConfig,
    signInGoogle,
    signOutGoogle,
    seedMciBatch,
    resetDemoData,
    createIncident,
  };
}
