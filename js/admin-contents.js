import {
  getContents,
  saveContent,
  deactivateContent,
  uploadPdf,
} from "./api.js";
import { requireAdmin, bindLogout, escapeHtml, categoryLabel } from "./common.js";
import { CONTENT_TYPES } from "./constants.js";
import { parseRoleTags } from "./content-logic.js";

const form = document.getElementById("create-content-form");
let contents = [];
let editingContent = null;

if (requireAdmin()) {
  bindLogout();
  document
    .getElementById("create-content-button")
    .addEventListener("click", toggleCreateForm);
  document
    .getElementById("cancel-create-content")
    .addEventListener("click", resetCreateForm);
  document
    .getElementById("content-type")
    .addEventListener("change", updateResourceFields);
  document
    .getElementById("content-file")
    .addEventListener("change", validatePdfFile);
  form.addEventListener("submit", submitContent);
  loadContentList();
}

async function loadContentList(successMessage = "") {
  const list = document.getElementById("admin-content-list");

  list.textContent = "Inhalte werden geladen...";
  document.getElementById("content-message").textContent = successMessage;

  try {
    contents = await getContents();
    renderContentList();
  } catch (error) {
    list.textContent = "Inhalte konnten nicht geladen werden.";
  }
}

function renderContentList() {
  const list = document.getElementById("admin-content-list");

  if (contents.length === 0) {
    list.textContent = "Noch keine Inhalte erfasst. Mit «+ Inhalt erstellen» anlegen.";
    return;
  }

  list.innerHTML = `
    <div class="user-table" role="table" aria-label="Inhaltsliste">
      <div class="user-table-row content-table-row user-table-header" role="row">
        <span role="columnheader">Titel</span>
        <span role="columnheader">Typ</span>
        <span role="columnheader">Kategorie</span>
        <span role="columnheader">Rollen</span>
        <span role="columnheader">Status</span>
        <span role="columnheader">Aktionen</span>
      </div>
      ${contents.map(contentRowHtml).join("")}
    </div>
  `;

  list.querySelectorAll(".edit-content").forEach((button) => {
    button.addEventListener("click", () => startEdit(button.dataset.contentId));
  });
  list.querySelectorAll(".deactivate-content").forEach((button) => {
    button.addEventListener("click", () => deactivate(button.dataset.contentId));
  });
}

function contentRowHtml(content) {
  const title = escapeHtml(content.title);
  const roles = (content.roleTags || []).join(", ") || "Alle";
  return `<div class="user-table-row content-table-row" role="row">
    <span role="cell">${title}</span>
    <span role="cell">${escapeHtml(content.type)}</span>
    <span role="cell">${escapeHtml(categoryLabel(content.category))}</span>
    <span role="cell">${escapeHtml(roles)}</span>
    <span role="cell">${content.active ? "Aktiv" : "Inaktiv"}</span>
    <span role="cell" class="row-actions">
      <button class="secondary-button edit-content" data-content-id="${content.id}" type="button" aria-label="${title} bearbeiten">Bearbeiten</button>
      ${content.active ? `<button class="secondary-button deactivate-content" data-content-id="${content.id}" type="button" aria-label="${title} deaktivieren">Deaktivieren</button>` : ""}
    </span>
  </div>`;
}

function toggleCreateForm() {
  if (editingContent) {
    resetCreateForm();
  }
  form.hidden = !form.hidden;
  if (!form.hidden) {
    document.getElementById("content-title").focus();
  }
}

function resetCreateForm() {
  form.reset();
  form.hidden = true;
  editingContent = null;
  document.getElementById("content-file").setCustomValidity("");
  document.getElementById("content-form-title").textContent = "Inhalt erstellen";
  document.getElementById("create-content-error").textContent = "";
  updateResourceFields();
}

function startEdit(contentId) {
  const content = contents.find((item) => String(item.id) === contentId);

  form.reset();
  editingContent = content;
  document.getElementById("content-form-title").textContent = "Inhalt bearbeiten";
  document.getElementById("create-content-error").textContent = "";
  form.elements.title.value = content.title || "";
  form.elements.category.value = content.category || "";
  form.elements.description.value = content.description || "";
  form.elements.contentType.value = content.type || "";
  form.elements.targetRoleTags.value = (content.roleTags || []).join(", ");
  form.elements.resource.value =
    content.type === CONTENT_TYPES.LINK ? content.resource : "";
  form.elements.sortOrder.value = content.sortOrder ?? 0;
  updateResourceFields();
  form.hidden = false;
  document.getElementById("content-title").focus();
}

function updateResourceFields() {
  const type = document.getElementById("content-type").value;
  const url = document.getElementById("content-url");
  const file = document.getElementById("content-file");
  // Beim Bearbeiten eines PDF-Inhalts darf die Datei leer bleiben
  const keepPdf =
    editingContent?.type === CONTENT_TYPES.PDF && type === CONTENT_TYPES.PDF;

  document.getElementById("link-field").hidden = type !== CONTENT_TYPES.LINK;
  document.getElementById("pdf-field").hidden = type !== CONTENT_TYPES.PDF;
  url.required = type === CONTENT_TYPES.LINK;
  file.required = type === CONTENT_TYPES.PDF && !keepPdf;
  document.getElementById("pdf-keep-hint").hidden = !keepPdf;
}

async function resolveResource(formData) {
  const type = formData.get("contentType");
  const file = formData.get("file");

  if (type !== CONTENT_TYPES.PDF) {
    return String(formData.get("resource")).trim();
  }
  if (!file?.size && editingContent?.type === CONTENT_TYPES.PDF) {
    return editingContent.resource;
  }
  return uploadPdf(file);
}

async function readContentForm() {
  const formData = new FormData(form);
  return {
    title: String(formData.get("title")).trim(),
    description: String(formData.get("description") || "").trim(),
    category: formData.get("category"),
    contentType: formData.get("contentType"),
    resource: await resolveResource(formData),
    targetRoleTags: parseRoleTags(formData.get("targetRoleTags")),
    sortOrder: Number(formData.get("sortOrder") || 0),
    active: editingContent ? editingContent.active : true,
  };
}

function validatePdfFile() {
  const fileInput = document.getElementById("content-file");
  const file = fileInput.files[0];
  const invalid = file && !file.name.toLowerCase().endsWith(".pdf");
  fileInput.setCustomValidity(invalid ? "Bitte eine PDF-Datei wählen." : "");
}

async function submitContent(event) {
  event.preventDefault();
  const errorMessage = document.getElementById("create-content-error");
  const submitButton = document.getElementById("submit-create-content");

  errorMessage.textContent = "";
  submitButton.disabled = true;
  submitButton.textContent = "Wird gespeichert...";
  try {
    await saveContent(editingContent?.id, await readContentForm());
    const message = editingContent ? "Inhalt wurde gespeichert." : "Inhalt wurde erstellt.";
    resetCreateForm();
    await loadContentList(message);
  } catch (error) {
    errorMessage.textContent = "Inhalt konnte nicht gespeichert werden.";
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Speichern";
  }
}

async function deactivate(contentId) {
  try {
    await deactivateContent(contentId);
    await loadContentList("Inhalt wurde deaktiviert.");
  } catch (error) {
    document.getElementById("content-message").textContent =
      "Inhalt konnte nicht deaktiviert werden.";
  }
}
