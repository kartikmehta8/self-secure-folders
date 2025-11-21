const { app, BrowserWindow, ipcMain, dialog, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const fsPromises = fs.promises;
const crypto = require("node:crypto");

const MAX_ENCRYPTED_FILES = 5000;
let encryptedFileCount = 0;

/** @typedef {{ minAge: number; gender: string | null; requireOfacClear: boolean }} FolderConditions */

/** @typedef {{
 *  id: string;
 *  label: string;
 *  sourcePath: string;
 *  encryptedPath: string;
 *  createdAt: string;
 *  updatedAt: string;
 *  conditions: FolderConditions;
 *  key: string; // base64
 * }} StoredFolder */

let mainWindow;
let configPath;
let encryptedRoot;
let decryptedRoot;
/** @type {StoredFolder[]} */
let folders = [];

function getUserDataPaths() {
  const userData = app.getPath("userData");
  encryptedRoot = path.join(userData, "encrypted-folders");
  decryptedRoot = path.join(userData, "decrypted-folders");
  configPath = path.join(userData, "encrypted-folders.json");
  fs.mkdirSync(encryptedRoot, { recursive: true });
  fs.mkdirSync(decryptedRoot, { recursive: true });
}

async function loadConfig() {
  try {
    const raw = await fsPromises.readFile(configPath, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.folders)) {
      folders = parsed.folders;
    }
  } catch {
    folders = [];
  }
}

async function saveConfig() {
  const payload = {
    folders,
    updatedAt: new Date().toISOString(),
  };
  await fsPromises.writeFile(configPath, JSON.stringify(payload, null, 2), {
    encoding: "utf8",
  });
}

/**
 * @param {string} folderId
 */
function findFolder(folderId) {
  return folders.find((f) => f.id === folderId) || null;
}

/**
 * @param {string} dir
 */
async function ensureDir(dir) {
  await fsPromises.mkdir(dir, { recursive: true });
}

/**
 * Encrypt a single file with AES-256-GCM.
 * @param {string} sourcePath
 * @param {string} targetPath
 * @param {Buffer} key
 */
async function encryptFile(sourcePath, targetPath, key) {
  if (encryptedFileCount >= MAX_ENCRYPTED_FILES) {
    throw new Error(
      "Folder is too large to encrypt. Please choose a smaller folder or exclude heavy subdirectories.",
    );
  }
  encryptedFileCount += 1;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const data = await fsPromises.readFile(sourcePath);
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const payload = Buffer.concat([iv, authTag, encrypted]);
  await ensureDir(path.dirname(targetPath));
  await fsPromises.writeFile(targetPath, payload);
}

/**
 * Decrypt a single file with AES-256-GCM.
 * @param {string} sourcePath
 * @param {string} targetPath
 * @param {Buffer} key
 */
async function decryptFile(sourcePath, targetPath, key) {
  const payload = await fsPromises.readFile(sourcePath);
  if (payload.length < 28) {
    throw new Error("Encrypted payload too small");
  }
  const iv = payload.subarray(0, 12);
  const authTag = payload.subarray(12, 28);
  const ciphertext = payload.subarray(28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  await ensureDir(path.dirname(targetPath));
  await fsPromises.writeFile(targetPath, decrypted);
}

/**
 * Recursively encrypt a directory tree into a target directory.
 * @param {string} sourceDir
 * @param {string} targetDir
 * @param {Buffer} key
 */
async function encryptDirectory(sourceDir, targetDir, key) {
  const entries = await fsPromises.readdir(sourceDir, { withFileTypes: true });
  await ensureDir(targetDir);
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    if (
      entry.isDirectory() &&
      (entry.name === "node_modules" ||
        entry.name === ".git" ||
        entry.name === ".next" ||
        entry.name === "dist" ||
        entry.name === "build")
    ) {
      continue;
    }
    const srcPath = path.join(sourceDir, entry.name);
    const destPath = path.join(targetDir, entry.name);
    if (entry.isDirectory()) {
      await encryptDirectory(srcPath, destPath, key);
    } else if (entry.isFile()) {
      await encryptFile(srcPath, destPath, key);
    }
  }
}

/**
 * Recursively decrypt a directory tree from encrypted storage into a plain directory.
 * @param {string} sourceDir
 * @param {string} targetDir
 * @param {Buffer} key
 */
async function decryptDirectory(sourceDir, targetDir, key) {
  const entries = await fsPromises.readdir(sourceDir, { withFileTypes: true });
  await ensureDir(targetDir);
  for (const entry of entries) {
    const srcPath = path.join(sourceDir, entry.name);
    const destName = entry.isDirectory()
      ? entry.name
      : entry.name.replace(/\\.enc$/, "");
    const destPath = path.join(targetDir, destName);
    if (entry.isDirectory()) {
      await decryptDirectory(srcPath, destPath, key);
    } else if (entry.isFile()) {
      await decryptFile(srcPath, destPath, key);
    }
  }
}

