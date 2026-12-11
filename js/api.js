// Alle Zugriffe auf das Backend. Die Seiten-Skripte rufen nur diese Funktionen auf.

const API_BASE = "http://localhost:8080/api";

/** Fehler mit HTTP-Status, wenn das Backend nicht mit 2xx antwortet. */
export class ApiError extends Error {
  constructor(status, detail) {
    super(`HTTP ${status}`);
    this.status = status;
    this.detail = detail;
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options);
  if (!response.ok) {
    throw new ApiError(response.status, await response.text());
  }
  return response;
}

function sendJson(path, method, body) {
  return request(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

/**
 * Meldet eine Person an.
 * @returns {Promise<object>} Benutzer mit id, role und onboardingId
 */
export async function login(username, password) {
  const response = await sendJson("/auth/login", "POST", { username, password });
  return response.json();
}

/** Lädt die Übersicht (Fortschritt, Buddy, Status, nächster Inhalt) eines Falls. */
export async function getDashboard(onboardingId) {
  return (await request(`/onboarding/${onboardingId}/dashboard`)).json();
}

/** Lädt die für einen Fall relevanten Inhalte samt Erledigt-Stand. */
export async function getCaseContents(onboardingId) {
  return (await request(`/onboarding/${onboardingId}/content`)).json();
}

/** Markiert einen Inhalt in einem Fall als erledigt oder offen. */
export async function setCompletion(onboardingId, contentId, completed) {
  await sendJson(
    `/onboarding/${onboardingId}/content/${contentId}/complete`,
    "POST",
    { completed },
  );
}

/** Lädt alle Benutzer. */
export async function getUsers() {
  return (await request("/users")).json();
}

/** Erstellt einen Benutzer mit Onboarding-Fall. Wirft ApiError 409 bei doppeltem Benutzernamen. */
export async function createUser(user) {
  await sendJson("/users", "POST", user);
}

/** Lädt alle Inhalte, auch inaktive. */
export async function getContents() {
  return (await request("/content")).json();
}

/** Erstellt einen Inhalt (id leer) oder ändert einen bestehenden. */
export async function saveContent(id, content) {
  if (id) {
    await sendJson(`/content/${id}`, "PUT", content);
  } else {
    await sendJson("/content", "POST", content);
  }
}

/** Deaktiviert einen Inhalt. */
export async function deactivateContent(id) {
  await request(`/content/${id}`, { method: "DELETE" });
}

/**
 * Lädt ein PDF hoch.
 * @returns {Promise<string>} Dateiname, der als resource gespeichert wird
 */
export async function uploadPdf(file) {
  const data = new FormData();
  data.append("file", file);
  const response = await request("/content/upload-pdf", {
    method: "POST",
    body: data,
  });
  return (await response.json()).fileName;
}

/** Adresse, unter der ein Inhalt (PDF oder Link) geöffnet wird. */
export function resourceUrl(contentId) {
  return `${API_BASE}/content/${contentId}/resource`;
}
