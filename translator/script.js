const STORAGE_KEY = "azure_doc_intel_settings_v1";

const configForm = document.getElementById("configForm");
const analyzeForm = document.getElementById("analyzeForm");
const endpointInput = document.getElementById("endpoint");
const apiKeyInput = document.getElementById("apiKey");
const apiVersionInput = document.getElementById("apiVersion");
const modelIdInput = document.getElementById("modelId");
const configMessage = document.getElementById("configMessage");
const analyzeMessage = document.getElementById("analyzeMessage");
const resultSummary = document.getElementById("resultSummary");
const resultJson = document.getElementById("resultJson");
const toggleKey = document.getElementById("toggleKey");
const clearSettingsBtn = document.getElementById("clearSettings");
const analyzeBtn = document.getElementById("analyzeBtn");

function normalizeEndpoint(endpoint) {
  return endpoint.replace(/\/+$/, "");
}

function maskKey(key) {
  if (!key || key.length < 8) return "Saved";
  return `${key.slice(0, 4)}...${key.slice(-4)}`;
}

function setMessage(el, message, type = "") {
  el.textContent = message;
  el.classList.remove("ok", "error");
  if (type) el.classList.add(type);
}

function getSettings() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function updateStatusCards(settings) {
  document.getElementById("savedEndpoint").textContent = settings?.endpoint || "Not set";
  document.getElementById("savedKey").textContent = settings?.apiKey ? maskKey(settings.apiKey) : "Not set";
  document.getElementById("savedModel").textContent = settings?.modelId || "Not set";
  document.getElementById("savedVersion").textContent = settings?.apiVersion || "Not set";
}

function fillForm(settings) {
  if (!settings) return;
  endpointInput.value = settings.endpoint || "";
  apiKeyInput.value = settings.apiKey || "";
  apiVersionInput.value = settings.apiVersion || "2024-11-30";
  modelIdInput.value = settings.modelId || "prebuilt-layout";
}

function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  updateStatusCards(settings);
}

async function pollOperation(operationLocation, apiKey) {
  const maxTries = 60;

  for (let i = 0; i < maxTries; i++) {
    const response = await fetch(operationLocation, {
      method: "GET",
      headers: {
        "Ocp-Apim-Subscription-Key": apiKey
      }
    });

    if (!response.ok) {
      throw new Error(`Polling failed: ${response.status} ${response.statusText}`);
    }

    const payload = await response.json();
    const status = payload.status?.toLowerCase();

    if (status === "succeeded") return payload;
    if (status === "failed") {
      const err = payload.error?.message || "Analysis failed.";
      throw new Error(err);
    }

    setMessage(analyzeMessage, `Processing... (${i + 1}/${maxTries})`);
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }

  throw new Error("Timed out waiting for analysis result.");
}

function renderSummary(result) {
  const analyzeResult = result?.analyzeResult || {};
  const pages = Array.isArray(analyzeResult.pages) ? analyzeResult.pages.length : 0;
  const documents = Array.isArray(analyzeResult.documents) ? analyzeResult.documents.length : 0;
  const tables = Array.isArray(analyzeResult.tables) ? analyzeResult.tables.length : 0;
  const words = Array.isArray(analyzeResult.pages)
    ? analyzeResult.pages.reduce((sum, page) => sum + (Array.isArray(page.words) ? page.words.length : 0), 0)
    : 0;

  resultSummary.textContent = `Completed. Pages: ${pages} | Documents: ${documents} | Tables: ${tables} | Words: ${words}`;
  resultJson.textContent = JSON.stringify(result, null, 2);
}

configForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const endpoint = normalizeEndpoint(endpointInput.value.trim());
  const apiKey = apiKeyInput.value.trim();
  const apiVersion = apiVersionInput.value.trim();
  const modelId = modelIdInput.value.trim();

  if (!endpoint || !apiKey || !apiVersion || !modelId) {
    setMessage(configMessage, "Please complete all fields.", "error");
    return;
  }

  try {
    new URL(endpoint);
  } catch {
    setMessage(configMessage, "Endpoint URL is not valid.", "error");
    return;
  }

  saveSettings({ endpoint, apiKey, apiVersion, modelId });
  setMessage(configMessage, "Settings saved locally in this browser.", "ok");
});

clearSettingsBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  configForm.reset();
  apiVersionInput.value = "2024-11-30";
  modelIdInput.value = "prebuilt-layout";
  updateStatusCards(null);
  setMessage(configMessage, "Settings cleared.", "ok");
});

toggleKey.addEventListener("click", () => {
  const isPassword = apiKeyInput.type === "password";
  apiKeyInput.type = isPassword ? "text" : "password";
  toggleKey.textContent = isPassword ? "Hide" : "Show";
});

analyzeForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const settings = getSettings();
  const file = document.getElementById("documentFile").files[0];

  if (!settings) {
    setMessage(analyzeMessage, "Save endpoint/key settings first.", "error");
    return;
  }

  if (!file) {
    setMessage(analyzeMessage, "Please choose a file to analyze.", "error");
    return;
  }

  analyzeBtn.disabled = true;
  setMessage(analyzeMessage, "Uploading document...");

  try {
    const analyzeUrl = `${settings.endpoint}/documentintelligence/documentModels/${encodeURIComponent(settings.modelId)}:analyze?api-version=${encodeURIComponent(settings.apiVersion)}`;

    const startResponse = await fetch(analyzeUrl, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": settings.apiKey,
        "Content-Type": file.type || "application/octet-stream"
      },
      body: file
    });

    if (!startResponse.ok) {
      let details = `${startResponse.status} ${startResponse.statusText}`;
      try {
        const errorJson = await startResponse.json();
        if (errorJson?.error?.message) details = errorJson.error.message;
      } catch {
        // Ignore parse errors and keep default status text.
      }
      throw new Error(`Start analysis failed: ${details}`);
    }

    const operationLocation = startResponse.headers.get("operation-location");
    if (!operationLocation) {
      throw new Error("No operation-location header found in response.");
    }

    setMessage(analyzeMessage, "Analysis started. Waiting for completion...");
    const result = await pollOperation(operationLocation, settings.apiKey);
    renderSummary(result);
    setMessage(analyzeMessage, "Analysis completed successfully.", "ok");
  } catch (error) {
    setMessage(analyzeMessage, error.message, "error");
  } finally {
    analyzeBtn.disabled = false;
  }
});

(function init() {
  const settings = getSettings();
  fillForm(settings);
  updateStatusCards(settings);
})();