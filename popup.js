document.addEventListener("DOMContentLoaded", function () {
  chrome.storage.local.get(["openaiApiKey"], function (result) {
    const apiKeyInput = document.getElementById("apiKey");
    const promptMsg = document.getElementById("prompt");
    if (result.openaiApiKey) {
      apiKeyInput.value = result.openaiApiKey;
      promptMsg.style.display = "none";
    } else {
      promptMsg.style.display = "block";
      apiKeyInput.focus();
    }
  });
});
document.getElementById("apiKeyForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const key = document.getElementById("apiKey").value.trim();
  chrome.storage.local.set({ openaiApiKey: key }, function () {
    document.getElementById("status").textContent = "API key saved!";
    document.getElementById("prompt").style.display = key ? "none" : "block";
    setTimeout(() => {
      document.getElementById("status").textContent = "";
    }, 2000);
  });
});

// Listen for messages from background.js requesting the API key
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "requestApiKey") {
    // Try to get the key from storage
    chrome.storage.local.get(["openaiApiKey"], function (result) {
      if (result.openaiApiKey) {
        sendResponse({ apiKey: result.openaiApiKey });
      } else {
        // Wait for user to submit the form, then respond
        const handler = function (e) {
          e.preventDefault();
          const key = document.getElementById("apiKey").value.trim();
          chrome.storage.local.set({ openaiApiKey: key }, function () {
            document.getElementById("status").textContent = "API key saved!";
            document.getElementById("prompt").style.display = key
              ? "none"
              : "block";
            setTimeout(() => {
              document.getElementById("status").textContent = "";
            }, 2000);
            sendResponse({ apiKey: key });
          });
          document
            .getElementById("apiKeyForm")
            .removeEventListener("submit", handler);
        };
        document
          .getElementById("apiKeyForm")
          .addEventListener("submit", handler);
      }
    });
    // Indicate we will respond asynchronously
    return true;
  }
});
