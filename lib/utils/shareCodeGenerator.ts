import { SHARE_CODE_LENGTH, SHARE_CODE_CHARS } from "@/config/constants";

/**
 * Generate a unique share code
 * Uses characters that are easy to read and distinguish
 * No I, O, 0, 1 to avoid confusion
 */
export const generateShareCode = (): string => {
  let code = "";
  const charsLength = SHARE_CODE_CHARS.length;

  for (let i = 0; i < SHARE_CODE_LENGTH; i++) {
    const randomIndex = Math.floor(Math.random() * charsLength);
    code += SHARE_CODE_CHARS[randomIndex];
  }

  return code;
};

/**
 * Validate a share code format
 */
export const isValidShareCode = (code: string): boolean => {
  if (!code || code.length !== SHARE_CODE_LENGTH) {
    return false;
  }

  const validCharsRegex = new RegExp(`^[${SHARE_CODE_CHARS}]+$`);
  return validCharsRegex.test(code.toUpperCase());
};

/**
 * Normalize a share code (uppercase, trim)
 */
export const normalizeShareCode = (code: string): string => {
  return code.trim().toUpperCase();
};

/**
 * Format share code for display (e.g., "ABCD-1234")
 */
export const formatShareCodeForDisplay = (code: string): string => {
  const normalized = normalizeShareCode(code);
  if (normalized.length !== SHARE_CODE_LENGTH) {
    return normalized;
  }

  const midpoint = Math.floor(SHARE_CODE_LENGTH / 2);
  return `${normalized.slice(0, midpoint)}-${normalized.slice(midpoint)}`;
};

/**
 * Generate a deep link URL for a share code
 */
export const generateShareLink = (shareCode: string): string => {
  return `giftme://wishlist/${normalizeShareCode(shareCode)}`;
};

/**
 * Generate a web URL for a share code (for sharing outside the app)
 */
export const generateWebShareLink = (shareCode: string): string => {
  // This would be your web app URL in production
  return `https://giftme.app/wishlist/${normalizeShareCode(shareCode)}`;
};
