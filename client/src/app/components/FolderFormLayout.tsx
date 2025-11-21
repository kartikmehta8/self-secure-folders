import type { EncryptedFolder, GenderRequirement } from "../types";

type LayoutProps = {
  editingFolder: EncryptedFolder | null;
  formLabel: string;
  formSourcePath: string;
  formMinAge: number;
  formGender: GenderRequirement;
  formRequireOfac: boolean;
  formError: string | null;
  isSaving: boolean;
  onLabelChange: (value: string) => void;
  onSourceChange: (value: string) => void;
  onBrowse: () => void;
  onMinAgeChange: (value: number) => void;
  onGenderChange: (value: GenderRequirement) => void;
  onRequireOfacChange: (checked: boolean) => void;
  onReset: () => void;
  onSubmit: () => void;
};

export function FolderFormLayout({
  editingFolder,
  formLabel,
  formSourcePath,
  formMinAge,
  formGender,
  formRequireOfac,
  formError,
  isSaving,
  onLabelChange,
  onSourceChange,
  onBrowse,
  onMinAgeChange,
  onGenderChange,
  onRequireOfacChange,
  onReset,
  onSubmit,
}: LayoutProps) {
  return (
    <div className="rounded-2xl border border-slate-700/60 bg-black/40 p-4 shadow-xl shadow-black/40">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            {editingFolder ? "Edit encrypted folder" : "Configure folder"}
          </h2>
          <p className="text-[11px] text-slate-400">
            Choose a folder and define the Self conditions required to open it.
          </p>
        </div>
        {editingFolder && (
          <button
            type="button"
            onClick={onReset}
            className="text-[11px] text-teal-200 hover:text-teal-100"
          >
            New configuration
          </button>
        )}
      </div>

      <div className="space-y-3 text-xs">
        <div className="space-y-1">
          <label className="block text-[11px] font-medium text-slate-300">
            Folder label
          </label>
          <input
            value={formLabel}
            onChange={(e) => onLabelChange(e.target.value)}
            placeholder="My secure folder"
            className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs text-slate-50 outline-none ring-0 transition focus:border-teal-400 focus:ring-1 focus:ring-teal-500/60"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-medium text-slate-300">
            Source folder on disk
          </label>
          <div className="flex gap-2">
            <input
              value={formSourcePath}
              onChange={(e) => onSourceChange(e.target.value)}
              placeholder="Choose a folder..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs text-slate-50 outline-none ring-0 transition focus:border-teal-400 focus:ring-1 focus:ring-teal-500/60"
            />
            <button
              type="button"
              onClick={onBrowse}
              className="flex-none rounded-lg border border-teal-500/60 bg-teal-500 px-3 py-2 text-[11px] font-semibold text-slate-950 shadow shadow-teal-900/60 hover:bg-teal-400"
            >
              Browse
            </button>
          </div>
          <p className="text-[10px] text-slate-400">
            Contents are copied and encrypted into the Electron app&apos;s data
            directory. On macOS/Linux the original folder is then hidden
            (dot-prefixed) so it&apos;s primarily accessible via this app.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-slate-300">
              Minimum age
            </label>
            <input
              type="number"
              min={0}
              value={formMinAge}
              onChange={(e) =>
                onMinAgeChange(Number.parseInt(e.target.value, 10) || 0)
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs text-slate-50 outline-none ring-0 transition focus:border-teal-400 focus:ring-1 focus:ring-teal-500/60"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-slate-300">
              Gender requirement
            </label>
            <select
              value={formGender}
              onChange={(e) =>
                onGenderChange(e.target.value as GenderRequirement)
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs text-slate-50 outline-none ring-0 transition focus:border-teal-400 focus:ring-1 focus:ring-teal-500/60"
            >
              <option value="any">Any</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other / non-binary</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-[11px] text-slate-300">
            <input
              type="checkbox"
              checked={formRequireOfac}
              onChange={(e) => onRequireOfacChange(e.target.checked)}
              className="h-3 w-3 rounded border border-slate-500 bg-slate-950 text-teal-500"
            />
            Require user to be{" "}
            <span className="font-semibold text-teal-100">
              clear of OFAC lists
            </span>
          </label>
        </div>

        {formError && <p className="text-[11px] text-amber-300">{formError}</p>}

        <div className="mt-3 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onReset}
            className="rounded-full border border-slate-600/70 bg-black/40 px-3 py-1.5 text-[11px] text-slate-200 hover:border-slate-400"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={isSaving}
            className="rounded-full bg-gradient-to-r from-teal-500 to-amber-400 px-4 py-1.5 text-[11px] font-semibold text-slate-950 shadow shadow-amber-700/70 transition hover:from-teal-400 hover:to-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving
              ? editingFolder
                ? "Saving..."
                : "Encrypting..."
              : editingFolder
                ? "Save changes"
                : "Encrypt folder"}
          </button>
        </div>
      </div>
    </div>
  );
}
