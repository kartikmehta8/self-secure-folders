import { useEffect, useState } from "react";

import {
  hasElectron,
  type EncryptedFolder,
  type FolderConditions,
  type GenderRequirement,
} from "../types";
import { FolderFormLayout } from "./FolderFormLayout";

type Props = {
  editingFolder: EncryptedFolder | null;
  onFoldersChange: (
    updater: (folders: EncryptedFolder[]) => EncryptedFolder[],
  ) => void;
  setEditingFolder: (folder: EncryptedFolder | null) => void;
};

export function FolderForm({
  editingFolder,
  onFoldersChange,
  setEditingFolder,
}: Props) {
  const [formLabel, setFormLabel] = useState("");
  const [formSourcePath, setFormSourcePath] = useState("");
  const [formMinAge, setFormMinAge] = useState(18);
  const [formGender, setFormGender] = useState<GenderRequirement>("any");
  const [formRequireOfac, setFormRequireOfac] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (editingFolder) {
      setFormLabel(editingFolder.label);
      setFormSourcePath(editingFolder.sourcePath);
      setFormMinAge(editingFolder.conditions.minAge);
      setFormGender(
        (editingFolder.conditions.gender?.toLowerCase() as GenderRequirement) ||
          "any",
      );
      setFormRequireOfac(editingFolder.conditions.requireOfacClear);
    } else {
      setFormLabel("");
      setFormSourcePath("");
      setFormMinAge(18);
      setFormGender("any");
      setFormRequireOfac(true);
    }
    setFormError(null);
  }, [editingFolder]);

  const handleBrowseFolder = async () => {
    if (!hasElectron()) {
      setFormError("Folder selection is only available in the Electron app.");
      return;
    }
    const path = await window.electronAPI!.selectSourceFolder();
    if (path) {
      setFormSourcePath(path);
      if (!formLabel) {
        const segments = path.split(/[\\/]/);
        setFormLabel(segments[segments.length - 1] || "Encrypted folder");
      }
    }
  };

  const handleSaveFolder = async () => {
    if (!hasElectron()) {
      setFormError("Folder management is only available in the Electron app.");
      return;
    }

    if (!formSourcePath) {
      setFormError("Please choose a source folder to encrypt.");
      return;
    }

    const minAge =
      Number.isFinite(formMinAge) && formMinAge > 0 ? formMinAge : 18;

    const conditions: FolderConditions = {
      minAge,
      gender:
        formGender === "any"
          ? null
          : formGender === "male"
            ? "male"
            : formGender === "female"
              ? "female"
              : "other",
      requireOfacClear: formRequireOfac,
    };

    setIsSaving(true);
    setFormError(null);

    try {
      if (editingFolder) {
        const updated = await window.electronAPI!.updateFolder(
          editingFolder.id,
          {
            label: formLabel || editingFolder.label,
            conditions,
          },
        );
        onFoldersChange((prev) =>
          prev.map((f) => (f.id === updated.id ? updated : f)),
        );
        setEditingFolder(updated);
      } else {
        const created = await window.electronAPI!.createFolder({
          label: formLabel || "Encrypted folder",
          sourcePath: formSourcePath,
          conditions,
        });
        onFoldersChange((prev) => [...prev, created]);
        setEditingFolder(created);
      }
    } catch (error) {
      console.error(error);
      setFormError(
        error instanceof Error
          ? error.message
          : "Failed to save encrypted folder.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <FolderFormLayout
      editingFolder={editingFolder}
      formLabel={formLabel}
      formSourcePath={formSourcePath}
      formMinAge={formMinAge}
      formGender={formGender}
      formRequireOfac={formRequireOfac}
      formError={formError}
      isSaving={isSaving}
      onLabelChange={setFormLabel}
      onSourceChange={setFormSourcePath}
      onBrowse={handleBrowseFolder}
      onMinAgeChange={setFormMinAge}
      onGenderChange={setFormGender}
      onRequireOfacChange={setFormRequireOfac}
      onReset={() => setEditingFolder(null)}
      onSubmit={handleSaveFolder}
    />
  );
}
