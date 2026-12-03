import CryptoJS from "crypto-js";

// The encryption key should be stored in environment variables
// It needs to be a 32-byte (256-bit) secure random string
const ENCRYPTION_KEY = process.env.NEXT_PUBLIC_ENCRYPTION_KEY || "default_insecure_key_for_dev_only_32_bytes";

/**
 * Encrypts a string using AES-256
 * @param text The plain text to encrypt
 * @returns The encrypted string (ciphertext)
 */
export function encryptAES(text: string): string {
  if (!text) return "";
  return CryptoJS.AES.encrypt(text, ENCRYPTION_KEY).toString();
}

/**
 * Decrypts an AES-256 encrypted string
 * @param ciphertext The encrypted string
 * @returns The decrypted plain text
 */
export function decryptAES(ciphertext: string): string {
  if (!ciphertext) return "";
  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error("Failed to decrypt:", error);
    return "";
  }
}

/**
 * Hashes a string using SHA-256
 * @param text The plain text to hash
 * @returns The SHA-256 hash as a hex string
 */
export function hashSHA256(text: string): string {
  if (!text) return "";
  return CryptoJS.SHA256(text).toString(CryptoJS.enc.Hex);
}

/**
 * Generates a secure random gateway token
 * Format: gtw_ + 32 random hex characters
 */
export function generateGatewayToken(): string {
  const randomBytes = CryptoJS.lib.WordArray.random(16); // 16 bytes = 32 hex chars
  return `gtw_${randomBytes.toString(CryptoJS.enc.Hex)}`;
}
