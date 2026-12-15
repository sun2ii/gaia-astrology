/**
 * Cloud sync for the studio vault.
 *
 *   passphrase ──PBKDF2 (fixed sync salt)──► sync token ──sent as x-gaia-sync──► /api/vault
 *   server keeps only SHA-256(token) and the encrypted envelope; it never sees the passphrase,
 *   the vault key or any plaintext.
 *
 * The token is a different derivation from the vault key (different salt), so knowing it does not
 * help decrypt anything. Without it, the server will not hand out the ciphertext at all.
 */
const SYNC_SALT = new TextEncoder().encode("gaia-studio-sync-v1");
const SYNC_ITERATIONS = 600_000;

export async function deriveSyncToken(passphrase: string): Promise<string> {
  const subtle = globalThis.crypto.subtle;
  const material = await subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: SYNC_SALT,
      iterations: SYNC_ITERATIONS,
    },
    material,
    256,
  );
  return Array.from(new Uint8Array(bits), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
