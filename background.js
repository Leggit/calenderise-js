async function getEventInfo(prompt, apiKey, model = "gpt-5-mini") {
  const url = "https://api.openai.com/v1/chat/completions";
  const body = {
    model,
    messages: [{ role: "user", content: prompt }],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "calendar_event",
        strict: true,
        schema: {
          type: "object",
          properties: {
            title: {
              type: "string",
              description:
                "Brief description of the event (e.g. 'Dentist appointment')",
            },
            details: {
              type: "string",
              description: "Additional details about the event",
            },
            start: {
              type: "string",
              pattern: "^\\d{4}-\\d{2}-\\d{2}(T\\d{2}:\\d{2}:\\d{2})?$",
              description:
                "Start date/time in YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss format",
            },
            end: {
              type: ["string", "null"],
              pattern: "^\\d{4}-\\d{2}-\\d{2}(T\\d{2}:\\d{2}:\\d{2})?$",
              description:
                "End date/time in YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss format (optional)",
            },
          },
          required: ["title", "details", "start", "end"],
          additionalProperties: false,
        },
      },
    },
  };
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      return { error: Error(`OpenAI API error: ${response.status}`) };
    }
    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim();
    return { data: content ? JSON.parse(content) : null };
  } catch (error) {
    return { error: `Request failed: ${error}` };
  }
}

function createPrompt(selectedText) {
  return `
Return ONLY valid JSON conforming to the following TypeScript interface:
{
  title: string;
  details: string;
  start: string;
  end?: string;
}
Rules:
- "title" should breifly describe the event e.g. "Dentist appointment" or "Flight to Singapore".
- "details" should include the remaining descriptive text.
- "start" and "end" MUST be the in the format YYYY-MM-DDTHH:mm:ss or YYYY-MM-DD if no time is provided.
- "end" is optional. If not provided, set it to null
- If the year is not given, assume it is ${new Date().getFullYear()}, but make sure that you extract the rest of the date details from the provided text!.
- Do not include extra commentary.
Based on the following text:
${selectedText}`;
}

function createGoogleCalendarUrl({ title, details, start, end }) {
  const baseUrl = "https://calendar.google.com/calendar/render?action=TEMPLATE";
  const params = new URLSearchParams({
    text: title,
    details: details || "",
    dates: `${formatDate(start)}/${end ? formatDate(end) : formatDate(start)}`,
  });
  return `${baseUrl}&${params.toString()}`;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z")
    .replace("Z", "");
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "addToCalendar",
    title: "Add to Google Calendar",
    contexts: ["selection"],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "addToCalendar" && info.selectionText && tab?.id) {
    const prompt = createPrompt(info.selectionText);

    // Get OpenAI API key from storage, or request from popup if missing
    let apiKey = await new Promise((resolve) => {
      chrome.storage.local.get(["openaiApiKey"], (result) => {
        if (result.openaiApiKey) {
          resolve(result.openaiApiKey);
        } else {
          // Open the popup and request the key
          chrome.action.openPopup();
          // Give the popup a moment to load
          setTimeout(() => {
            chrome.runtime.sendMessage(
              { action: "requestApiKey" },
              (response) => {
                resolve(response?.apiKey);
              }
            );
          }, 300);
        }
      });
    });

    await chrome.tabs.sendMessage(tab.id, { action: "showSpinner" });

    const { data: eventData, error } = await getEventInfo(prompt, apiKey);

    if (error || !eventData) {
      console.error(error);
      return chrome.tabs.sendMessage(tab.id, {
        action: "error",
        tabId: tab.id,
      });
    }

    const url = createGoogleCalendarUrl(eventData);
    chrome.tabs.create({ url });
    await chrome.tabs.sendMessage(tab.id, {
      action: "hideSpinner",
      tabId: tab.id,
    });
  }
});

console.log("Background script loaded");