/**
 * @param {StoredFolder} folder
 */
function publicFolder(folder) {
  const { key, ...rest } = folder;
  return rest;
}

async function handleListFolders() {
  return folders.map(publicFolder);
}

async function handleSelectFolder() {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openDirectory"],
  });
  if (result.canceled || !result.filePaths.length) {
    return null;
  }
  return result.filePaths[0];
}

/**
 * @param {{ label: string; sourcePath: string; conditions: FolderConditions }} input
 */
async function handleCreateFolder(input) {
  encryptedFileCount = 0;
  const id = crypto.randomUUID();
  const key = crypto.randomBytes(32);
  const keyBase64 = key.toString("base64");
  const encryptedPathForFolder = path.join(encryptedRoot, id);

  await encryptDirectory(input.sourcePath, encryptedPathForFolder, key);

  let effectiveSourcePath = input.sourcePath;
  try {
    if (process.platform !== "win32") {
      const parentDir = path.dirname(input.sourcePath);
      const baseName = path.basename(input.sourcePath);

      if (!baseName.startsWith(".")) {
        const hiddenPath = path.join(parentDir, `.${baseName}`);
        await fsPromises.rename(input.sourcePath, hiddenPath);
        effectiveSourcePath = hiddenPath;
      }
    }
  } catch (error) {
    console.warn("Failed to hide source folder:", error);
  }

  const now = new Date().toISOString();
  const folder = {
    id,
    label: input.label || path.basename(input.sourcePath),
    sourcePath: effectiveSourcePath,
    encryptedPath: encryptedPathForFolder,
    createdAt: now,
    updatedAt: now,
    conditions: {
      minAge: Number(input.conditions.minAge) || 18,
      gender: input.conditions.gender || null,
      requireOfacClear: Boolean(input.conditions.requireOfacClear),
    },
    key: keyBase64,
  };

  folders.push(folder);
  await saveConfig();
  return publicFolder(folder);
}

/**
 * @param {{ id: string; updates: Partial<{ label: string; conditions: FolderConditions }> }} payload
 */
async function handleUpdateFolder(payload) {
  const { id, updates } = payload;
  const folder = findFolder(id);
  if (!folder) {
    throw new Error("Folder not found");
  }
  if (updates.label !== undefined) {
    folder.label = updates.label;
  }
  if (updates.conditions) {
    folder.conditions = {
      ...folder.conditions,
      ...updates.conditions,
    };
  }
  folder.updatedAt = new Date().toISOString();
  await saveConfig();
  return publicFolder(folder);
}

/**
 * @param {{ id: string }} payload
 */
async function handleDeleteFolder(payload) {
  const { id } = payload;
  const idx = folders.findIndex((f) => f.id === id);
  if (idx === -1) return;
  const [folder] = folders.splice(idx, 1);
  await saveConfig();
  if (folder && folder.encryptedPath) {
    await fsPromises.rm(folder.encryptedPath, { recursive: true, force: true });
  }
  const decryptedPathForFolder = path.join(decryptedRoot, id);
  await fsPromises.rm(decryptedPathForFolder, { recursive: true, force: true });
}

/**
 * @param {{ id: string }} payload
 */
async function handleOpenFolder(payload) {
  const { id } = payload;
  const folder = findFolder(id);
  if (!folder) {
    throw new Error("Folder not found");
  }
  const key = Buffer.from(folder.key, "base64");
  const decryptedPathForFolder = path.join(decryptedRoot, id);
  await fsPromises.rm(decryptedPathForFolder, { recursive: true, force: true });
  await decryptDirectory(folder.encryptedPath, decryptedPathForFolder, key);
  await shell.openPath(decryptedPathForFolder);
  return { path: decryptedPathForFolder };
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    title: "Self Secure Folders",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      devTools: true,
    },
  });

  const startUrl = process.env.ELECTRON_START_URL || "http://localhost:3000";
  void mainWindow.loadURL(startUrl);

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  getUserDataPaths();
  await loadConfig();

  ipcMain.handle("folders:list", handleListFolders);
  ipcMain.handle("folders:selectSource", handleSelectFolder);
  ipcMain.handle("folders:create", (_event, input) =>
    handleCreateFolder(input),
  );
  ipcMain.handle("folders:update", (_event, payload) =>
    handleUpdateFolder(payload),
  );
  ipcMain.handle("folders:delete", (_event, payload) =>
    handleDeleteFolder(payload),
  );
  ipcMain.handle("folders:open", (_event, payload) =>
    handleOpenFolder(payload),
  );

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
