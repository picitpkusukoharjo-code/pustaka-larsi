import type { LarsiDocument, StudyProgressMap } from "../types/larsi";

const DB_NAME = "pustaka-larsi-db";
const DB_VERSION = 2;
const STORE_DOCS = "documents";
const STORE_BLOBS = "pdfBlobs";
const PROGRESS_STORAGE_KEY = "pustaka-larsi-progress-v1";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_DOCS)) {
        db.createObjectStore(STORE_DOCS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadStoredDocuments(): Promise<LarsiDocument[]> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DOCS, "readonly");
      const store = tx.objectStore(STORE_DOCS);
      const req = store.getAll();
      req.onsuccess = () => {
        const docs = (req.result as LarsiDocument[]) || [];
        docs.sort((a, b) => a.slotIndex - b.slotIndex || a.addedAt - b.addedAt);
        resolve(docs);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveAllDocuments(docs: LarsiDocument[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCS, "readwrite");
      const store = tx.objectStore(STORE_DOCS);
      store.clear();
      for (const doc of docs) {
        store.put(doc);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export async function savePdfBlob(docId: string, blob: Blob): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, "readwrite");
      const store = tx.objectStore(STORE_BLOBS);
      store.put(blob, docId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore quota errors
  }
}

export async function loadPdfBlob(docId: string): Promise<Blob | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, "readonly");
      const store = tx.objectStore(STORE_BLOBS);
      const req = store.get(docId);
      req.onsuccess = () => resolve((req.result as Blob) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deletePdfBlob(docId: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, "readwrite");
      const store = tx.objectStore(STORE_BLOBS);
      store.delete(docId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export function loadStudyProgress(): StudyProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return { completedPages: {}, bookmarkedPages: {} };
    const parsed = JSON.parse(raw) as Partial<StudyProgressMap>;
    return {
      completedPages: parsed.completedPages ?? {},
      bookmarkedPages: parsed.bookmarkedPages ?? {},
    };
  } catch {
    return { completedPages: {}, bookmarkedPages: {} };
  }
}

export function saveStudyProgress(progress: StudyProgressMap): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore localStorage failure
  }
}
