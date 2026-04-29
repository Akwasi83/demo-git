const STORAGE_KEY = "keynest_dashboard_data";

const form = document.getElementById("dashboardForm");
const openaiKeyInput = document.getElementById("openaiKey");
const mapsKeyInput = document.getElementById("mapsKey");
const locationInput = document.getElementById("location");
const statusText = document.getElementById("status");
const resetBtn = document.getElementById("resetBtn");
const detectBtn = document.getElementById("detectBtn");

function setStatus(message, type = "") {
  statusText.textContent = message;
  statusText.className = "status";
  if (type) {
    statusText.classList.add(type);
  }
}

function saveData() {
  const payload = {
    openaiKey: openaiKeyInput.value.trim(),
    mapsKey: mapsKeyInput.value.trim(),
    location: locationInput.value.trim()
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  setStatus("Details saved locally in your browser.", "ok");
}

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return;
  }

  try {
    const data = JSON.parse(raw);
    openaiKeyInput.value = data.openaiKey || "";
    mapsKeyInput.value = data.mapsKey || "";
    locationInput.value = data.location || "";
    setStatus("Saved details restored.");
  } catch (error) {
    setStatus("Could not restore saved details.", "error");
  }
}

function resetData() {
  openaiKeyInput.value = "";
  mapsKeyInput.value = "";
  locationInput.value = "";
  localStorage.removeItem(STORAGE_KEY);
  setStatus("All fields cleared.");
}

function setupVisibilityToggles() {
  document.querySelectorAll(".toggle-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const targetId = button.dataset.target;
      const targetInput = document.getElementById(targetId);

      if (!targetInput) {
        return;
      }

      const reveal = targetInput.type === "password";
      targetInput.type = reveal ? "text" : "password";
      button.textContent = reveal ? "Hide" : "Show";
    });
  });
}

function detectLocation() {
  if (!("geolocation" in navigator)) {
    setStatus("Geolocation is not supported by this browser.", "error");
    return;
  }

  detectBtn.disabled = true;
  detectBtn.textContent = "Detecting...";
  setStatus("Checking your current location...");

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      locationInput.value = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
      setStatus("Location detected successfully.", "ok");
      detectBtn.disabled = false;
      detectBtn.textContent = "Use Current";
    },
    (error) => {
      const fallback = error.code === 1
        ? "Location permission was denied."
        : "Unable to detect your location.";
      setStatus(fallback, "error");
      detectBtn.disabled = false;
      detectBtn.textContent = "Use Current";
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!openaiKeyInput.value.trim() && !mapsKeyInput.value.trim()) {
    setStatus("Add at least one key before saving.", "error");
    return;
  }
  saveData();
});

resetBtn.addEventListener("click", resetData);
detectBtn.addEventListener("click", detectLocation);

setupVisibilityToggles();
loadData();