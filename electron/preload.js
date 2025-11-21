const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  listFolders: () => ipcRenderer.invoke("folders:list"),
  selectSourceFolder: () => ipcRenderer.invoke("folders:selectSource"),
  createFolder: (input) => ipcRenderer.invoke("folders:create", input),
  updateFolder: (id, updates) =>
    ipcRenderer.invoke("folders:update", { id, updates }),
  deleteFolder: (id) => ipcRenderer.invoke("folders:delete", { id }),
  openFolder: (id) => ipcRenderer.invoke("folders:open", { id }),
});
