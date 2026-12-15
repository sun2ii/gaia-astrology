"use client";

/**
 * The studio's in-memory session over the encrypted vault.
 *
 *   status: loading → none (no vault on this device) → open
 *                   → locked (vault exists)          → open
 *   open ──lock / 30 min idle / tab closed──► locked   (key and plaintext dropped)
 *
 * One module-level store shared by every studio component (useSyncExternalStore).
 * Every mutation is a pure VaultData → VaultData function; the result is shown
 * at once and sealed to storage shortly after (debounced, flushed on lock/hide).
 * Another tab saving the same vault is picked up via the storage event, so two
 * open tabs don't silently overwrite each other.
 *
 * Cloud copy (Neon, via /api/vault): every save also goes to the server as the same encrypted
 * envelope, so the studio survives a cleared browser and opens in any browser with the password.
 * On unlock the newer of the two copies (this browser / cloud) wins.
 */
import { useSyncExternalStore } from "react";
import { createVaultData } from "@/lib/practice/studio";
import type { VaultData } from "@/lib/practice/types";
import {
  VAULT_KEY,
  WrongPassphraseError,
  createKey,
  eraseVault,
  fromBase64,
  isEnvelope,
  loadEnvelope,
  saveEnvelope,
  seal,
  unseal,
  type Envelope,
  type OpenVault,
} from "@/lib/practice/vault";
import { deriveSyncToken } from "@/lib/practice/syncToken";

export type VaultStatus = "loading" | "none" | "locked" | "open";
export type VaultSnapshot = {
  status: VaultStatus;
  data: VaultData | null;
  saving: boolean;
  saveError: string | null;
};

export const AUTO_LOCK_MS = 30 * 60_000;
/** Short is allowed (Ben uses a simple studio password); the data is still encrypted with it. */
export const MIN_PASSPHRASE = 6;

let snapshot: VaultSnapshot = {
  status: "loading",
  data: null,
  saving: false,
  saveError: null,
};
let open: OpenVault | null = null;
let saveTimer: number | null = null;
let idleTimer: number | null = null;
let started = false;
const listeners = new Set<() => void>();
/** Derived from the passphrase at unlock; proves to the server that this browser may read/write the cloud copy. */
let syncToken: string | null = null;
let remoteExists = false;

const SAVED_AT_KEY = "gaia.studio.vault.savedAt";
const API = "/api/vault";

function localSavedAt(): number {
  try {
    return Number(window.localStorage.getItem(SAVED_AT_KEY)) || 0;
  } catch {
    return 0;
  }
}

function writeLocal(env: Envelope, savedAt: number) {
  saveEnvelope(env);
  try {
    window.localStorage.setItem(SAVED_AT_KEY, String(savedAt));
  } catch {
    /* storage full or blocked: the cloud copy still has it */
  }
}

/** true / false, or null when the server can't be reached. */
async function remoteStatus(): Promise<boolean | null> {
  try {
    const r = await fetch(API, { cache: "no-store" });
    if (!r.ok) return null;
    return Boolean(((await r.json()) as { exists?: boolean }).exists);
  } catch {
    return null;
  }
}

type Remote =
  { envelope: Envelope; savedAt: number } | "none" | "wrong" | "offline";

async function remoteGet(token: string): Promise<Remote> {
  try {
    const r = await fetch(API, {
      cache: "no-store",
      headers: { "x-gaia-sync": token },
    });
    if (r.status === 401) return "wrong";
    if (!r.ok) return "offline";
    const j = (await r.json()) as {
      exists?: boolean;
      envelope?: unknown;
      savedAt?: number;
    };
    if (!j.exists || !isEnvelope(j.envelope)) return "none";
    return { envelope: j.envelope, savedAt: j.savedAt ?? 0 };
  } catch {
    return "offline";
  }
}

async function remotePut(
  env: Envelope,
  savedAt: number,
  token: string,
): Promise<void> {
  const r = await fetch(API, {
    method: "PUT",
    headers: { "content-type": "application/json", "x-gaia-sync": token },
    body: JSON.stringify({ envelope: env, savedAt }),
  });
  if (!r.ok) {
    const j = (await r.json().catch(() => ({}))) as { error?: string };
    throw new Error(
      j.error === "wrong-password"
        ? "the cloud copy uses a different password"
        : j.error || `server ${r.status}`,
    );
  }
  remoteExists = true;
}

/** Push to the cloud; a failure is shown but never loses the local save. */
async function pushRemote(env: Envelope, savedAt: number) {
  if (!syncToken) return;
  try {
    await remotePut(env, savedAt, syncToken);
    emit({ saveError: null });
  } catch (err) {
    emit({
      saveError: `Saved in this browser, but not to the cloud: ${err instanceof Error ? err.message : "sync failed"}.`,
    });
  }
}

function emit(next: Partial<VaultSnapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  start();
  return () => listeners.delete(l);
}

const SERVER_SNAPSHOT: VaultSnapshot = {
  status: "loading",
  data: null,
  saving: false,
  saveError: null,
};

export function useVault(): VaultSnapshot {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => SERVER_SNAPSHOT,
  );
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  if (loadEnvelope()) emit({ status: "locked" });
  // Nothing in this browser: ask the cloud whether there is a vault to unlock.
  void remoteStatus().then((exists) => {
    remoteExists = exists === true;
    if (snapshot.status === "loading")
      emit({ status: remoteExists ? "locked" : "none" });
  });
  window.addEventListener("storage", onStorage);
  window.addEventListener("pagehide", () => void flush());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flush();
  });
  for (const ev of ["pointerdown", "keydown", "wheel", "touchstart"])
    window.addEventListener(ev, bumpIdle, { passive: true });
}

