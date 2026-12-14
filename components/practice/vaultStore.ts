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

export type VaultStatus = "loading" | "none" | "locked" | "open";
export type VaultSnapshot = { status: VaultStatus; data: VaultData | null; saving: boolean; saveError: string | null };

export const AUTO_LOCK_MS = 30 * 60_000;
export const MIN_PASSPHRASE = 12;

let snapshot: VaultSnapshot = { status: "loading", data: null, saving: false, saveError: null };
let open: OpenVault | null = null;
let saveTimer: number | null = null;
let idleTimer: number | null = null;
let started = false;
const listeners = new Set<() => void>();

function emit(next: Partial<VaultSnapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  start();
  return () => listeners.delete(l);
}

const SERVER_SNAPSHOT: VaultSnapshot = { status: "loading", data: null, saving: false, saveError: null };

export function useVault(): VaultSnapshot {
  return useSyncExternalStore(subscribe, () => snapshot, () => SERVER_SNAPSHOT);
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  emit({ status: loadEnvelope() ? "locked" : "none" });
  window.addEventListener("storage", onStorage);
  window.addEventListener("pagehide", () => void flush());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flush();
  });
  for (const ev of ["pointerdown", "keydown", "wheel", "touchstart"]) window.addEventListener(ev, bumpIdle, { passive: true });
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

async function decryptWith(env: Envelope, o: OpenVault): Promise<VaultData | null> {
  if (!isEnvelope(env)) return null;
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(env.iv) }, o.key, fromBase64(env.ciphertext));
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
    saveEnvelope(await seal(snapshot.data, open));
    emit({ saving: false, saveError: null });
  } catch (err) {
    emit({ saving: false, saveError: err instanceof Error ? err.message : "Could not save." });
  }
}

async function flush() {
  if (saveTimer) await persistNow();
}

export async function createVault(passphrase: string): Promise<void> {
  if (passphrase.length < MIN_PASSPHRASE) throw new Error(`Use at least ${MIN_PASSPHRASE} characters.`);
  if (loadEnvelope()) throw new Error("A vault already exists on this device. Unlock it instead.");
  open = await createKey(passphrase);
  emit({ status: "open", data: createVaultData() });
  await persistNow();
  bumpIdle();
}

export async function unlockVault(passphrase: string): Promise<void> {
  const env = loadEnvelope();
  if (!env) throw new Error("No vault on this device.");
  const res = await unseal(env, passphrase);
  open = res.open;
  emit({ status: "open", data: res.data });
  bumpIdle();
}

export async function lock(): Promise<void> {
  await flush();
  open = null;
  if (idleTimer) window.clearTimeout(idleTimer);
  emit({ status: loadEnvelope() ? "locked" : "none", data: null });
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
  const blob = new Blob([JSON.stringify(env, null, 2)], { type: "application/json" });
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
export async function restoreBackup(fileText: string, passphrase: string): Promise<void> {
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
  saveEnvelope(env);
  open = res.open;
  emit({ status: "open", data: res.data });
  bumpIdle();
}

/** Irreversible: removes every client record from this device. */
export function eraseAll(): void {
  if (saveTimer) window.clearTimeout(saveTimer);
  saveTimer = null;
  open = null;
  eraseVault();
  emit({ status: "none", data: null });
}

export { WrongPassphraseError };
