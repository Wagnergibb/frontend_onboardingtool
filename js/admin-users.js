import { getUsers, createUser, ApiError } from "./api.js";
import { requireAdmin, bindLogout, escapeHtml } from "./common.js";
import { parseRoleTags } from "./content-logic.js";

const form = document.getElementById("create-user-form");

if (requireAdmin()) {
  bindLogout();
  document
    .getElementById("create-user-button")
    .addEventListener("click", toggleCreateForm);
  document
    .getElementById("cancel-create-user")
    .addEventListener("click", resetCreateForm);
  form.addEventListener("submit", submitUser);
  loadUsers();
}

async function loadUsers(successMessage = "") {
  const list = document.getElementById("admin-user-list");

  list.textContent = "Benutzer werden geladen...";
  document.getElementById("admin-message").textContent = successMessage;

  try {
    renderUsers(await getUsers());
  } catch (error) {
    list.textContent = "Benutzer konnten nicht geladen werden.";
  }
}

function renderUsers(users) {
  const list = document.getElementById("admin-user-list");

  if (users.length === 0) {
    list.textContent = "Noch keine Benutzer erfasst. Mit «+ Benutzer erstellen» anlegen.";
    return;
  }

  list.innerHTML = `
    <div class="user-table" role="table" aria-label="Benutzerliste">
      <div class="user-table-row user-table-header" role="row">
        <span role="columnheader">Name</span>
        <span role="columnheader">Benutzername</span>
        <span role="columnheader">Rolle</span>
        <span role="columnheader">Status</span>
      </div>
      ${users.map(userRowHtml).join("")}
    </div>
  `;
}

function userRowHtml(user) {
  const name = `${user.firstName || ""} ${user.lastName || ""}`.trim();
  return `<div class="user-table-row" role="row">
    <span role="cell">${escapeHtml(name)}</span>
    <span role="cell">${escapeHtml(user.username)}</span>
    <span role="cell">${escapeHtml(user.role)}</span>
    <span role="cell">${user.active ? "Aktiv" : "Inaktiv"}</span>
  </div>`;
}

function toggleCreateForm() {
  form.hidden = !form.hidden;
  if (!form.hidden) {
    document.getElementById("new-username").focus();
  }
}

function resetCreateForm() {
  form.reset();
  form.hidden = true;
  document.getElementById("create-user-error").textContent = "";
}

function readUserForm() {
  const formData = new FormData(form);
  return {
    username: String(formData.get("username")).trim(),
    password: String(formData.get("password")),
    firstName: String(formData.get("firstName")).trim(),
    lastName: String(formData.get("lastName")).trim(),
    functionName: String(formData.get("functionName")).trim(),
    roleTags: parseRoleTags(formData.get("roleTags")),
    buddyName: String(formData.get("buddyName") || "").trim(),
  };
}

async function submitUser(event) {
  event.preventDefault();
  const errorMessage = document.getElementById("create-user-error");
  const submitButton = document.getElementById("submit-create-user");

  errorMessage.textContent = "";
  submitButton.disabled = true;
  submitButton.textContent = "Wird gespeichert...";

  try {
    await createUser(readUserForm());
    resetCreateForm();
    await loadUsers("Benutzer wurde erstellt.");
  } catch (error) {
    errorMessage.textContent =
      error instanceof ApiError && error.status === 409
        ? "Dieser Benutzername existiert bereits."
        : "Benutzer konnte nicht erstellt werden.";
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Speichern";
  }
}
