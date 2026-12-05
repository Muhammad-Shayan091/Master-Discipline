import { app, BrowserWindow, ipcMain } from "electron";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import initSqlJs from "sql.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow;
let db;
let databasePath;

async function initializeDatabase() {
  const SQL = await initSqlJs({
    locateFile: (file) =>
      path.join(__dirname, "../node_modules/sql.js/dist", file),
  });

  databasePath = path.join(
    app.getPath("userData"),
    "master-discipline.sqlite"
  );

  if (fs.existsSync(databasePath)) {
    const fileBuffer = fs.readFileSync(databasePath);
    db = new SQL.Database(new Uint8Array(fileBuffer));
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS daily_records (
      date TEXT PRIMARY KEY,
      record_json TEXT NOT NULL
    )
  `);

  saveDatabase();
}

function saveDatabase() {
  const data = db.export();
  fs.writeFileSync(databasePath, Buffer.from(data));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 650,
    backgroundColor: "#0b1120",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, "../dist/index.html")
    );
  }
}

ipcMain.handle("db:init", async () => {
  await initializeDatabase();
  return true;
});

ipcMain.handle("db:getAllRecords", () => {
  const result = db.exec("SELECT record_json FROM daily_records");

  if (!result.length) return [];

  return result[0].values.map((row) => JSON.parse(row[0]));
});

ipcMain.handle("db:saveRecords", (_, records) => {
  const insert = db.prepare(`
    INSERT OR REPLACE INTO daily_records (date, record_json)
    VALUES (?, ?)
  `);

  db.run("BEGIN TRANSACTION");

  try {
    for (const [date, record] of Object.entries(records)) {
      insert.run([date, JSON.stringify({ ...record, date })]);
    }

    db.run("COMMIT");
    saveDatabase();

    return true;
  } catch (error) {
    db.run("ROLLBACK");
    throw error;
  } finally {
    insert.free();
  }
});

ipcMain.handle("db:replaceAllRecords", (_, records) => {
  const insert = db.prepare(`
    INSERT OR REPLACE INTO daily_records (date, record_json)
    VALUES (?, ?)
  `);

  db.run("BEGIN TRANSACTION");

  try {
    db.run("DELETE FROM daily_records");

    for (const record of records) {
      if (!record.date) continue;

      insert.run([record.date, JSON.stringify(record)]);
    }

    db.run("COMMIT");
    saveDatabase();

    return true;
  } catch (error) {
    db.run("ROLLBACK");
    throw error;
  } finally {
    insert.free();
  }
});

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});