import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { TriageRecord } from '../../contracts';
import type { SyncTransport } from '../storage/sync-engine';
import { auth, db } from './client';
import { handleFirestoreError, OperationType } from './error-handler';
import {
  buildFirestoreTriageCreatePayload,
  buildFirestoreTriageUpdatePayload,
  sanitizeFirestoreId,
} from './firestore-payload';

export const hybridFirestoreSyncTransport: SyncTransport = {
  async upsertRecord(record: TriageRecord, idempotencyKey: string) {
    const now = Date.now();

    // Always mirror to local Express demo queue best-effort when reachable
    let serverSyncedAt = now;
    let duplicateIgnored = false;
    try {
      const response = await fetch(`/api/triage-queue/${encodeURIComponent(record.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({ record, idempotencyKey }),
      });
      if (response.ok) {
        const resJson = (await response.json()) as {
          serverSyncedAt: number;
          duplicateIgnored?: boolean;
        };
        serverSyncedAt = resJson.serverSyncedAt;
        duplicateIgnored = Boolean(resJson.duplicateIgnored);
      } else if (!auth.currentUser) {
        throw new Error(`Sync failed with HTTP ${response.status}`);
      }
    } catch (err) {
      if (!auth.currentUser) {
        throw err instanceof Error ? err : new Error('Server queue sync failed');
      }
    }

    // Authenticated Google responder -> write directly to Cloud Firestore under strict security rules
    const currentUser = auth.currentUser;
    if (currentUser && currentUser.emailVerified) {
      const safeId = sanitizeFirestoreId(record.id, 128);
      const docPath = `triage_queue/${safeId}`;
      const docRef = doc(db, 'triage_queue', safeId);

      let exists = false;
      try {
        const snap = await getDoc(docRef);
        exists = snap.exists();
      } catch (err) {
        // If document does not exist, a strict owner get rule throws permission-denied on missing doc
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.includes('permission-denied') && !msg.includes('Missing or insufficient permissions')) {
          handleFirestoreError(err, OperationType.GET, docPath);
        }
        exists = false;
      }

      if (!exists) {
        try {
          const payload = buildFirestoreTriageCreatePayload(
            record,
            currentUser.uid,
            idempotencyKey,
            serverTimestamp()
          );
          await setDoc(docRef, payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, docPath);
        }
      } else {
        try {
          const updatePayload = buildFirestoreTriageUpdatePayload(
            record,
            idempotencyKey,
            serverTimestamp()
          );
          await updateDoc(docRef, { ...updatePayload });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, docPath);
        }
      }
    }

    return {
      serverSyncedAt,
      duplicateIgnored,
    };
  },
};

export interface FirestoreSyncedSummary {
  id: string;
  patientLabel: string;
  effectiveUrgency: string;
  reviewStatus: string;
  version: number;
}

export function subscribeIncidentFirestoreDocs(
  incidentId: string,
  uid: string,
  onDocs: (docs: FirestoreSyncedSummary[]) => void
): () => void {
  const path = 'triage_queue';
  const q = query(
    collection(db, path),
    where('createdByUid', '==', uid),
    where('incidentId', '==', sanitizeFirestoreId(incidentId, 64))
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: FirestoreSyncedSummary[] = snapshot.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id ?? d.id),
          patientLabel: String(data.patientLabel ?? 'PT'),
          effectiveUrgency: String(data.effectiveUrgency ?? 'IMMEDIATE'),
          reviewStatus: String(data.reviewStatus ?? 'unreviewed'),
          version: typeof data.version === 'number' ? data.version : 1,
        };
      });
      onDocs(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
