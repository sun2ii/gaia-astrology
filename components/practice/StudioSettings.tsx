"use client";

import {
  resolveConventions,
  type ChartConventions,
} from "@/lib/astrology/conventions";
import { CHART_POINTS, POINT_INFO } from "@/lib/astrology/points";
import { PRACTICE, formatPrice } from "@/lib/practice/config";
import { defaultSettings } from "@/lib/practice/studio";
import type { PrivateSettings, VaultData } from "@/lib/practice/types";
import { mutate } from "./vaultStore";
import { VaultPanel } from "./StudioDashboard";

export function StudioSettings({ data }: { data: VaultData }) {
  const s = data.settings;
  const set = (p: Partial<PrivateSettings>) =>
    mutate((v) => ({ ...v, settings: { ...v.settings, ...p } }));
  const c = resolveConventions(s.chart);
  const setChart = (p: Partial<ChartConventions>) =>
    set({ chart: { ...c, ...p } });
  const gcashPlaceholder = /\[YOUR GCASH/.test(s.gcashInstructions);

  return (
    <>
      <div className="st-head">
        <div>
          <p className="pr-eyebrow">Business settings</p>
          <h1>Settings</h1>
        </div>
      </div>
      <div className="st-cols">
        <div>
          <section className="st-panel">
            <h2>Private (encrypted in your vault)</h2>
            <div className="st-form-grid">
              <label className="pr-field">
                <span>Price you charge (₱)</span>
                <input
                  inputMode="numeric"
                  value={String(s.price)}
                  onChange={(e) =>
                    set({
                      price: Number(e.target.value.replace(/[^\d.]/g, "")) || 0,
                    })
                  }
                />
              </label>
              <label className="pr-field">
                <span>Session length (minutes)</span>
                <input
                  inputMode="numeric"
                  value={String(s.durationMinutes)}
                  onChange={(e) =>
                    set({
                      durationMinutes:
                        Number(e.target.value.replace(/\D/g, "")) || 0,
                    })
                  }
                />
              </label>
              <label className="pr-field wide">
                <span>Availability (for your own reference and messages)</span>
                <input
                  value={s.availability}
                  onChange={(e) => set({ availability: e.target.value })}
                />
              </label>
              <label className="pr-field wide">
                <span>Contact email used in messages</span>
                <input
                  type="email"
                  value={s.contactEmail}
                  onChange={(e) => set({ contactEmail: e.target.value })}
                />
              </label>
              <label className="pr-field wide">
                <span>
                  GCash payment instructions{" "}
                  <small>({"{price}"} is filled in)</small>
                </span>
                <textarea
                  rows={3}
                  value={s.gcashInstructions}
                  onChange={(e) => set({ gcashInstructions: e.target.value })}
                />
                {gcashPlaceholder ? (
                  <span className="pr-field-error">
                    Replace the [YOUR GCASH …] placeholders with your real
                    account name and number before sending messages.
                  </span>
                ) : null}
              </label>
              <label className="pr-field wide">
                <span>
                  Booking confirmation message{" "}
                  <small>
                    {
                      "{name} {date} {time} {duration} {price} {gcash} {practitioner}"
                    }
                  </small>
                </span>
                <textarea
                  rows={12}
                  value={s.confirmationTemplate}
                  onChange={(e) =>
                    set({ confirmationTemplate: e.target.value })
                  }
                />
              </label>
              <label className="pr-field wide">
                <span>Report footer</span>
                <textarea
                  rows={3}
                  value={s.reportFooter}
                  onChange={(e) => set({ reportFooter: e.target.value })}
                />
              </label>
            </div>
            <button
              type="button"
              className="pr-btn small"
              style={{ marginTop: "0.9rem" }}
              onClick={() =>
                window.confirm(
                  "Reset the message templates and report footer to the defaults?",
                ) &&
                set({
                  confirmationTemplate: defaultSettings().confirmationTemplate,
                  reportFooter: defaultSettings().reportFooter,
                })
              }
            >
              Reset templates
            </button>
          </section>
        </div>
        <div>
          <section className="st-panel">
            <h2>Chart conventions</h2>
            <p className="pr-note">
              The choices astrologers differ on. They apply to every chart,
              guide and report in the studio. The public pages keep the
              defaults.
            </p>
            <div className="st-form-grid" style={{ marginTop: "0.75rem" }}>
              <label className="pr-field">
                <span>House system</span>
                <select
                  className="text-gray-900"
                  value={c.houseSystem}
                  onChange={(e) =>
                    setChart({
                      houseSystem: e.target.value as ChartConventions["houseSystem"],
                    })
                  }
                >
                  <option value="placidus">Placidus</option>
                  <option value="whole-sign">Whole-sign</option>
                </select>
              </label>
              <label className="pr-field">
                <span>Lunar node</span>
                <select
                  className="text-gray-900"
                  value={c.node}
                  onChange={(e) =>
                    setChart({ node: e.target.value as ChartConventions["node"] })
                  }
                >
                  <option value="true">True node</option>
                  <option value="mean">Mean node</option>
                </select>
              </label>
              <label className="pr-field">
                <span>
                  Rulers <small>(Scorpio, Aquarius, Pisces)</small>
                </span>
                <select
                  className="text-gray-900"
                  value={c.rulers}
                  onChange={(e) =>
                    setChart({
                      rulers: e.target.value as ChartConventions["rulers"],
                    })
                  }
                >
                  <option value="modern">Modern (Pluto, Uranus, Neptune)</option>
                  <option value="traditional">
                    Traditional (Mars, Saturn, Jupiter)
                  </option>
                </select>
              </label>
              {(
                [
                  ["major", "Orb: conjunction, opposition, square, trine"],
                  ["sextile", "Orb: sextile"],
                  ["points", "Orb: points and angles"],
                ] as const
              ).map(([k, label]) => (
                <label className="pr-field" key={k}>
                  <span>
                    {label} <small>(degrees)</small>
                  </span>
                  <input
                    className="text-gray-900"
                    type="number"
                    min={0.5}
                    max={15}
                    step={0.5}
                    value={c.orbs[k]}
                    onChange={(e) =>
                      setChart({
                        orbs: { ...c.orbs, [k]: Number(e.target.value) },
                      })
                    }
                  />
                </label>
              ))}
              <fieldset className="pr-fieldset wide">
                <legend>Points drawn on the wheel</legend>
                <div className="st-checks">
                  {CHART_POINTS.map((id) => (
                    <label key={id}>
                      <input
                        type="checkbox"
                        checked={c.wheelPoints.includes(id)}
                        onChange={(e) =>
                          setChart({
                            wheelPoints: CHART_POINTS.filter((p) =>
                              p === id
                                ? e.target.checked
                                : c.wheelPoints.includes(p),
                            ),
                          })
                        }
                      />{" "}
                      {POINT_INFO[id].symbol} {POINT_INFO[id].name}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            <p className="pr-note">
              Every point is always listed on the Degrees page, whatever is
              drawn on the wheel.
            </p>
            <button
              type="button"
              className="pr-btn small"
              style={{ marginTop: "0.6rem" }}
              onClick={() => set({ chart: undefined })}
            >
              Reset conventions
            </button>
          </section>
          <section className="st-panel">
            <h2>Public (shown on /readings)</h2>
            <p className="pr-note">
              The public site is static, so these are set at build time through
              environment variables and need a redeploy to change.
            </p>
            <table className="st-table" style={{ marginTop: "0.75rem" }}>
              <tbody>
                <Row
                  k="Price"
                  v={formatPrice(PRACTICE.offering.price)}
                  env="NEXT_PUBLIC_PRACTICE_PRICE"
                />
                <Row
                  k="Duration"
                  v={`${PRACTICE.offering.durationMinutes} min`}
                  env="NEXT_PUBLIC_PRACTICE_DURATION_MIN"
                />
                <Row
                  k="Availability"
                  v={PRACTICE.availability}
                  env="NEXT_PUBLIC_PRACTICE_AVAILABILITY"
                />
                <Row
                  k="Replies within"
                  v={PRACTICE.replyWithin}
                  env="NEXT_PUBLIC_PRACTICE_REPLY_WITHIN"
                />
                <Row
                  k="Contact email"
                  v={PRACTICE.contactEmail || "not set"}
                  env="NEXT_PUBLIC_CONTACT_EMAIL"
                  warn={!PRACTICE.contactEmail}
                />
                <Row
                  k="Booking relay"
                  v={
                    PRACTICE.intakeEndpoint
                      ? "configured"
                      : "not set: visitors email their request"
                  }
                  env="NEXT_PUBLIC_INTAKE_ENDPOINT"
                  warn={!PRACTICE.intakeEndpoint}
                />
              </tbody>
            </table>
            {s.price !== PRACTICE.offering.price ||
            s.durationMinutes !== PRACTICE.offering.durationMinutes ? (
              <p className="pr-alert" style={{ marginTop: "0.75rem" }}>
                Your private price or duration differs from what the public site
                shows. Update the environment variables and redeploy so clients
                see the same terms.
              </p>
            ) : null}
          </section>
          <VaultPanel />
          <section className="st-panel">
            <h2>Payments</h2>
            <p className="pr-note">
              Payment is verified by hand: record each GCash payment on the
              client and tick Verified once you have seen it arrive. Nothing is
              charged automatically, and a booking is never confirmed
              automatically.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}

function Row({
  k,
  v,
  env,
  warn,
}: {
  k: string;
  v: string;
  env: string;
  warn?: boolean;
}) {
  return (
    <tr>
      <th>{k}</th>
      <td>
        {warn ? <span className="st-badge warn">{v}</span> : v}
        <br />
        <code className="pr-note">{env}</code>
      </td>
    </tr>
  );
}
