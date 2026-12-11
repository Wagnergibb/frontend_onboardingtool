// Reine Logik ohne DOM und ohne fetch: Filtern, Fortschritt, Eingaben aufbereiten.

import { ALL_CATEGORIES } from "./constants.js";

/**
 * Filtert Inhalte nach Suchtext (Titel oder Beschreibung) und Kategorie.
 * @param {object[]} items Inhalte aus dem Backend
 * @param {{search: string, category: string}} filter
 */
export function filterContents(items, { search, category }) {
  const text = search.trim().toLowerCase();
  return items.filter((item) => {
    const title = String(item.title || "").toLowerCase();
    const description = String(item.description || "").toLowerCase();
    const matchesSearch =
      !text || title.includes(text) || description.includes(text);
    const matchesCategory =
      category === ALL_CATEGORIES || item.category === category;
    return matchesSearch && matchesCategory;
  });
}

/**
 * Berechnet erledigt, total und Prozent (gerundet, höchstens 100).
 * @param {object[]} items Inhalte mit Feld completed
 */
export function calculateProgress(items) {
  const completed = items.filter((item) => item.completed).length;
  const total = items.length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percentage };
}

/** Rundet einen Prozentwert vom Backend und begrenzt ihn auf 0 bis 100. */
export function clampPercentage(value) {
  return Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
}

/** Macht aus «IT, Developer , » die Liste ["IT", "Developer"]. */
export function parseRoleTags(text) {
  return String(text || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}
