// Input Validation Module for Pharmacy Calculator
// Validates and sanitizes all user inputs before processing

/**
 * Validate and sanitize a numeric input value
 * @param {any} value - Raw input value
 * @param {Object} options - Validation options
 * @param {number} options.min - Minimum allowed value (default: 0)
 * @param {number} options.max - Maximum allowed value (default: 1000000)
 * @param {boolean} options.allowZero - Allow zero values (default: true)
 * @param {boolean} options.allowNegative - Allow negative values (default: false)
 * @returns {number} Validated and clamped numeric value
 */
export function validateNumericInput(value, options = {}) {
  const {
    min = 0,
    max = 1000000,
    allowZero = true,
    allowNegative = false,
  } = options;

  // Convert to number
  let num = parseFloat(value);

  // Handle NaN
  if (isNaN(num)) {
    return 0;
  }

  // Handle Infinity
  if (!isFinite(num)) {
    return max;
  }

  // Handle negative values
  if (!allowNegative && num < 0) {
    return 0;
  }

  // Handle zero
  if (!allowZero && num === 0) {
    return min > 0 ? min : 0.01;
  }

  // Clamp to valid range
  return Math.max(min, Math.min(max, num));
}

/**
 * What to tell the user when the stored number is not what their field holds.
 * @param {string} raw - The field's value as typed
 * @param {number} stored - The number the calculator is using
 * @returns {string|null} A message, or null when the two agree
 */
export function clampNotice(raw, stored, { badInput = false } = {}) {
  const typed = raw === "" ? 0 : Number(raw);
  if (!badInput && typed === stored) return null;

  const used = stored.toLocaleString("en-AU");
  if (badInput) return `Not a number, so ${used} is used.`;
  if (raw === "") return `Left empty, so ${used} is used.`;
  const limit = typed < stored ? "Lowest" : "Highest";
  return `${limit} allowed is ${used}, so ${used} is used.`;
}

/**
 * A plan preference as used in the prompt. It must be positive (at least 1 when
 * only whole numbers count), otherwise the field's default stands in.
 * @returns {{ value: number, message: string|null }}
 */
export function readPreference(raw, fallback, { whole = false, badInput = false } = {}) {
  const typed = Number(raw);
  const number = whole ? Math.floor(typed) : typed;
  const value = !badInput && number > 0 && isFinite(number) ? number : fallback;
  const used = value.toLocaleString("en-AU");

  let reason = null;
  if (badInput) reason = "Not a number";
  else if (raw === "") reason = "Left empty";
  else if (value !== number) reason = whole ? "Must be at least 1" : "Must be more than 0";
  else if (value !== typed) reason = "Whole numbers only";
  return { value, message: reason && `${reason}, so ${used} is used.` };
}

/**
 * Scientific notation can describe huge numbers (1e7): cap the field as soon as
 * one is typed. Applies to all calc-input elements.
 */
export function setupInputValidation() {
  document.addEventListener("input", (e) => {
    if (!e.target.classList.contains("calc-input")) return;

    const input = e.target;
    if (!/e/i.test(input.value)) return;

    const num = parseFloat(input.value);
    if (isFinite(num) && Math.abs(num) <= 1000000) return;
    input.value = Math.min(Math.max(0, num), 1000000);
  });
}
