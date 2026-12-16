/**
 * Profile form rules that mirror the server validation in
 * `server/src/routes/auth.js` (profileSchema / pinCode).
 *
 * Keep this module dependency-free so it can be unit-tested without the React
 * Native runtime.
 */

export const PROFILE_NAME_MIN = 2;
export const PROFILE_NAME_MAX = 80;
export const PROFILE_ADDRESS_MAX = 240;

/** Server rule: /^[0-9+\-\s]{7,15}$/ after trimming. */
export const PROFILE_PHONE_PATTERN = /^[0-9+\-\s]{7,15}$/;
export const PIN_PATTERN = /^\d{6}$/;

export type PersonalDetails = {
  name: string;
  phone: string;
  address: string;
};

export type PersonalDetailsErrors = Partial<Record<keyof PersonalDetails, string>>;

export function profileNameProblem(value: string): string | null {
  const clean = value.trim();
  if (clean.length < PROFILE_NAME_MIN) return 'Enter your full name (at least 2 characters).';
  if (clean.length > PROFILE_NAME_MAX) return 'Keep your name to 80 characters or fewer.';
  return null;
}

export function profilePhoneProblem(value: string): string | null {
  const clean = value.trim();
  if (!clean) return null; // An empty phone clears the stored number.
  if (!PROFILE_PHONE_PATTERN.test(clean)) {
    return 'Use 7–15 characters: digits, +, spaces or hyphens.';
  }
  return null;
}

export function profileAddressProblem(value: string): string | null {
  if (value.trim().length > PROFILE_ADDRESS_MAX) {
    return 'Keep your address to 240 characters or fewer.';
  }
  return null;
}

export function validatePersonalDetails(input: PersonalDetails): PersonalDetailsErrors {
  const errors: PersonalDetailsErrors = {};
  const nameProblem = profileNameProblem(input.name);
  const phoneProblem = profilePhoneProblem(input.phone);
  const addressProblem = profileAddressProblem(input.address);

  if (nameProblem) errors.name = nameProblem;
  if (phoneProblem) errors.phone = phoneProblem;
  if (addressProblem) errors.address = addressProblem;
  return errors;
}

export function hasProfileErrors(errors: PersonalDetailsErrors): boolean {
  return Object.values(errors).some(Boolean);
}

/** Trim values and send null for cleared optional fields, matching the API. */
export function toProfilePayload(input: PersonalDetails): {
  name: string;
  phone: string | null;
  address: string | null;
} {
  return {
    name: input.name.trim(),
    phone: input.phone.trim() ? input.phone.trim() : null,
    address: input.address.trim() ? input.address.trim() : null,
  };
}

export function pinProblem(value: string): string | null {
  const clean = value.trim();
  if (!clean) return 'Enter the 6-digit PIN code of your community.';
  if (!PIN_PATTERN.test(clean)) return 'PIN code must be 6 digits.';
  return null;
}

/** True when the submitted PIN is already the resident's current PIN. */
export function isSamePin(currentPin: string | null | undefined, nextPin: string): boolean {
  return Boolean(currentPin) && currentPin === nextPin.trim();
}
