"use client";

import { setConventions } from "@/lib/astrology/conventions";
import { RefTarget } from "@/components/learn/RefLink";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  MIN_PASSPHRASE,
  WrongPassphraseError,
  createVault,
  lock,
  restoreBackup,
  unlockVault,
  useVault,
} from "./vaultStore";
import type { VaultData } from "@/lib/practice/types";

/**
 * Every private studio page renders inside this. Until the vault is unlocked
 * nothing private exists in memory, so nothing can render.
 */
export function StudioShell({
  children,
  bare = false,
}: {
  children: (data: VaultData) => React.ReactNode;
  bare?: boolean;
}) {
  const v = useVault();
  if (v.status === "loading") return <div className="pr st-gate" />;
  if (v.status !== "open" || !v.data)
    return <Gate mode={v.status === "none" ? "create" : "unlock"} />;
  // The practitioner's chart conventions apply to everything the studio calculates.
  setConventions(v.data.settings.chart);
  if (bare)
    return (
      <RefTarget.Provider value="_blank">{children(v.data)}</RefTarget.Provider>
    );
  return (
    <div className="pr st">
      <StudioNav saving={v.saving} saveError={v.saveError} />
      <main className="st-main">
        <div className="pr-wrap">
          <RefTarget.Provider value="_blank">
            {children(v.data)}
          </RefTarget.Provider>
        </div>
      </main>
    </div>
  );
}

function StudioNav({
  saving,
  saveError,
}: {
  saving: boolean;
  saveError: string | null;
}) {
  const path = usePathname();
  const on = (p: string) =>
    path === p || (p !== "/studio" && path?.startsWith(p)) ? "on" : "";
  return (
    <header className="pr-nav st-bar">
      <div className="pr-wrap">
        <Link href="/studio" className="pr-brand">
          Gaia<small>Studio · private</small>
        </Link>
        <nav className="st-tabs" aria-label="Studio">
          <Link href="/studio" className={path === "/studio" ? "on" : ""}>
            Dashboard
          </Link>
          <Link href="/studio/growth" className={on("/studio/growth")}>
            Growth
          </Link>
          <Link href="/studio/settings" className={on("/studio/settings")}>
            Settings
          </Link>
          <span
            className="pr-note"
            style={{ alignSelf: "center", padding: "0 0.5rem" }}
            aria-live="polite"
          >
            {saveError ? (
              <span className="st-badge warn">Not saved: {saveError}</span>
            ) : saving ? (
              "Saving…"
            ) : (
              "Encrypted ✓"
            )}
          </span>
          <button type="button" onClick={() => void lock()}>
            Lock
          </button>
        </nav>
      </div>
    </header>
  );
}

function Gate({ mode }: { mode: "create" | "unlock" }) {
  const [pass, setPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restoreOpen, setRestoreOpen] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "create") {
      if (pass.length < MIN_PASSPHRASE)
        return setError(`Use at least ${MIN_PASSPHRASE} characters.`);
      if (pass !== confirm) return setError("The two passwords don't match.");
      if (!ack)
        return setError("Please confirm you understand there is no recovery.");
    }
    setBusy(true);
    try {
      if (mode === "create") await createVault(pass);
      else await unlockVault(pass);
    } catch (err) {
      setError(
        err instanceof WrongPassphraseError
          ? "That password doesn't open the studio."
          : err instanceof Error
            ? err.message
            : "Something went wrong.",
      );
    } finally {
      setBusy(false);
      setPass("");
      setConfirm("");
    }
  };

  return (
    <div className="pr">
      <div className="st-gate">
        <div className="st-gate-card">
          <p className="pr-eyebrow">Gaia Studio · private</p>
          <h1>
            {mode === "create" ? "Set your studio password" : "Open the studio"}
          </h1>
          <p className="pr-note">
            {mode === "create"
              ? "Choose the password you will use to open the studio. Client records are encrypted with it before they leave this browser; the cloud copy can only be opened with this password."
              : "Enter your studio password."}
          </p>
          <form onSubmit={submit}>
            <label className="pr-field">
              <span>Password</span>
              <input
                type="password"
                autoComplete={
                  mode === "create" ? "new-password" : "current-password"
                }
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                autoFocus
              />
            </label>
            {mode === "create" ? (
              <>
                <label className="pr-field">
                  <span>Confirm password</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </label>
                <label className="pr-check">
                  <input
                    type="checkbox"
                    checked={ack}
                    onChange={(e) => setAck(e.target.checked)}
                  />
                  <span>
                    I understand there is no password reset. If I forget this
                    password, the records cannot be recovered by anyone.
                  </span>
                </label>
              </>
            ) : null}
            {error ? <p className="pr-alert">{error}</p> : null}
            <button type="submit" className="pr-cta" disabled={busy}>
              {busy
                ? mode === "create"
                  ? "Creating…"
                  : "Unlocking…"
                : mode === "create"
                  ? "Set password"
                  : "Open"}
            </button>
          </form>
          <p className="pr-note" style={{ marginTop: "1.25rem" }}>
            <button
              type="button"
              className="pr-btn small"
              onClick={() => setRestoreOpen((o) => !o)}
            >
              Restore from a backup file
            </button>
          </p>
          {restoreOpen ? <Restore warnReplace={mode === "unlock"} /> : null}
          <p className="pr-note" style={{ marginTop: "1.5rem" }}>
            <Link href="/">← Public site</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function Restore({ warnReplace = false }: { warnReplace?: boolean }) {
  const [file, setFile] = useState<File | null>(null);
  const [pass, setPass] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (!file) return setError("Choose a backup file.");
    if (
      warnReplace &&
      !window.confirm(
        "Replace everything in this studio with the backup? Changes made since that backup will be lost.",
      )
    )
      return;
    setBusy(true);
    setError(null);
    try {
      await restoreBackup(await file.text(), pass);
    } catch (err) {
      setError(
        err instanceof WrongPassphraseError
          ? "That password doesn't open the backup."
          : err instanceof Error
            ? err.message
            : "Restore failed.",
      );
    } finally {
      setBusy(false);
      setPass("");
    }
  };
  return (
    <div style={{ display: "grid", gap: "0.75rem", marginTop: "0.75rem" }}>
      <label className="pr-field">
        <span>Backup file (.json)</span>
        <input
          type="file"
          accept="application/json,.json"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </label>
      <label className="pr-field">
        <span>The backup&rsquo;s password</span>
        <input
          type="password"
          autoComplete="current-password"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
        />
      </label>
      {error ? <p className="pr-alert">{error}</p> : null}
      <button
        type="button"
        className="pr-btn small"
        onClick={go}
        disabled={busy}
      >
        {busy ? "Restoring…" : "Restore backup"}
      </button>
    </div>
  );
}
