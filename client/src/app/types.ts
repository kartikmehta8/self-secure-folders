export type GenderRequirement = "any" | "male" | "female" | "other";

export type FolderConditions = {
  minAge: number;
  gender: string | null;
  requireOfacClear: boolean;
};

export type EncryptedFolder = {
  id: string;
  label: string;
  sourcePath: string;
  encryptedPath: string;
  createdAt: string;
  updatedAt: string;
  conditions: FolderConditions;
};

export type VerificationResult = {
  attestationId: number;
  discloseOutput: {
    nationality?: string;
    gender?: string;
    minimumAge?: string;
    ofac?: boolean[];
    issuingState?: string;
    expiryDate?: string;
  };
  userData: {
    userIdentifier?: string;
    userDefinedData?: string;
  };
  isValidDetails: {
    isValid: boolean;
    isMinimumAgeValid: boolean;
    isOfacValid: boolean;
  };
};

export type ElectronAPI = {
  listFolders: () => Promise<EncryptedFolder[]>;
  selectSourceFolder: () => Promise<string | null>;
  createFolder: (input: {
    label: string;
    sourcePath: string;
    conditions: FolderConditions;
  }) => Promise<EncryptedFolder>;
  updateFolder: (
    id: string,
    updates: Partial<{ label: string; conditions: FolderConditions }>,
  ) => Promise<EncryptedFolder>;
  deleteFolder: (id: string) => Promise<void>;
  openFolder: (id: string) => Promise<{ path: string }>;
};

export const hasElectron = () =>
  typeof window !== "undefined" && typeof window.electronAPI !== "undefined";

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export type VerificationDialogProps = {
  folder: EncryptedFolder | null;
  onClose: () => void;
};
