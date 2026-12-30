export const MIN_LENGTH = 1;
export const MAX_LENGTH = 20;

export const CHARACTER_SETS = Object.freeze({
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()_+~`|}{[]:;?><,./-=",
});

export const STRENGTH_LABELS = ["TOO WEAK!", "WEAK", "MEDIUM", "STRONG"];

function selectedSets(settings) {
  return Object.entries(CHARACTER_SETS)
    .filter(([name]) => settings[name])
    .map(([, characters]) => characters);
}

export function validateSettings(settings) {
  const { length } = settings;
  if (!Number.isInteger(length) || length < MIN_LENGTH || length > MAX_LENGTH) {
    return { field: "length", message: "Choose a length from 1 to 20 characters." };
  }

  const count = selectedSets(settings).length;
  if (count === 0) {
    return { field: "options", message: "Select at least one character type." };
  }
  if (length < count) {
    return {
      field: "length",
      message: `Choose at least ${count} characters to include every selected type.`,
    };
  }

  return null;
}

// Keep the original challenge's length-and-character-type strength estimate.
export function calculateStrength(settings) {
  if (validateSettings(settings)) return -1;
  const count = selectedSets(settings).length;
  if (count === 1 || settings.length < 6) return 0;
  if (count === 2 || settings.length < 8) return 1;
  if (count === 3 || settings.length < 12) return 2;
  return 3;
}

// Reject the incomplete tail of the uint32 range to avoid modulo bias.
function randomIndex(size, randomSource) {
  const sample = new Uint32Array(1);
  const limit = 2 ** 32 - (2 ** 32 % size);
  do {
    randomSource.getRandomValues(sample);
  } while (sample[0] >= limit);
  return sample[0] % size;
}

export function generatePassword(settings, randomSource = globalThis.crypto) {
  const error = validateSettings(settings);
  if (error) throw new RangeError(error.message);
  if (!randomSource?.getRandomValues) {
    throw new Error("Secure random generation is unavailable.");
  }

  const sets = selectedSets(settings);
  const pool = sets.join("");

  // Reject candidates missing any selected type. All accepted passwords
  // of the requested length are sampled uniformly from the valid set.
  let password;
  do {
    password = "";
    for (let i = 0; i < settings.length; i++) {
      password += pool[randomIndex(pool.length, randomSource)];
    }
  } while (!sets.every((set) => [...password].some((character) => set.includes(character))));

  return password;
}
