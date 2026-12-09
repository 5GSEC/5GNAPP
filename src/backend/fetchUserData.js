/**
 * @deprecated Legacy fetch helpers. New code should use the typed client and
 * hooks in src/api (e.g. `useNetworkSnapshot`, `useXappAction`). Remaining
 * callers are moved over feature by feature, then this file is deleted.
 */
import { apiUrl } from "../config";

const JSON_HEADERS = { "Content-Type": "application/json" };

// Return a promise from deployXapp
export function deployXapp(xappName) {
  return fetch(apiUrl("/deployXapp"), {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({ xapp_name: xappName })
  })
    .then(response => {
      if (!response.ok) {
        // If not 2xx, read error JSON and throw
        return response.json().then(data => {
          throw new Error(`HTTP ${response.status} - ${data.error}\nLogs: ${JSON.stringify(data.logs)}`);
        });
      }
      // If 2xx, parse JSON
      return response.json();
    })
    .then(data => {
      // data might have { message, logs }
      console.log("Deploy success message:", data.message);
      console.log("Deploy logs:", data.logs);
      // Return data to the caller
      return data;
    })
    .catch(error => {
      console.error("Deploy error:", error);
      // Rethrow so the caller can catch in try/catch
      throw error;
    });
}

/* -------------------------------------------
   NEW: MobieXpert rules.pbest helpers
------------------------------------------- */
const RULES_API = apiUrl("/api/mobieexpert/rules");

export function fetchRulesText() {
  return fetch(RULES_API).then(res => {
    if (!res.ok) throw new Error("Failed to load rules.pbest");
    return res.text();
  });
}

export function saveRulesText(newText) {
  return fetch(RULES_API, {
    method: "PUT",
    headers: { "Content-Type": "text/plain" },
    body: newText,
  }).then(res => {
    if (!res.ok) throw new Error("Failed to save rules.pbest");
  });
}

export function getComplianceData() {
  return fetch(apiUrl("/getComplianceData"), {
    method: "GET",
    headers: JSON_HEADERS,
  })
    .then(response => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return response.json();
    });
}

/**
 * Sends a chat message to the MobiLLM agent.
 * @param {string} message
 */
export function sendChatMessage(message) {
  return fetch(apiUrl("/mobillm/chat"), {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({ message }),
  }).then(async (res) => {
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Chat error");
    return data;
  });
}

/** Fetches the current MobiLLM/LLM configuration. */
export function getLLMConfig() {
  return fetch(apiUrl("/llm/config")).then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  });
}

/** Saves the MobiLLM/LLM configuration. */
export function saveLLMConfig(payload) {
  return fetch(apiUrl("/llm/config"), {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  }).then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json().catch(() => ({}));
  });
}

/** Fetches the list of available LLM models. */
export function getLLMModels() {
  return fetch(apiUrl("/llm/models")).then((res) => res.json());
}
