"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addClient, currentStatus } from "@/lib/practice/studio";
import {
  STATUS_LABEL,
  type Client,
  type VaultData,
} from "@/lib/practice/types";
import { ClientsComingUp } from "./KeepInTouch";
import { Pager, usePaged } from "./Pager";
import { Restore } from "./StudioShell";
import { eraseAll, exportBackup, mutate } from "./vaultStore";

export function clientHref(id: string) {
  return `/studio/client?id=${encodeURIComponent(id)}`;
}

export function StatusBadge({ client }: { client: Client }) {
  const s = currentStatus(client);
  return s ? <span className={`st-badge ${s}`}>{STATUS_LABEL[s]}</span> : null;
}

export function StudioDashboard({ data }: { data: VaultData }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const { id } = addClient(data, name, email);
    mutate((v) => addClient(v, name, email).data);
    setName("");
    setEmail("");
    router.push(clientHref(id));
  };

  const clients = data.clients.slice().reverse();
  const paged = usePaged(clients, 10);

  return (
    <>
      <div className="st-head">
        <div>
          <p className="pr-eyebrow">Practitioner dashboard</p>
          <h1>Good to see you, Ben.</h1>
        </div>
        <div className="st-inline">
          <a className="pr-btn small" href="/" target="_blank" rel="noreferrer">
            Public site ↗
          </a>
        </div>
      </div>

      {/* Two columns: what is coming up on the left, everyone on the right. */}
      <div className="st-dash">
        <div>
          <ClientsComingUp clients={data.clients} hrefFor={clientHref} />
        </div>

        <section className="st-panel">
          <h2>Clients</h2>
          <form onSubmit={add} className="st-add">
            <input
              className="st-input"
              placeholder="New client name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <input
              className="st-input"
              type="email"
              placeholder="Email (optional)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button
              type="submit"
              className="pr-btn small"
              disabled={!name.trim()}
            >
              Add
            </button>
          </form>
          <ul className="st-list">
            {paged.rows.map((c) => (
              <li key={c.id}>
                <Link href={clientHref(c.id)}>
                  <span>
                    <small>{c.id}</small> {c.name}
                  </span>
                  <StatusBadge client={c} />
                </Link>
              </li>
            ))}
          </ul>
          {!clients.length ? <p className="pr-note">No clients yet.</p> : null}
          <Pager {...paged} />
        </section>
      </div>
    </>
  );
}

/** Backups, restore and erase: lives on the Settings page, out of the way of the day-to-day dashboard. */
export function VaultPanel() {
  const [showVault, setShowVault] = useState(false);
  const [eraseText, setEraseText] = useState("");
  return (
    <section className="st-panel">
      <h2>Vault and backups</h2>
      <p className="pr-note">
        Everything here is encrypted with your studio password, saved in this
        browser and synced to your cloud copy, so it opens in any browser. A
        backup file is an extra copy, also encrypted.
      </p>
      <div className="st-inline" style={{ marginTop: "0.75rem" }}>
        <button
          type="button"
          className="pr-btn small"
          onClick={() => void exportBackup()}
        >
          Export encrypted backup
        </button>
        <button
          type="button"
          className="pr-btn small"
          onClick={() => setShowVault((s) => !s)}
        >
          {showVault ? "Hide" : "Restore / erase…"}
        </button>
      </div>
      {showVault ? (
        <div style={{ marginTop: "1rem", display: "grid", gap: "1rem" }}>
          <Restore warnReplace />
          <div>
            <p className="pr-note">
              Erase permanently removes every client record from this device. It
              cannot be undone. Type ERASE to confirm.
            </p>
            <div className="st-inline" style={{ marginTop: "0.5rem" }}>
              <input
                className="st-input"
                style={{ width: "8rem" }}
                value={eraseText}
                onChange={(e) => setEraseText(e.target.value)}
              />
              <button
                type="button"
                className="pr-btn small danger"
                disabled={eraseText !== "ERASE"}
                onClick={() => {
                  if (
                    window.confirm(
                      "Remove the studio from this browser? The cloud copy stays and opens again with your password.",
                    )
                  )
                    eraseAll();
                }}
              >
                Erase vault
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
