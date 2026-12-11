// Gemeinsame Teile aller Seiten: Rollenprüfung, Abmelden, sichere Ausgabe, Fortschrittsbalken.

import { ROLES, CATEGORY_LABELS } from "./constants.js";

function requireRole(role) {
  if (sessionStorage.getItem("role") !== role) {
    window.location.href = "index.html";
    return false;
  }
  return true;
}

/** Leitet zum Login, wenn nicht eine neue Person angemeldet ist. */
export function requireUser() {
  return requireRole(ROLES.USER);
}

/** Leitet zum Login, wenn kein Admin angemeldet ist. */
export function requireAdmin() {
  return requireRole(ROLES.ADMIN);
}

/** Meldet ab und kehrt zum Login zurück. */
export function logout() {
  sessionStorage.clear();
  window.location.href = "index.html";
}

/** Bindet den Abmelden-Button der Seitenleiste. */
export function bindLogout() {
  document.getElementById("logout-button").addEventListener("click", logout);
}

/** Maskiert HTML-Sonderzeichen, bevor Text in innerHTML eingesetzt wird. */
export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/** Anzeigetext einer Kategorie, z. B. WORKPLACE → Workplace. */
export function categoryLabel(category) {
  return CATEGORY_LABELS[category] || category || "";
}

/**
 * Setzt Breite und ARIA-Wert eines Fortschrittsbalkens.
 * @param {HTMLElement} track Element mit role="progressbar"
 * @param {number} percentage 0 bis 100
 */
export function setProgress(track, percentage) {
  track.setAttribute("aria-valuenow", String(percentage));
  track.querySelector(".progress-bar").style.width = `${percentage}%`;
}
