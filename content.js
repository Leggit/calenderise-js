let spinnerEl = null;
let errorEl = null;
let timeoutId = null;

function createSpinner() {
  if (spinnerEl) return;
  spinnerEl = document.createElement("div");
  spinnerEl.style.position = "fixed";
  spinnerEl.style.bottom = "24px";
  spinnerEl.style.right = "24px";
  spinnerEl.style.zIndex = "999999";
  spinnerEl.style.background = "#111";
  spinnerEl.style.borderRadius = "10px";
  spinnerEl.style.padding = "22px 28px";
  spinnerEl.style.boxShadow = "0 2px 12px rgba(0,0,0,0.25)";
  spinnerEl.innerHTML = `
    <div style="display:flex;align-items:center;gap:16px;">
      <div style="width:38px;height:38px;border:5px solid #444;border-top:5px solid #fff;border-radius:50%;animation:spin 0.9s linear infinite;"></div>
      <span style="font-size:18px;color:#fff;">Adding to google calendar...</span>
    </div>
    <style>@keyframes spin{0%{transform:rotate(0deg);}100%{transform:rotate(360deg);}}</style>
  `;
  document.body.appendChild(spinnerEl);
}

function removeSpinner() {
  if (spinnerEl) {
    spinnerEl.remove();
    spinnerEl = null;
  }
}

function showError(message) {
  if (errorEl) errorEl.remove();
  errorEl = document.createElement("div");
  errorEl.style.position = "fixed";
  errorEl.style.bottom = "24px";
  errorEl.style.right = "24px";
  errorEl.style.zIndex = "1000000";
  errorEl.style.background = "#f44336";
  errorEl.style.color = "#fff";
  errorEl.style.borderRadius = "8px";
  errorEl.style.padding = "14px 20px";
  errorEl.style.fontSize = "15px";
  errorEl.style.boxShadow = "0 2px 8px rgba(0,0,0,0.18)";
  errorEl.textContent = message || "An error occurred.";
  document.body.appendChild(errorEl);
  if (timeoutId) clearTimeout(timeoutId);
  timeoutId = setTimeout(() => {
    if (errorEl) errorEl.remove();
    errorEl = null;
  }, 3500);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  console.log(msg);
  if (msg.action === "showSpinner") {
    createSpinner();
  } else if (msg.action === "hideSpinner") {
    removeSpinner();
  } else if (msg.action === "error") {
    removeSpinner();
    showError("Failed to add event. Please try again.");
  }
});

console.log("Calendarise Content script loaded");
