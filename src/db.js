const DB_NAME = "MasterDisciplineDB";
const DB_VERSION = 1;
const STORE_NAME = "dailyRecords";

const BACKUP_FORMAT = "MASTER_DISCIPLINE_BACKUP";
const BACKUP_VERSION = 1;

let dbPromise = null;
let writeQueue = Promise.resolve();

const isElectron = () =>
  typeof window !== "undefined" &&
  Boolean(window.masterDiscipline);

function openBrowserDatabase() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {
          keyPath: "date",
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

export async function initDatabase() {
  if (isElectron()) {
    await window.masterDiscipline.initDatabase();
    return true;
  }

  await openBrowserDatabase();
  return true;
}

export async function migrateOldRecords() {
  // Existing localStorage migration is only needed in the browser.
  // Electron records will be imported through the JSON backup.
  if (isElectron()) return true;

  const db = await openBrowserDatabase();

  const migrationKey = "masterDisciplineMigrationComplete";

  if (localStorage.getItem(migrationKey)) return true;

  const oldRecords = localStorage.getItem("masterDisciplineRecords");

  if (oldRecords) {
    try {
      const parsed = JSON.parse(oldRecords);

      const records = Array.isArray(parsed)
        ? parsed
        : Object.entries(parsed).map(([date, record]) => ({
            ...record,
            date,
          }));

      await saveRecords(
        Object.fromEntries(
          records
            .filter((record) => record.date)
            .map((record) => [record.date, record])
        )
      );
    } catch (error) {
      console.error("Old records migration failed:", error);
    }
  }

  localStorage.setItem(migrationKey, "true");
  return true;
}

export async function getAllRecords() {
  if (isElectron()) {
    return window.masterDiscipline.getAllRecords();
  }

  const db = await openBrowserDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).getAll();

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export async function getRecord(date) {
  if (isElectron()) {
    const records = await getAllRecords();
    return records.find((record) => record.date === date) || null;
  }

  const db = await openBrowserDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(date);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function saveRecords(records) {
  writeQueue = writeQueue.then(async () => {
    if (isElectron()) {
      await window.masterDiscipline.saveRecords(records);
      return;
    }

    const db = await openBrowserDatabase();

    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);

      Object.entries(records).forEach(([date, record]) => {
        store.put({
          ...record,
          date,
        });
      });

      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  });

  return writeQueue;
}

export async function saveRecord(record) {
  if (!record?.date) {
    throw new Error("A valid record date is required.");
  }

  return saveRecords({
    [record.date]: record,
  });
}

export function createBackupData(records) {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    records,
  };
}

export function downloadBackup(records) {
  const backup = createBackupData(records);

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `Master-Discipline-Backup-${new Date()
    .toISOString()
    .slice(0, 10)}.json`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

export function validateBackup(backup) {
  if (
    !backup ||
    backup.format !== BACKUP_FORMAT ||
    backup.version !== BACKUP_VERSION ||
    !Array.isArray(backup.records)
  ) {
    throw new Error("Invalid MASTER DISCIPLINE backup file.");
  }

  const records = backup.records.map((record) => {
    if (
      !record ||
      typeof record.date !== "string" ||
      !record.date
    ) {
      throw new Error("Backup contains an invalid date record.");
    }

    let completed = record.completed || {};

    if (Array.isArray(completed)) {
      completed = Object.fromEntries(
        completed.map((id) => [id, true])
      );
    }

    if (
      typeof completed !== "object" ||
      completed === null
    ) {
      completed = {};
    }

    return {
      ...record,
      completed,
    };
  });

  return {
    ...backup,
    records,
  };
}

export async function restoreBackupFile(file) {
  if (!file) {
    throw new Error("No backup file selected.");
  }

  const text = await file.text();
  const parsed = JSON.parse(text);
  const backup = validateBackup(parsed);

  if (isElectron()) {
    await window.masterDiscipline.replaceAllRecords(
      backup.records
    );
  } else {
    const db = await openBrowserDatabase();

    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);

      store.clear();

      backup.records.forEach((record) => {
        store.put(record);
      });

      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  return backup.records;
}