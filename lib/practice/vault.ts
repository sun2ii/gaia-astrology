/**
 * The studio vault: all private practice data, encrypted on the
 * practitioner's own device.
 *
 *   passphrase ──PBKDF2-SHA256 (600k)──► AES-GCM-256 key (non-extractable, memory only)
 *   VaultData  ──JSON──► AES-GCM(key, fresh 12-byte IV) ──► Envelope ──► localStorage
 *
 * Invariants
 *   - Plaintext client data is never written anywhere: not to storage, not to a URL, not to a server.
 *   - The key lives only in memory; reload or lock = passphrase again.
 *   - Every save uses a fresh IV. The salt is fixed per vault.
 *   - A wrong passphrase fails authentication (AES-GCM tag); there is no recovery path by design.
 *   - A backup is the same Envelope as a file: useless without the passphrase.
 */
import type { VaultData } from "./types";

export const VAULT_KEY = "gaia.studio.vault.v1";
export const PBKDF2_ITERATIONS = 600_000;

export type Envelope = {
  format: "gaia-vault";
  v: 1;
  kdf: "PBKDF2-SHA256";
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
};

export type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const subtle = () => {
  const s = globalThis.crypto?.subtle;
  if (!s)
    throw new Error(
      "This browser cannot encrypt data (Web Crypto unavailable). Use a current browser over https.",
    );
  return s;
};

export function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function randomBytes(n: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(n));
  globalThis.crypto.getRandomValues(out);
  return out;
}

export async function deriveKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations = PBKDF2_ITERATIONS,
): Promise<CryptoKey> {
  const material = await subtle().importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return subtle().deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export type OpenVault = {
  key: CryptoKey;
  salt: Uint8Array<ArrayBuffer>;
  iterations: number;
};

export async function createKey(
  passphrase: string,
  iterations = PBKDF2_ITERATIONS,
): Promise<OpenVault> {
  const salt = randomBytes(16);
  return {
    key: await deriveKey(passphrase, salt, iterations),
    salt,
    iterations,
  };
}

export async function seal(
  data: VaultData,
  open: OpenVault,
): Promise<Envelope> {
  const iv = randomBytes(12);
  const plain = new TextEncoder().encode(JSON.stringify(data));
  const ct = new Uint8Array(
    await subtle().encrypt({ name: "AES-GCM", iv }, open.key, plain),
  );
  return {
    format: "gaia-vault",
    v: 1,
    kdf: "PBKDF2-SHA256",
    iterations: open.iterations,
    salt: toBase64(open.salt),
    iv: toBase64(iv),
    ciphertext: toBase64(ct),
  };
}

export class WrongPassphraseError extends Error {
  constructor() {
    super("That passphrase does not open this vault.");
  }
}

/** Decrypts an envelope. Throws WrongPassphraseError on a bad passphrase or tampered data. */
export async function unseal(
  envelope: Envelope,
  passphrase: string,
): Promise<{ data: VaultData; open: OpenVault }> {
  if (envelope.format !== "gaia-vault" || envelope.v !== 1)
    throw new Error("Not a Gaia vault file.");
  const salt = fromBase64(envelope.salt);
  const key = await deriveKey(passphrase, salt, envelope.iterations);
  let plain: ArrayBuffer;
  try {
    plain = await subtle().decrypt(
      { name: "AES-GCM", iv: fromBase64(envelope.iv) },
      key,
      fromBase64(envelope.ciphertext),
    );
  } catch {
    throw new WrongPassphraseError();
  }
  const data = JSON.parse(new TextDecoder().decode(plain)) as VaultData;
  return { data, open: { key, salt, iterations: envelope.iterations } };
}

export function isEnvelope(x: unknown): x is Envelope {
  if (!x || typeof x !== "object") return false;
  const e = x as Record<string, unknown>;
  return (
    e.format === "gaia-vault" &&
    e.v === 1 &&
    typeof e.salt === "string" &&
    typeof e.iv === "string" &&
    typeof e.ciphertext === "string"
  );
}

function browserStore(): KeyValueStore | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function loadEnvelope(
  store: KeyValueStore | null = browserStore(),
): Envelope | null {
  try {
    const raw = store?.getItem(VAULT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isEnvelope(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveEnvelope(
  envelope: Envelope,
  store: KeyValueStore | null = browserStore(),
): void {
  if (!store) throw new Error("Storage is unavailable in this browser.");
  store.setItem(VAULT_KEY, JSON.stringify(envelope));
}

/** Irreversibly removes the vault from this device. */
export function eraseVault(store: KeyValueStore | null = browserStore()): void {
  store?.removeItem(VAULT_KEY);
}