function bumpIdle() {
  if (snapshot.status !== "open") return;
  if (idleTimer) window.clearTimeout(idleTimer);
  idleTimer = window.setTimeout(() => void lock(), AUTO_LOCK_MS);
}

async function onStorage(e: StorageEvent) {
  if (e.key !== VAULT_KEY) return;
  if (!e.newValue) {
    // Erased in another tab.
    open = null;
    emit({ status: "none", data: null });
    return;
  }
  if (snapshot.status !== "open" || !open) {
    emit({ status: "locked" });
    return;
  }
  try {
    const env = JSON.parse(e.newValue) as Envelope;
    const data = await decryptWith(env, open);
    if (data) emit({ data });
    else {
      open = null;
      emit({ status: "locked", data: null });
    }
  } catch {
    /* ignore malformed */
  }
}

async function decryptWith(
  env: Envelope,
  o: OpenVault,
): Promise<VaultData | null> {
  if (!isEnvelope(env)) return null;
  try {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64(env.iv) },
      o.key,
      fromBase64(env.ciphertext),
    );
    return JSON.parse(new TextDecoder().decode(plain)) as VaultData;
  } catch {
    return null;
  }
}

async function persistNow() {
  if (saveTimer) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (!open || !snapshot.data) return;
  emit({ saving: true });
  try {
    const env = await seal(snapshot.data, open);
    const savedAt = Date.now();
    writeLocal(env, savedAt);
    emit({ saving: false, saveError: null });
    await pushRemote(env, savedAt);
  } catch (err) {
    emit({
      saving: false,
      saveError: err instanceof Error ? err.message : "Could not save.",
    });
  }
}

async function flush() {
  if (saveTimer) await persistNow();
}

export async function createVault(passphrase: string): Promise<void> {
  if (passphrase.length < MIN_PASSPHRASE)
    throw new Error(`Use at least ${MIN_PASSPHRASE} characters.`);
  if (loadEnvelope())
    throw new Error(
      "A vault already exists on this device. Unlock it instead.",
    );
  if ((await remoteStatus()) === true)
    throw new Error(
      "A studio already exists in the cloud. Unlock it with its password instead.",
    );
  syncToken = await deriveSyncToken(passphrase);
  open = await createKey(passphrase);
  emit({ status: "open", data: createVaultData() });
  await persistNow();
  bumpIdle();
}

export async function unlockVault(passphrase: string): Promise<void> {
  const local = loadEnvelope();
  const token = await deriveSyncToken(passphrase);
  const remote = await remoteGet(token);
  if (!local && remote === "wrong") throw new WrongPassphraseError();
  if (!local && (remote === "none" || remote === "offline")) {
    throw new Error(
      remote === "offline"
        ? "Can't reach the cloud copy right now. Try again in a moment."
        : "No studio found yet.",
    );
  }
  // Newest copy wins: this browser's or the cloud's.
  const cloud = typeof remote === "object" ? remote : null;
  const useCloud = cloud !== null && (!local || cloud.savedAt > localSavedAt());
  const chosen = useCloud ? cloud!.envelope : local!;
  const res = await unseal(chosen, passphrase);
  open = res.open;
  syncToken = remote === "wrong" ? null : token;
  emit({ status: "open", data: res.data, saveError: null });
  if (useCloud) writeLocal(cloud!.envelope, cloud!.savedAt);
  else if (remote === "wrong")
    emit({
      saveError:
        "The cloud copy uses a different password, so this browser's studio is not being synced.",
    });
  else if (remote !== "offline")
    await pushRemote(local!, localSavedAt() || Date.now());
  bumpIdle();
}

export async function lock(): Promise<void> {
  await flush();
  open = null;
  syncToken = null;
  if (idleTimer) window.clearTimeout(idleTimer);
  emit({
    status: loadEnvelope() || remoteExists ? "locked" : "none",
    data: null,
  });
}

/** Apply a pure change. Saved (encrypted) within half a second. */
export function mutate(fn: (v: VaultData) => VaultData): void {
  if (snapshot.status !== "open" || !snapshot.data) return;
  emit({ data: fn(snapshot.data) });
  if (saveTimer) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => void persistNow(), 400);
}

/** The encrypted envelope as a downloadable file. Useless without the passphrase. */
export async function exportBackup(): Promise<void> {
  await persistNow();
  const env = loadEnvelope();
  if (!env) throw new Error("Nothing to back up yet.");
  const blob = new Blob([JSON.stringify(env, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `gaia-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Replaces this device's vault with a backup file. Needs the backup's passphrase. */
export async function restoreBackup(
  fileText: string,
  passphrase: string,
): Promise<void> {
  let env: unknown;
  try {
    env = JSON.parse(fileText);
  } catch {
    throw new Error("That file is not a Gaia backup.");
  }
  if (!isEnvelope(env)) throw new Error("That file is not a Gaia backup.");
  const res = await unseal(env, passphrase);
  if (saveTimer) window.clearTimeout(saveTimer);
  saveTimer = null;
  const savedAt = Date.now();
  writeLocal(env, savedAt);
  open = res.open;
  syncToken = await deriveSyncToken(passphrase);
  emit({ status: "open", data: res.data });
  await pushRemote(env, savedAt);
  bumpIdle();
}

/** Removes the studio from this browser only. The cloud copy is kept and can be unlocked again. */
export function eraseAll(): void {
  if (saveTimer) window.clearTimeout(saveTimer);
  saveTimer = null;
  open = null;
  syncToken = null;
  eraseVault();
  try {
    window.localStorage.removeItem(SAVED_AT_KEY);
  } catch {
    /* ignore */
  }
  emit({ status: remoteExists ? "locked" : "none", data: null });
}

export { WrongPassphraseError };
