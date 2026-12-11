import { getCaseContents, setCompletion, resourceUrl } from "./api.js";
import {
  requireUser,
  bindLogout,
  escapeHtml,
  categoryLabel,
  setProgress,
} from "./common.js";
import { ALL_CATEGORIES, CONTENT_TYPES } from "./constants.js";
import { filterContents, calculateProgress } from "./content-logic.js";

const state = {
  items: [],
  search: "",
  category: ALL_CATEGORIES,
};

if (requireUser()) {
  bindLogout();
  document.getElementById("content-search").addEventListener("input", (event) => {
    state.search = event.target.value;
    renderContentItems();
  });
  document.querySelectorAll(".category-filter").forEach((button) => {
    button.addEventListener("click", () => selectCategory(button.dataset.category));
  });
  loadContent();
}

async function loadContent() {
  const onboardingId = sessionStorage.getItem("onboardingId");
  const list = document.getElementById("content-items");

  if (!onboardingId) {
    list.innerHTML = "<p>Keine Inhalte vorhanden.</p>";
    return;
  }

  try {
    const items = await getCaseContents(onboardingId);
    state.items = Array.isArray(items) ? items : [];
    renderContentItems();
  } catch (error) {
    list.textContent = "";
    document.getElementById("content-progress").textContent = "";
    document.getElementById("content-error").textContent =
      "Inhalte konnten nicht geladen werden.";
  }
}

function selectCategory(category) {
  state.category = category;
  document.querySelectorAll(".category-filter").forEach((item) => {
    const active = item.dataset.category === category;
    item.classList.toggle("active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  renderContentItems();
}

function resetFilters() {
  state.search = "";
  document.getElementById("content-search").value = "";
  selectCategory(ALL_CATEGORIES);
  document.getElementById("content-search").focus();
}

function renderProgress() {
  const { completed, total, percentage } = calculateProgress(state.items);
  document.getElementById("content-progress").textContent =
    `${completed} von ${total} Inhalten erledigt – ${percentage} %`;
  setProgress(document.getElementById("content-progress-track"), percentage);
}

function renderContentItems() {
  const list = document.getElementById("content-items");
  const visibleItems = filterContents(state.items, state);
  renderProgress();

  if (state.items.length === 0) {
    list.innerHTML = "<p>Für deine Rolle sind noch keine Inhalte erfasst.</p>";
    return;
  }

  if (visibleItems.length === 0) {
    list.innerHTML = `
      <p>Keine passenden Inhalte gefunden. Suche oder Filter zurücksetzen.</p>
      <button id="reset-filters" class="secondary-button" type="button">Zurücksetzen</button>
    `;
    document.getElementById("reset-filters").addEventListener("click", resetFilters);
    return;
  }

  list.innerHTML = visibleItems.map(contentItemHtml).join("");
  list.querySelectorAll(".completion-checkbox").forEach((checkbox) => {
    checkbox.addEventListener("change", () => updateCompletion(checkbox));
  });
  list.querySelectorAll(".open-content").forEach((button) => {
    button.addEventListener("click", () => {
      window.open(resourceUrl(button.dataset.contentId), "_blank");
    });
  });
}

function contentItemHtml(item) {
  const title = escapeHtml(item.title);
  return `
    <article class="content-item${item.completed ? " completed" : ""}">
      <div class="content-item-main">
        <label class="completion-control">
          <input class="completion-checkbox" type="checkbox" data-content-id="${item.id}" ${item.completed ? "checked" : ""}>
          <span class="visually-hidden">${title} als erledigt markieren</span>
          <span aria-hidden="true">${item.completed ? "Erledigt" : ""}</span>
        </label>
        <div>
          <h3>${title}</h3>
          <p>${escapeHtml(item.description)}</p>
        </div>
      </div>
      <div class="content-item-footer">
        <span class="category-badge">${escapeHtml(categoryLabel(item.category))}</span>
        <button class="content-action open-content" data-content-id="${item.id}" type="button">${item.type === CONTENT_TYPES.PDF ? "Ansehen" : "Öffnen"}</button>
      </div>
    </article>
  `;
}

async function updateCompletion(checkbox) {
  const item = state.items.find(
    (contentItem) => String(contentItem.id) === checkbox.dataset.contentId,
  );
  const completed = checkbox.checked;
  const errorMessage = document.getElementById("content-error");
  const statusMessage = document.getElementById("content-status");

  checkbox.disabled = true;
  try {
    await setCompletion(sessionStorage.getItem("onboardingId"), item.id, completed);
    item.completed = completed;
    errorMessage.textContent = "";
    statusMessage.textContent = `«${item.title}» ist ${completed ? "erledigt" : "wieder offen"}.`;
    renderContentItems();
    // Fokus nach dem Neuzeichnen wieder auf dieselbe Checkbox setzen (Tastaturbedienung)
    document
      .querySelector(`.completion-checkbox[data-content-id="${item.id}"]`)
      ?.focus();
  } catch (error) {
    checkbox.checked = !completed;
    checkbox.disabled = false;
    statusMessage.textContent = "";
    errorMessage.textContent = "Inhalt konnte nicht aktualisiert werden.";
  }
}
