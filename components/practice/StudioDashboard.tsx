"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPrice } from "@/lib/practice/config";
import { parseImportCode } from "@/lib/practice/intake";
import {
  addClient,
  addClientFromIntake,
  currentStatus,
  metrics,
} from "@/lib/practice/studio";
import {
  KIND_LABEL,
  STATUS_LABEL,
  type Client,
  type VaultData,
} from "@/lib/practice/types";
import { ClientsComingUp } from "./KeepInTouch";
import { Restore } from "./StudioShell";
import { eraseAll, exportBackup, mutate } from "./vaultStore";

export function clientHref(id: string) {
  return `/studio/client?id=${encodeURIComponent(id)}`;
}

export function StatusBadge({ client }: { client: Client }) {
  const s = currentStatus(client);
  return s ? <span className={`st-badge ${s}`}>{STATUS_LABEL[s]}</span> : null;
}

const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

export function StudioDashboard({ data }: { data: VaultData }) {
  const router = useRouter();
  const m = metrics(data);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [showVault, setShowVault] = useState(false);
  const [eraseText, setEraseText] = useState("");

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const { id } = addClient(data, name, email);
    mutate((v) => addClient(v, name, email).data);
    setName("");
    setEmail("");
    router.push(clientHref(id));
  };

  const importRequest = () => {
    const req = parseImportCode(code);
    if (!req)
      return setImportMsg(
        "No valid GAIA1 import code found. Paste the whole email, including the line starting GAIA1.",
      );
    const preview = addClientFromIntake(data, req);
    if (
      preview.duplicate &&
      !window.confirm(
        `${req.preferredName}'s request (sent ${new Date(req.submittedAt).toLocaleString()}) is already in the studio. Add it again?`,
      )
    )
      return;
    mutate((v) => addClientFromIntake(v, req).data);
    setCode("");
    setImportMsg(null);
    router.push(clientHref(preview.id));
  };

  const others = data.clients.slice().reverse();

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

      <div className="st-metrics">
        <div className="st-metric">
          <b>{data.clients.filter((c) => c.plan && !c.plan.endedAt).length}</b>
          <span>
            Members ·{" "}
            {formatPrice(
              data.clients
                .filter((c) => c.plan && !c.plan.endedAt)
                .reduce((a, c) => a + (c.plan?.price ?? 0), 0),
            )}{" "}
            a month
          </span>
        </div>
        <div className="st-metric">
          <b>{m.pending.length}</b>
          <span>Pending requests</span>
        </div>
        <div className="st-metric">
          <b>{m.upcoming.length}</b>
          <span>Upcoming</span>
        </div>
        <div className="st-metric">
          <b>{m.completed.length}</b>
          <span>Completed readings</span>
        </div>
        <div className="st-metric">
          <b>{formatPrice(m.revenue)}</b>
          <span>
            Collected (verified)
            {m.unverified ? ` · ${m.unverified} to verify` : ""}
          </span>
        </div>
      </div>

      <ClientsComingUp
        clients={data.clients.filter((c) => c.purpose === "client")}
        hrefFor={clientHref}
      />

      <div className="st-cols">
        <div>
          <section className="st-panel">
            <h2>Upcoming consultations</h2>
            {m.upcoming.length ? (
              <ul className="st-list">
                {m.upcoming.map(({ client, session }) => (
                  <li key={session.id}>
                    <Link href={clientHref(client.id)}>
                      <span>
                        {client.name} <small>· {fmtWhen(session.at)}</small>
                      </span>
                      <span
                        className={`st-badge ${session.state === "confirmed" ? "scheduled" : "inquiry"}`}
                      >
                        {session.state}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pr-note">No sessions booked yet.</p>
            )}
          </section>

          <section className="st-panel">
            <h2>Pending requests</h2>
            {m.pending.length ? (
              <ul className="st-list">
                {m.pending.map((c) => (
                  <li key={c.id}>
                    <Link href={clientHref(c.id)}>
                      <span>
                        {c.name}{" "}
                        <small>
                          · {KIND_LABEL[c.intake?.kind ?? "paid"].toLowerCase()}{" "}
                          · {new Date(c.createdAt).toLocaleDateString()}
                        </small>
                      </span>
                      <StatusBadge client={c} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pr-note">
                Nothing waiting. New requests arrive by email; paste them in on
                the right.
              </p>
            )}
          </section>

          <section className="st-panel">
            <h2>Client directory</h2>
            <ul className="st-list">
              {others.map((c) => (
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
            {!others.length ? <p className="pr-note">No clients yet.</p> : null}
          </section>

          <section className="st-panel">
            <h2>Completed readings</h2>
            {m.completed.length ? (
              <ul className="st-list">
                {m.completed.map((c) => (
                  <li key={c.id}>
                    <Link href={clientHref(c.id)}>
                      <span>{c.name}</span>
                      <StatusBadge client={c} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pr-note">None yet.</p>
            )}
          </section>
        </div>

        <div>
          <section className="st-panel">
            <h2>Add a booking request</h2>
            <p className="pr-note">
              Paste the request email (or just its GAIA1 code). The birth
              details are imported unverified; check them with the client.
            </p>
            <textarea
              className="st-input"
              rows={4}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="GAIA1.…"
              style={{ marginTop: "0.5rem" }}
            />
            {importMsg ? (
              <p className="pr-alert" style={{ marginTop: "0.5rem" }}>
                {importMsg}
              </p>
            ) : null}
            <button
              type="button"
              className="pr-cta small"
              style={{ marginTop: "0.75rem" }}
              onClick={importRequest}
              disabled={!code.trim()}
            >
              Import request
            </button>
          </section>

          <section className="st-panel">
            <h2>Add a client by hand</h2>
            <form onSubmit={add} style={{ display: "grid", gap: "0.6rem" }}>
              <input
                className="st-input"
                placeholder="Name"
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
                Add client
              </button>
            </form>
          </section>

          <section className="st-panel">
            <h2>Vault and backups</h2>
            <p className="pr-note">
              Everything here is encrypted with your studio password, saved in
              this browser and synced to your cloud copy, so it opens in any
              browser. A backup file is an extra copy, also encrypted.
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
                    Erase permanently removes every client record from this
                    device. It cannot be undone. Type ERASE to confirm.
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
        </div>
      </div>
    </>
  );
}
