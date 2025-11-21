import express from "express";
import bodyParser from "body-parser";
import dotenv from "dotenv";

import {
  SelfBackendVerifier,
  AllIds,
  InMemoryConfigStore,
} from "@selfxyz/core";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
let lastVerificationResult = null;

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept",
  );
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, OPTIONS",
  );
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

app.use(bodyParser.json());

const scope = process.env.SELF_SCOPE;
const endpoint = process.env.SELF_ENDPOINT;

const configStore = new InMemoryConfigStore(async (_userIdentifier, data) => {
  return data;
});

const selfBackendVerifier = new SelfBackendVerifier(
  scope,
  endpoint,
  true,
  AllIds,
  configStore,
  "hex",
);

app.get("/", (_req, res) => {
  res.json({
    status: "ok",
    message: "Self Express Backend for Electron secure folders",
    verifyEndpoint: "/api/verify",
    scope,
    endpoint,
  });
});

app.post("/api/config", async (req, res) => {
  const { configId, minimumAge, excludedCountries, ofac } = req.body || {};

  if (!configId || typeof configId !== "string") {
    return res.status(400).json({
      status: "error",
      result: false,
      reason: "configId is required",
    });
  }

  const configKeyHex = Buffer.from(configId, "utf8").toString("hex");

  const config = {
    minimumAge:
      typeof minimumAge === "number" && minimumAge > 0 ? minimumAge : 18,
    excludedCountries: Array.isArray(excludedCountries)
      ? excludedCountries
      : [],
    ofac: Boolean(ofac),
  };

  try {
    await configStore.setConfig(configKeyHex, config);
    return res.status(200).json({
      status: "ok",
      result: true,
      configId,
      configKeyHex,
      config,
    });
  } catch (error) {
    console.error("Failed to set verification config:", error);
    return res.status(500).json({
      status: "error",
      result: false,
      reason: "Failed to persist verification config",
    });
  }
});

app.post("/api/verify", async (req, res) => {
  try {
    const { attestationId, proof, publicSignals, userContextData } = req.body;

    if (!proof || !publicSignals || !attestationId || !userContextData) {
      return res.status(200).json({
        status: "error",
        result: false,
        reason:
          "Proof, publicSignals, attestationId and userContextData are required",
      });
    }

    const result = await selfBackendVerifier.verify(
      attestationId,
      proof,
      publicSignals,
      userContextData,
    );

    const { isValid, isMinimumAgeValid, isOfacValid } = result.isValidDetails;

    // Store the last verification result for debugging / frontend display.
    lastVerificationResult = result;

    if (!isValid || !isMinimumAgeValid || isOfacValid) {
      let reason = "Verification failed";
      if (!isMinimumAgeValid) {
        reason = "Minimum age verification failed";
      } else if (isOfacValid) {
        reason = "User is in OFAC sanctions list";
      }

      return res.status(200).json({
        status: "error",
        result: false,
        reason,
        details: result.isValidDetails,
      });
    }

    return res.status(200).json({
      status: "success",
      result: true,
      credentialSubject: result.discloseOutput,
      userData: result.userData,
    });
  } catch (error) {
    console.error("Verification error:", error);

    return res.status(200).json({
      status: "error",
      result: false,
      reason:
        error instanceof Error ? error.message : "Unknown verification error",
    });
  }
});

// Debug endpoint to fetch the last verification result.
app.get("/debug/last-result", (_req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (!lastVerificationResult) {
    return res.status(200).json({ status: "empty" });
  }
  res.status(200).json({
    status: "ok",
    verificationResult: lastVerificationResult,
  });
});

app.listen(PORT, () => {
  console.log(`Self Express Backend listening on http://localhost:${PORT}`);
  console.log(`Expected verify endpoint (SELF_ENDPOINT): ${endpoint}`);
});
