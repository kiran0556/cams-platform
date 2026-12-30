const crypto = require("crypto");
const bcrypt = require("bcryptjs");

/**
 * Escapes regex metacharacters in user-supplied strings to prevent ReDoS / regex injection.
 */
function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Generates a high-entropy unguessable bcrypt hash for unactivated accounts.
 */
async function generateSecurePlaceholderHash() {
  const randomSecret = crypto.randomBytes(32).toString("hex");
  return bcrypt.hash(randomSecret, 12);
}

/**
 * Generates a one-time account activation code and its SHA-256 hash.
 * Plaintext code is returned only to the authorized HOD for distribution; only the hash is stored.
 */
function createActivationToken(ttlHours = 72) {
  const raw = crypto.randomBytes(6).toString("hex").toUpperCase();
  const code = `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
  const hash = crypto.createHash("sha256").update(code).digest("hex");
  const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);
  return { code, hash, expiresAt };
}

function hashActivationToken(code) {
  return crypto.createHash("sha256").update(String(code || "").trim().toUpperCase()).digest("hex");
}

module.exports = {
  escapeRegex,
  generateSecurePlaceholderHash,
  createActivationToken,
  hashActivationToken
};
