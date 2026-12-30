import {
  STRENGTH_LABELS,
  calculateStrength,
  generatePassword,
  validateSettings,
} from "./password.js";

const form = document.querySelector(".card");
const lengthRange = document.getElementById("lengthRange");
const lengthValue = document.getElementById("lengthValue");
const passwordDisplay = document.getElementById("password");
const copyBtn = document.querySelector(".copy-btn");
const copiedEl = document.querySelector(".copied");
const copyStatus = document.getElementById("copyStatus");
const generationStatus = document.getElementById("generationStatus");
const settingsError = document.getElementById("settingsError");
const strengthStatus = document.getElementById("strengthStatus");
const stateEl = document.querySelector(".state");
const bars = document.querySelector(".bars");
const options = {
  uppercase: document.getElementById("uppercase"),
  lowercase: document.getElementById("lowercase"),
  numbers: document.getElementById("numbers"),
  symbols: document.getElementById("symbols"),
};

let submitted = false;
let copyTimer;
let copyVersion = 0;
let generationCount = 0;

function getSettings() {
  return {
    length: Number(lengthRange.value),
    ...Object.fromEntries(
      Object.entries(options).map(([name, input]) => [name, input.checked]),
    ),
  };
}

function showError(error, focus = false) {
  for (const control of [lengthRange, ...Object.values(options)]) {
    control.removeAttribute("aria-invalid");
    control.removeAttribute("aria-describedby");
  }
  const message = error?.message ?? "";
  if (settingsError.textContent !== message) settingsError.textContent = message;
  if (!error) return;

  const controls = error.field === "length" ? [lengthRange] : Object.values(options);
  for (const control of controls) {
    control.setAttribute("aria-invalid", "true");
    control.setAttribute("aria-describedby", settingsError.id);
  }
  if (focus) controls[0].focus();
}

function updateSettings() {
  const settings = getSettings();
  lengthValue.textContent = settings.length;
  lengthRange.style.setProperty(
    "--range-progress",
    `${100 * settings.length / Number(lengthRange.max)}%`,
  );

  const strength = calculateStrength(settings);
  const label = STRENGTH_LABELS[strength] ?? "";
  stateEl.textContent = label;
  bars.className = strength === -1 ? "bars" : `bars state${strength}`;
  const announcement = `Estimated strength for selected settings: ${label || "Not rated"}.`;
  if (strengthStatus.textContent !== announcement) {
    strengthStatus.textContent = announcement;
  }

  if (submitted) showError(validateSettings(settings));
}

// The read-only result is selectable by keyboard and grows for long passwords.
function resizePassword() {
  passwordDisplay.style.height = "auto";
  passwordDisplay.style.height = `${passwordDisplay.scrollHeight}px`;
}

let lastWidth;
const resizeObserver = new ResizeObserver(([entry]) => {
  if (entry.contentRect.width !== lastWidth) {
    lastWidth = entry.contentRect.width;
    resizePassword();
  }
});
resizeObserver.observe(passwordDisplay);
document.fonts.ready.then(resizePassword);

function resetCopyFeedback() {
  clearTimeout(copyTimer);
  copiedEl.textContent = "";
  copyStatus.textContent = "";
  copyStatus.className = "sr-only";
}

form.addEventListener("input", updateSettings);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  submitted = true;
  const settings = getSettings();
  const error = validateSettings(settings);
  showError(error, true);
  if (error) return;

  try {
    passwordDisplay.value = generatePassword(settings);
  } catch {
    settingsError.textContent = "Unable to generate a password securely. Try again in a supported browser.";
    return;
  }

  copyVersion++;
  resetCopyFeedback();
  copyBtn.disabled = false;
  resizePassword();
  generationCount++;
  generationStatus.textContent =
    `Password ${generationCount} generated, ${settings.length} characters. Copy it using the Copy password button.`;
});

copyBtn.addEventListener("click", async () => {
  const password = passwordDisplay.value;
  if (!password) return;
  const version = ++copyVersion;
  resetCopyFeedback();

  try {
    await navigator.clipboard.writeText(password);
    if (version !== copyVersion) return;
    copiedEl.textContent = "COPIED";
    copyStatus.textContent = "Password copied to clipboard.";
    copyTimer = setTimeout(() => {
      copiedEl.textContent = "";
    }, 2000);
  } catch {
    if (version !== copyVersion) return;
    copyStatus.className = "copy-error";
    copyStatus.textContent = "Copy failed. The password is selected for manual copying.";
    passwordDisplay.focus();
    passwordDisplay.select();
  }
});

updateSettings();
resizePassword();
