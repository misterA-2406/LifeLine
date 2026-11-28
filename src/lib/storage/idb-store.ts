import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  IncidentSession,
  InferenceAuditEntry,
  OfflineQueueItem,
  TriageRecord,
} from '../../contracts';

interface LifelineDbSchema extends DBSchema {
  triage_records: {
    key: string;
    value: TriageRecord;
    indexes: { 'by-incident': string; 'by-createdAt': number };
  };
  incidents: {
    key: string;
    value: IncidentSession;
  };
  offline_queue: {
    key: string;
    value: OfflineQueueItem;
    indexes: { 'by-status': string; 'by-createdAt': number };
  };
  inference_audits: {
    key: string;
    value: InferenceAuditEntry;
    indexes: { 'by-startedAt': number };
  };
}

export interface LocalStoreAdapter {
  saveTriageRecord(record: TriageRecord): Promise<void>;
  getTriageRecord(id: string): Promise<TriageRecord | undefined>;
  listTriageRecords(incidentId?: string): Promise<TriageRecord[]>;
  deleteTriageRecord(id: string): Promise<void>;
  enqueueSyncItem(item: OfflineQueueItem): Promise<void>;
  listQueueItems(): Promise<OfflineQueueItem[]>;
  removeQueueItem(queueId: string): Promise<void>;
  saveAuditEntry(entry: InferenceAuditEntry): Promise<void>;
  listAuditEntries(): Promise<InferenceAuditEntry[]>;
  saveIncident(incident: IncidentSession): Promise<void>;
  listIncidents(): Promise<IncidentSession[]>;
  clearAll(): Promise<void>;
}

const DB_NAME = 'lifeline_hybrid_db';
const DB_VERSION = 1;

class IndexedDbLocalStore implements LocalStoreAdapter {
  private dbPromise: Promise<IDBPDatabase<LifelineDbSchema>> | null = null;

  private getDb(): Promise<IDBPDatabase<LifelineDbSchema>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<LifelineDbSchema>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('triage_records')) {
            const store = db.createObjectStore('triage_records', { keyPath: 'id' });
            store.createIndex('by-incident', 'incidentId');
            store.createIndex('by-createdAt', 'createdAt');
          }
          if (!db.objectStoreNames.contains('incidents')) {
            db.createObjectStore('incidents', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('offline_queue')) {
            const qStore = db.createObjectStore('offline_queue', { keyPath: 'queueId' });
            qStore.createIndex('by-status', 'status');
            qStore.createIndex('by-createdAt', 'createdAt');
          }
          if (!db.objectStoreNames.contains('inference_audits')) {
            const aStore = db.createObjectStore('inference_audits', { keyPath: 'requestId' });
            aStore.createIndex('by-startedAt', 'startedAt');
          }
        },
      });
    }
    return this.dbPromise;
  }

  async saveTriageRecord(record: TriageRecord): Promise<void> {
    const db = await this.getDb();
    await db.put('triage_records', record);
  }

  async getTriageRecord(id: string): Promise<TriageRecord | undefined> {
    const db = await this.getDb();
    return db.get('triage_records', id);
  }

  async listTriageRecords(incidentId?: string): Promise<TriageRecord[]> {
    const db = await this.getDb();
    const all = incidentId
      ? await db.getAllFromIndex('triage_records', 'by-incident', incidentId)
      : await db.getAll('triage_records');
    return all.sort((a, b) => b.createdAt - a.createdAt);
  }

  async deleteTriageRecord(id: string): Promise<void> {
    const db = await this.getDb();
    await db.delete('triage_records', id);
  }

  async enqueueSyncItem(item: OfflineQueueItem): Promise<void> {
    const db = await this.getDb();
    await db.put('offline_queue', item);
  }

  async listQueueItems(): Promise<OfflineQueueItem[]> {
    const db = await this.getDb();
    const items = await db.getAll('offline_queue');
    return items.sort((a, b) => a.createdAt - b.createdAt);
  }

  async removeQueueItem(queueId: string): Promise<void> {
    const db = await this.getDb();
    await db.delete('offline_queue', queueId);
  }

  async saveAuditEntry(entry: InferenceAuditEntry): Promise<void> {
    const db = await this.getDb();
    await db.put('inference_audits', entry);
  }

  async listAuditEntries(): Promise<InferenceAuditEntry[]> {
    const db = await this.getDb();
    const entries = await db.getAll('inference_audits');
    return entries.sort((a, b) => b.startedAt - a.startedAt);
  }

  async saveIncident(incident: IncidentSession): Promise<void> {
    const db = await this.getDb();
    await db.put('incidents', incident);
  }

  async listIncidents(): Promise<IncidentSession[]> {
    const db = await this.getDb();
    return db.getAll('incidents');
  }

  async clearAll(): Promise<void> {
    const db = await this.getDb();
    await Promise.all([
      db.clear('triage_records'),
      db.clear('offline_queue'),
      db.clear('inference_audits'),
    ]);
  }
}

export class MemoryLocalStore implements LocalStoreAdapter {
  private records = new Map<string, TriageRecord>();
  private queue = new Map<string, OfflineQueueItem>();
  private audits = new Map<string, InferenceAuditEntry>();
  private incidents = new Map<string, IncidentSession>();

  async saveTriageRecord(record: TriageRecord): Promise<void> {
    this.records.set(record.id, structuredClone(record));
  }
  async getTriageRecord(id: string): Promise<TriageRecord | undefined> {
    const item = this.records.get(id);
    return item ? structuredClone(item) : undefined;
  }
  async listTriageRecords(incidentId?: string): Promise<TriageRecord[]> {
    const list = Array.from(this.records.values()).filter(
      (r) => !incidentId || r.incidentId === incidentId
    );
    return list.sort((a, b) => b.createdAt - a.createdAt);
  }
  async deleteTriageRecord(id: string): Promise<void> {
    this.records.delete(id);
  }
  async enqueueSyncItem(item: OfflineQueueItem): Promise<void> {
    this.queue.set(item.queueId, structuredClone(item));
  }
  async listQueueItems(): Promise<OfflineQueueItem[]> {
    return Array.from(this.queue.values()).sort((a, b) => a.createdAt - b.createdAt);
  }
  async removeQueueItem(queueId: string): Promise<void> {
    this.queue.delete(queueId);
  }
  async saveAuditEntry(entry: InferenceAuditEntry): Promise<void> {
    this.audits.set(entry.requestId, structuredClone(entry));
  }
  async listAuditEntries(): Promise<InferenceAuditEntry[]> {
    return Array.from(this.audits.values()).sort((a, b) => b.startedAt - a.startedAt);
  }
  async saveIncident(incident: IncidentSession): Promise<void> {
    this.incidents.set(incident.id, structuredClone(incident));
  }
  async listIncidents(): Promise<IncidentSession[]> {
    return Array.from(this.incidents.values());
  }
  async clearAll(): Promise<void> {
    this.records.clear();
    this.queue.clear();
    this.audits.clear();
  }
}

let sharedStore: LocalStoreAdapter | null = null;

export function getLocalStore(): LocalStoreAdapter {
  if (!sharedStore) {
    if (typeof indexedDB !== 'undefined') {
      sharedStore = new IndexedDbLocalStore();
    } else {
      sharedStore = new MemoryLocalStore();
    }
  }
  return sharedStore;
}
