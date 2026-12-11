import { login, ApiError } from "./api.js";
import { START_PAGES } from "./constants.js";

const form = document.getElementById("login-form");
const button = document.getElementById("login-button");
const errorMessage = document.getElementById("error-message");

form.addEventListener("submit", handleLogin);

async function handleLogin(event) {
  event.preventDefault();
  const formData = new FormData(form);

  errorMessage.textContent = "";
  button.disabled = true;
  button.textContent = "Wird angemeldet...";

  try {
    const user = await login(formData.get("username"), formData.get("password"));
    storeUserSession(user);
    window.location.href = START_PAGES[user.role] || "index.html";
  } catch (error) {
    errorMessage.textContent = loginErrorText(error);
  } finally {
    button.disabled = false;
    button.textContent = "Anmelden";
  }
}

function loginErrorText(error) {
  if (!(error instanceof ApiError)) {
    return "Backend ist nicht erreichbar.";
  }
  if (error.status === 401) {
    return "Benutzername oder Passwort ist falsch.";
  }
  if (error.detail.includes("No onboarding case")) {
    return "Für diesen Benutzer ist kein Onboarding erfasst.";
  }
  return "Anmeldung fehlgeschlagen. Bitte später erneut versuchen.";
}

function storeUserSession(user) {
  sessionStorage.setItem("userId", user.id);
  sessionStorage.setItem("username", user.username);
  sessionStorage.setItem("firstName", user.firstName);
  sessionStorage.setItem("lastName", user.lastName);
  sessionStorage.setItem("role", user.role);

  if (user.onboardingId !== null && user.onboardingId !== undefined) {
    sessionStorage.setItem("onboardingId", user.onboardingId);
  } else {
    sessionStorage.removeItem("onboardingId");
  }
}
