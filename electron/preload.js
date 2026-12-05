import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("masterDiscipline", {
  initDatabase: () =>
    ipcRenderer.invoke("db:init"),

  getAllRecords: () =>
    ipcRenderer.invoke("db:getAllRecords"),

  saveRecords: (records) =>
    ipcRenderer.invoke("db:saveRecords", records),

  replaceAllRecords: (records) =>
    ipcRenderer.invoke("db:replaceAllRecords", records),
});