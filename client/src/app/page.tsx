"use client";

import { useEffect, useState } from "react";

import { FolderForm } from "./components/FolderForm";
import { FolderList } from "./components/FolderList";
import { VerificationDialog } from "./components/VerificationDialog";
import { hasElectron, type EncryptedFolder } from "./types";

export default function Home() {
  const [folders, setFolders] = useState<EncryptedFolder[]>([]);
  const [editingFolder, setEditingFolder] = useState<EncryptedFolder | null>(
    null,
  );
  const [verificationTarget, setVerificationTarget] =
    useState<EncryptedFolder | null>(null);

  useEffect(() => {
    if (!hasElectron()) return;
    void window.electronAPI!.listFolders().then(setFolders);
  }, []);

  const handleFoldersChange = (
    updater: (prev: EncryptedFolder[]) => EncryptedFolder[],
  ) => {
    setFolders((prev) => updater(prev));
  };

  const handleDeleteFolder = async (folder: EncryptedFolder) => {
    if (!hasElectron()) return;
    await window.electronAPI!.deleteFolder(folder.id);
    setFolders((prev) => prev.filter((f) => f.id !== folder.id));
    if (editingFolder?.id === folder.id) {
      setEditingFolder(null);
    }
  };

  const handleConfigureNew = () => {
    setEditingFolder(null);
  };

  const backendEndpoint =
    process.env.NEXT_PUBLIC_SELF_ENDPOINT || "http://localhost:3001/api/verify";

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-stone-950 to-slate-900 px-4 py-8 text-slate-50">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-teal-300">
              Self secure folders
            </p>
            <h1 className="text-xl font-semibold text-slate-50">
              Encrypted folder access, powered by Self
            </h1>
            <p className="max-w-2xl text-xs text-slate-300">
              Configure encrypted folders on your machine and gate access behind
              Self-powered identity proofs. Each folder can define its own
              minimum age, gender and OFAC requirements.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-teal-500/30 bg-black/40 px-3 py-1.5 text-[11px] text-teal-100 shadow-md shadow-teal-900/40">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow shadow-emerald-500/70" />
            <span>Backend:</span>
            <span className="font-mono text-[10px]">{backendEndpoint}</span>
          </div>
        </header>

        <section className="grid gap-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            <FolderList
              folders={folders}
              onOpen={(folder) => setVerificationTarget(folder)}
              onEdit={setEditingFolder}
              onDelete={handleDeleteFolder}
              onConfigureNew={handleConfigureNew}
            />
          </div>

          <FolderForm
            editingFolder={editingFolder}
            setEditingFolder={setEditingFolder}
            onFoldersChange={handleFoldersChange}
          />
        </section>
      </div>

      {verificationTarget && (
        <VerificationDialog
          folder={verificationTarget}
          onClose={() => setVerificationTarget(null)}
        />
      )}
    </main>
  );
}
