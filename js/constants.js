/** Rollen, wie das Backend sie beim Login liefert. */
export const ROLES = Object.freeze({
  ADMIN: "ADMIN",
  USER: "USER",
});

/** Anzeigetexte für die Status eines Onboarding-Falls. */
export const STATUS_LABELS = Object.freeze({
  PREPARED: "Vorbereitet",
  ACTIVE: "Aktiv",
  IN_PROGRESS: "In Bearbeitung",
  COMPLETED: "Abgeschlossen",
});

/** Anzeigetexte für die Kategorien eines Inhalts. */
export const CATEGORY_LABELS = Object.freeze({
  HR: "HR",
  IT: "IT",
  WORKPLACE: "Workplace",
  SECURITY: "Security",
});

/** Filterwert für «alle Kategorien». */
export const ALL_CATEGORIES = "Alle";

/** Inhaltstypen, die das Backend kennt. */
export const CONTENT_TYPES = Object.freeze({
  PDF: "PDF",
  LINK: "LINK",
});

/** Startseite je Rolle nach dem Login. */
export const START_PAGES = Object.freeze({
  [ROLES.ADMIN]: "admin-users.html",
  [ROLES.USER]: "user-dashboard.html",
});
