import { getDashboard, resourceUrl } from "./api.js";
import {
  requireUser,
  bindLogout,
  escapeHtml,
  categoryLabel,
  setProgress,
} from "./common.js";
import { STATUS_LABELS, CONTENT_TYPES } from "./constants.js";
import { clampPercentage } from "./content-logic.js";

if (requireUser()) {
  bindLogout();
  loadDashboard();
}

async function loadDashboard() {
  const onboardingId = sessionStorage.getItem("onboardingId");

  if (!onboardingId) {
    document.getElementById("dashboard-content").innerHTML =
      "<p>Kein Onboarding gefunden.</p>";
    return;
  }

  try {
    const dashboard = await getDashboard(onboardingId);
    renderSummary(dashboard);
    renderNextContent(dashboard.nextContent);
  } catch (error) {
    document.getElementById("dashboard-error").textContent =
      "Übersicht konnte nicht geladen werden.";
  }
}

function renderSummary(dashboard) {
  const percentage = clampPercentage(dashboard.progressPercentage);

  document.getElementById("dashboard-title").textContent =
    `Willkommen, ${dashboard.firstName}`;
  document.getElementById("dashboard-function").textContent =
    dashboard["function"];
  document.getElementById("dashboard-completed").textContent =
    `${dashboard.completed} von ${dashboard.totalRelevant} erledigt`;
  document.getElementById("dashboard-progress-percentage").textContent =
    `${percentage} %`;
  setProgress(document.getElementById("dashboard-progress"), percentage);
  document.getElementById("dashboard-buddy").textContent =
    dashboard.buddy || "-";
  document.getElementById("dashboard-status").textContent =
    STATUS_LABELS[dashboard.status] || dashboard.status;
  document.getElementById("dashboard-role-tags").innerHTML = (
    dashboard.roleTags || []
  )
    .map((tag) => `<li class="tag-badge">${escapeHtml(tag)}</li>`)
    .join("");
}

function renderNextContent(nextContent) {
  const details = document.getElementById("next-content-details");

  if (!nextContent) {
    details.innerHTML = "<p>Alle Inhalte sind erledigt.</p>";
    return;
  }

  details.innerHTML = `
    <h4>${escapeHtml(nextContent.title)}</h4>
    <p>${escapeHtml(nextContent.description)}</p>
    <p class="content-category">${escapeHtml(categoryLabel(nextContent.category))}</p>
    <button id="next-content-button" class="content-action" type="button">${nextContent.type === CONTENT_TYPES.PDF ? "Ansehen" : "Öffnen"}</button>
  `;

  document
    .getElementById("next-content-button")
    .addEventListener("click", () => {
      window.open(resourceUrl(nextContent.id), "_blank");
    });
}
