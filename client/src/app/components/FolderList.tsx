import type { EncryptedFolder } from "../types";

type Props = {
  folders: EncryptedFolder[];
  onOpen: (folder: EncryptedFolder) => void;
  onEdit: (folder: EncryptedFolder) => void;
  onDelete: (folder: EncryptedFolder) => void;
  onConfigureNew?: () => void;
};

export function FolderList({
  folders,
  onOpen,
  onEdit,
  onDelete,
  onConfigureNew,
}: Props) {
  if (folders.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-700/60 bg-black/40 p-4 shadow-xl shadow-black/40">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100">
            Encrypted folders
          </h2>
          <p className="text-[11px] text-slate-400">
            Stored encrypted in your Electron user data directory.
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-dashed border-teal-500/40 bg-teal-950/20 px-4 py-3 text-xs text-slate-200">
          <div>
            <p className="font-medium text-teal-100">
              No encrypted folders yet
            </p>
            <p className="text-[11px] text-slate-300">
              Use the configuration panel on the right to add your first
              protected folder.
            </p>
          </div>
          <button
            type="button"
            onClick={onConfigureNew}
            className="rounded-full bg-teal-500 px-3 py-1 text-[11px] font-semibold text-slate-950 shadow shadow-teal-900/60 hover:bg-teal-400"
          >
            Configure
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-700/60 bg-black/40 p-4 shadow-xl shadow-black/40">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-100">
          Encrypted folders
        </h2>
        <p className="text-[11px] text-slate-400">
          Stored encrypted in your Electron user data directory.
        </p>
      </div>

      <ul className="space-y-2">
        {folders.map((folder) => (
          <li
            key={folder.id}
            className="group flex items-center justify-between gap-3 rounded-xl border border-slate-700/60 bg-gradient-to-r from-slate-950/80 via-stone-950/80 to-slate-950/80 px-4 py-3 text-xs text-slate-100 shadow-sm shadow-black/40 transition hover:-translate-y-[1px] hover:border-teal-500/60 hover:shadow-teal-900/40"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-gradient-to-br from-teal-400 to-amber-400 shadow shadow-amber-500/70" />
                <p className="truncate text-sm font-medium">{folder.label}</p>
              </div>
              <p className="truncate text-[11px] text-slate-400">
                {folder.sourcePath}
              </p>
              <div className="flex flex-wrap gap-1 text-[10px] text-slate-300">
                <span className="rounded-full bg-teal-900/50 px-2 py-0.5">
                  {folder.conditions.minAge}+
                </span>
                <span className="rounded-full bg-stone-900/80 px-2 py-0.5">
                  {folder.conditions.gender
                    ? folder.conditions.gender
                    : "Any gender"}
                </span>
                <span className="rounded-full bg-stone-900/80 px-2 py-0.5">
                  {folder.conditions.requireOfacClear
                    ? "OFAC clear required"
                    : "OFAC ignored"}
                </span>
              </div>
            </div>
            <div className="flex flex-none items-center gap-2">
              <button
                type="button"
                onClick={() => onOpen(folder)}
                className="rounded-full bg-teal-500 px-3 py-1 text-[11px] font-semibold text-slate-950 shadow shadow-teal-900/70 transition hover:bg-teal-400"
              >
                Open
              </button>
              <button
                type="button"
                onClick={() => onEdit(folder)}
                className="rounded-full border border-slate-600/70 bg-black/40 px-3 py-1 text-[11px] text-slate-200 hover:border-teal-400 hover:text-teal-100"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => onDelete(folder)}
                className="rounded-full border border-red-500/50 bg-black/40 px-2 py-1 text-[11px] text-red-300 hover:border-red-400 hover:text-red-200"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
