import { useEffect, useState } from "react";
import { SelfAppBuilder, type SelfApp } from "@selfxyz/qrcode";
import { getUniversalLink } from "@selfxyz/core";
import { ethers } from "ethers";

import {
  hasElectron,
  type EncryptedFolder,
  type VerificationDialogProps,
  type VerificationResult,
} from "../types";
import { VerificationDialogLayout } from "./VerificationDialogLayout";

export function VerificationDialog({
  folder,
  onClose,
}: VerificationDialogProps) {
  const [selfApp, setSelfApp] = useState<SelfApp | null>(null);
  const [universalLink, setUniversalLink] = useState("");
  const [status, setStatus] = useState("");
  const [verificationDetails, setVerificationDetails] =
    useState<VerificationResult | null>(null);
  const [isConfiguring, setIsConfiguring] = useState(false);
  const [showQr, setShowQr] = useState(true);
  const [isDecrypting, setIsDecrypting] = useState(false);

  useEffect(() => {
    if (!folder) return;

    let cancelled = false;

    const setup = async () => {
      setStatus("");
      setVerificationDetails(null);
      setIsConfiguring(true);
      setShowQr(true);
      setIsDecrypting(false);

      try {
        const configId = folder.id;
        const configEndpoint =
          process.env.NEXT_PUBLIC_SELF_CONFIG_ENDPOINT ||
          "http://localhost:3001/api/config";

        const res = await fetch(configEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            configId,
            minimumAge: folder.conditions.minAge,
            excludedCountries: [],
            ofac: folder.conditions.requireOfacClear,
          }),
        });

        if (!res.ok) {
          throw new Error("Failed to configure verification rules.");
        }

        const userId = ethers.ZeroAddress;
        const app = new SelfAppBuilder({
          version: 2,
          appName:
            process.env.NEXT_PUBLIC_SELF_APP_NAME ||
            "Self Secure Folders (Electron)",
          scope: process.env.NEXT_PUBLIC_SELF_SCOPE || "demo-scope",
          endpoint:
            process.env.NEXT_PUBLIC_SELF_ENDPOINT ||
            "http://localhost:3001/api/verify",
          logoBase64: "https://i.postimg.cc/mrmVf9hm/self.png",
          userId,
          endpointType: "staging_https",
          userIdType: "hex",
          userDefinedData: configId,
          disclosures: {
            minimumAge: folder.conditions.minAge,
            excludedCountries: [],
            ofac: folder.conditions.requireOfacClear,
            nationality: true,
            gender: true,
          },
        }).build();

        if (cancelled) return;
        setSelfApp(app);
        setUniversalLink(getUniversalLink(app));
      } catch (error) {
        if (cancelled) return;
        console.error(error);
        setStatus(
          error instanceof Error
            ? error.message
            : "Failed to initialize verification session.",
        );
      } finally {
        if (!cancelled) {
          setIsConfiguring(false);
        }
      }
    };

    void setup();

    return () => {
      cancelled = true;
      setSelfApp(null);
      setUniversalLink("");
      setVerificationDetails(null);
      setStatus("");
      setShowQr(false);
      setIsDecrypting(false);
    };
  }, [folder]);

  const handleSuccessfulVerification = async () => {
    if (!folder) return;
    setShowQr(false);
    setStatus("Verification succeeded. Checking folder requirements...");

    try {
      const debugEndpoint =
        process.env.NEXT_PUBLIC_SELF_DEBUG_ENDPOINT ||
        "http://localhost:3001/debug/last-result";

      const res = await fetch(debugEndpoint);
      if (!res.ok) {
        setStatus("Verified, but failed to load details from backend.");
        return;
      }

      const data = await res.json();
      const result = data?.verificationResult as VerificationResult | undefined;
      if (!result) {
        setStatus("Verified, but no verification details are available.");
        return;
      }

      setVerificationDetails(result);

      const disclose = result.discloseOutput || {};
      const genderFromProof = (disclose.gender || "").toLowerCase();
      const cumulativeOfac =
        disclose.ofac && disclose.ofac.length > 0
          ? disclose.ofac.some(Boolean)
          : false;

      const { isValid, isMinimumAgeValid, isOfacValid } = result.isValidDetails;

      if (!isValid) {
        setStatus("Proof is not valid.");
        return;
      }

      if (folder.conditions.minAge && !isMinimumAgeValid) {
        setStatus("Minimum age requirement not satisfied for this folder.");
        return;
      }

      if (folder.conditions.gender) {
        const required = folder.conditions.gender.toLowerCase();
        const matchesGender =
          (required.startsWith("m") && genderFromProof.startsWith("m")) ||
          (required.startsWith("f") && genderFromProof.startsWith("f")) ||
          (required.startsWith("o") &&
            genderFromProof &&
            !["m", "f"].includes(genderFromProof[0] || ""));

        if (!matchesGender) {
          setStatus("Gender requirement not satisfied for this folder.");
          return;
        }
      }

      if (
        folder.conditions.requireOfacClear &&
        (isOfacValid || cumulativeOfac)
      ) {
        setStatus("OFAC check failed. Access denied.");
        return;
      }

      setStatus("All requirements satisfied. Decrypting folder...");
      setIsDecrypting(true);

      if (hasElectron()) {
        await window.electronAPI!.openFolder(folder.id);
        setStatus("Folder decrypted and opened on your system.");
      } else {
        setStatus(
          "Requirements satisfied. Run inside the Electron app to open the folder.",
        );
      }
    } catch (error) {
      console.error("Verification error:", error);
      setStatus("Verified, but failed to evaluate requirements.");
    } finally {
      setIsDecrypting(false);
    }
  };

  const handleError = (data?: { error_code?: string; reason?: string }) => {
    console.error("Verification failed:", data);
    setStatus(data?.reason || "Verification failed.");
  };

  if (!folder) return null;

  return (
    <VerificationDialogLayout
      folder={folder as EncryptedFolder}
      status={status}
      verificationDetails={verificationDetails}
      isConfiguring={isConfiguring}
      showQr={showQr}
      isDecrypting={isDecrypting}
      universalLink={universalLink}
      selfApp={selfApp}
      onClose={onClose}
      onSuccess={handleSuccessfulVerification}
      onError={handleError}
    />
  );
}
