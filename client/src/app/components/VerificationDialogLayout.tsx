import { SelfQRcodeWrapper, type SelfApp } from "@selfxyz/qrcode";

import type { EncryptedFolder, VerificationResult } from "../types";

type LayoutProps = {
  folder: EncryptedFolder;
  status: string;
  verificationDetails: VerificationResult | null;
  isConfiguring: boolean;
  showQr: boolean;
  isDecrypting: boolean;
  universalLink: string;
  selfApp: SelfApp | null;
  onClose: () => void;
  onSuccess: () => void;
  onError: (data?: { error_code?: string; reason?: string }) => void;
};

export function VerificationDialogLayout({
  folder,
  status,
  verificationDetails,
  isConfiguring,
  showQr,
  isDecrypting,
  universalLink,
  selfApp,
  onClose,
  onSuccess,
  onError,
}: LayoutProps) {
  const cumulativeOfac =
    verificationDetails?.discloseOutput?.ofac &&
    verificationDetails.discloseOutput.ofac.length > 0
      ? verificationDetails.discloseOutput.ofac.some(Boolean)
      : false;

  const docTypeLabel =
    verificationDetails?.attestationId === 1
      ? "Electronic passport"
      : verificationDetails?.attestationId === 2
        ? "Biometric ID card"
        : verificationDetails?.attestationId === 3
          ? "Aadhaar"
          : "Unknown document";

  const disclose = verificationDetails?.discloseOutput;
  const userData = verificationDetails?.userData;

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-3xl scale-100 rounded-2xl border border-teal-500/20 bg-gradient-to-br from-stone-900 via-slate-950 to-slate-900 p-6 text-slate-50 shadow-2xl shadow-teal-900/40 transition-all duration-300 ease-out">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-300">
              Step 2 · Verify access
            </p>
            <h2 className="mt-1 text-lg font-semibold">
              Verify to open “{folder.label}”
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Scan the QR with the Self app to prove you meet this folder&apos;s
              requirements.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-600/60 bg-black/40 px-2 py-1 text-xs text-slate-300 transition hover:border-teal-400 hover:text-teal-200"
          >
            Close
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <section className="space-y-3 rounded-xl border border-teal-500/25 bg-black/30 p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="https://i.postimg.cc/mrmVf9hm/self.png"
                  alt="Self logo"
                  className="h-8 w-8 rounded-lg border border-teal-500/30 bg-black/60 p-1 shadow-md shadow-teal-900/60"
                />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-teal-300/80">
                    Self Protocol · Mock passports
                  </p>
                  <p className="text-xs text-slate-200">
                    Folder requirements verification
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                  Minimum age
                </p>
                <p className="text-sm font-medium text-teal-200">
                  {folder.conditions.minAge}+
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                  Gender
                </p>
                <p className="text-sm font-medium text-slate-100">
                  {folder.conditions.gender ? folder.conditions.gender : "Any"}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                  OFAC
                </p>
                <p className="text-sm font-medium text-slate-100">
                  {folder.conditions.requireOfacClear
                    ? "Must not be on OFAC lists"
                    : "Not enforced"}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                  Source
                </p>
                <p className="truncate text-[11px] text-slate-300">
                  {folder.sourcePath}
                </p>
              </div>
            </div>

            {verificationDetails && (
              <div className="mt-3 space-y-2 rounded-lg border border-teal-500/20 bg-teal-950/30 p-3 text-xs text-slate-50">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-teal-300">
                      Verified document
                    </p>
                    <p className="text-sm font-medium">{docTypeLabel}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-medium text-emerald-200 ring-1 ring-emerald-500/40">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Proof valid
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <dt className="text-slate-400">Nationality</dt>
                    <dd className="font-medium">
                      {disclose?.nationality || "Not disclosed"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Gender</dt>
                    <dd className="font-medium">
                      {disclose?.gender || "Not disclosed"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Minimum age satisfied</dt>
                    <dd className="font-medium">
                      {disclose?.minimumAge
                        ? `Older than ${disclose.minimumAge}`
                        : "Not requested"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">OFAC</dt>
                    <dd className="font-medium">
                      {cumulativeOfac
                        ? "Match found on OFAC lists"
                        : "No OFAC match"}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-400">User identifier</dt>
                    <dd className="font-mono text-[10px]">
                      {userData?.userIdentifier || "–"}
                    </dd>
                  </div>
                </dl>

                {status && (
                  <p className="mt-2 text-[11px] text-teal-100/90">{status}</p>
                )}
              </div>
            )}
          </section>

          <section className="flex flex-col items-center justify-center rounded-xl border border-teal-500/25 bg-slate-950/80 p-4 text-center">
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.25em] text-teal-300">
              Scan with Self
            </h3>
            <p className="mb-4 text-[11px] text-slate-300">
              Use the Self app on your phone. This flow is configured for
              staging mock passports.
            </p>

            {isConfiguring && (
              <p className="text-xs text-slate-300">
                Preparing verification session...
              </p>
            )}

            {!isConfiguring && selfApp && showQr && !isDecrypting && (
              <>
                <div className="flex justify-center rounded-xl bg-black/60 p-3 shadow-lg shadow-teal-900/50">
                  <SelfQRcodeWrapper
                    selfApp={selfApp}
                    onSuccess={onSuccess}
                    onError={onError}
                    type="websocket"
                    size={240}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (universalLink) {
                      window.open(universalLink, "_blank");
                    }
                  }}
                  disabled={!universalLink}
                  className="mt-4 inline-flex items-center justify-center rounded-full bg-teal-500 px-4 py-1.5 text-[11px] font-semibold text-slate-950 shadow-md shadow-teal-900/50 transition hover:bg-teal-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Open Self app
                </button>
              </>
            )}

            {!isConfiguring && !showQr && isDecrypting && (
              <div className="flex flex-col items-center gap-3">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-teal-400 border-t-transparent" />
                <p className="text-xs text-slate-300">
                  Decrypting this folder and opening it in your file
                  explorer&hellip;
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
