/**
 * offlineQueue.ts — the queue of reading changes not yet confirmed by the API.
 *
 * Storage: IndexedDB `lectio-offline` v3, store `pending_reads`
 *   (keyPath 'id', autoIncrement → items flush in the order they were made).
 *   Record: { id, op: 'mark' | 'unmark', verseIds, queuedAt, owner }
 *
 * If IndexedDB is unavailable (storage blocked, or Safari's "connection to
 * Indexed Database server lost" after the app was in the background) the
 * queue reopens the database once and, failing that, keeps working in memory
 * for the rest of the session. A change is never silently dropped because the
 * device database failed — it just won't survive a reload until it syncs.
 *
 * `owner` is the stable user key (see userKey in api.ts), so changes made by
 * one account are never sent as another one after sign-out.
 * `queuedAt` is sent as readAt so offline reads keep the time they happened.
 * Hard cap: 10,000 items. Writes beyond the cap are dropped (dropped: true).
 */
import { openDB, type IDBPDatabase } from 'idb';

const DB_NAME = 'lectio-offline';
const DB_VERSION = 3;
const STORE_NAME = 'pending_reads';
export const QUEUE_CAP = 10_000;

export type QueueOp = 'mark' | 'unmark';

export interface PendingRead {
  id: number;
  op: QueueOp;
  verseIds: number[];
  queuedAt: string;
  /** userKey of whoever made the change; null for items queued before v3. */
  owner: string | null;
}

type NewRecord = Omit<PendingRead, 'id'>;
type StoredRecord = Partial<PendingRead> & { id: number; synced?: boolean };

let dbPromise: Promise<IDBPDatabase> | null = null;
let memoryOnly = false;
const memory: PendingRead[] = [];
let memoryNextId = 1;

function openQueueDb(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
      // v1 used autoIncrement without keyPath — drop and recreate.
      if (oldVersion < 2 && db.objectStoreNames.contains(STORE_NAME)) {
        db.deleteObjectStore(STORE_NAME);
      }
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
      // v2 → v3: records gain `op` and `owner`; defaults applied at read time.
    },
    // The browser closed the connection (e.g. iOS after backgrounding):
    // forget it so the next operation reopens.
    terminated() {
      dbPromise = null;
    },
    blocking() {
      dbPromise = null;
    },
  });
}

/**
 * Runs an IndexedDB operation, reopening the database once if the connection
 * was lost. If IndexedDB still fails, switches to the in-memory queue.
 */
async function run<T>(
  withDb: (db: IDBPDatabase) => Promise<T>,
  inMemory: () => T,
): Promise<T> {
  for (let attempt = 0; attempt < 2 && !memoryOnly; attempt++) {
    try {
      if (!dbPromise) dbPromise = openQueueDb();
      return await withDb(await dbPromise);
    } catch {
      dbPromise = null;
    }
  }
  memoryOnly = true;
  return inMemory();
}

/** False once the queue has fallen back to memory (changes won't survive a reload). */
export function isQueuePersistent(): boolean {
  return !memoryOnly;
}

function normalise(item: StoredRecord): PendingRead {
  return {
    id: item.id,
    op: item.op ?? 'mark',
    verseIds: item.verseIds ?? [],
    queuedAt: item.queuedAt ?? new Date().toISOString(),
    owner: item.owner ?? null,
  };
}

// Enqueues run strictly one after another, so a quick "mark" then "unmark"
// can never be stored (and later sent) in the opposite order.
let enqueueChain: Promise<unknown> = Promise.resolve();

/** Adds a change to the queue. Returns { dropped: true } when the cap is reached. */
export function enqueue(
  op: QueueOp,
  verseIds: number[],
  owner: string | null,
): Promise<{ id: number; dropped: boolean }> {
  const record: NewRecord = { op, verseIds, queuedAt: new Date().toISOString(), owner };
  const result = enqueueChain.then(() =>
    run(
      async (db) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        if ((await tx.store.count()) >= QUEUE_CAP) {
          await tx.done;
          return { id: -1, dropped: true };
        }
        const id = (await tx.store.add(record)) as number;
        await tx.done;
        return { id, dropped: false };
      },
      () => {
        if (memory.length >= QUEUE_CAP) return { id: -1, dropped: true };
        const id = memoryNextId++;
        memory.push({ id, ...record });
        return { id, dropped: false };
      },
    ),
  );
  enqueueChain = result.catch(() => undefined);
  return result;
}

/** All queued changes, oldest first. */
export async function getPendingReads(): Promise<PendingRead[]> {
  const items = await run(
    async (db) => (await db.getAll(STORE_NAME)) as StoredRecord[],
    () => memory.map((m) => ({ ...m })) as StoredRecord[],
  );
  return items
    .filter((item) => !item.synced) // v2 marked items synced instead of deleting them
    .map(normalise)
    .sort((a, b) => a.id - b.id);
}

/** Removes the given items (synced, or permanently rejected by the server). */
export async function removeItems(ids: number[]): Promise<void> {
  if (!ids.length) return;
  const remove = new Set(ids);
  await run(
    async (db) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      for (const id of ids) await tx.store.delete(id);
      await tx.done;
    },
    () => {
      for (let i = memory.length - 1; i >= 0; i--) {
        if (remove.has(memory[i]!.id)) memory.splice(i, 1);
      }
    },
  );
}

/**
 * Whether a queued change belongs to the current user — i.e. may be sent with
 * their credentials and shown on their screen.
 *   - no owner: queued before owners were recorded → current user
 *   - same user → yes
 *   - a guest's change while signed in → yes: guest progress follows the guest
 *     into the account they sign in to (the same rule as guest migration)
 *   - another account's change → no; it waits until that account is back
 */
export function belongsTo(owner: string | null, user: string): boolean {
  if (!owner) return true;
  if (owner === user) return true;
  return owner.startsWith('g:') && user.startsWith('u:');
}

/** Test helper: forget the in-memory state and the cached connection. */
export function resetQueueForTests(): void {
  dbPromise = null;
  memoryOnly = false;
  memory.length = 0;
  memoryNextId = 1;
  enqueueChain = Promise.resolve();
}
