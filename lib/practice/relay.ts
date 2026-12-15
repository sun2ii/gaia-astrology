/**
 * Sending from the public site, without a server of our own.
 *
 * The site is static, so anything a visitor submits (a booking request, a free-chart email, a
 * sky-letter sign-up) is POSTed as JSON to a form relay that emails it to Ben: Web3Forms or
 * Formspree both work. The email carries an import code that the studio turns back into data,
 * so nothing personal is stored anywhere except Ben's inbox and his encrypted studio.
 *
 * Set NEXT_PUBLIC_INTAKE_ENDPOINT (and NEXT_PUBLIC_INTAKE_ACCESS_KEY for Web3Forms) to switch it on.
 */
import { PRACTICE } from "./config";

export type RelayResult = "sent" | "not-configured" | "failed";

export function relayConfigured(): boolean {
  return Boolean(PRACTICE.intakeEndpoint);
}

export async function relaySend(fields: {
  subject: string;
  name: string;
  email: string;
  message: string;
  import_code: string;
}): Promise<RelayResult> {
  if (!PRACTICE.intakeEndpoint) return "not-configured";
  try {
    const res = await fetch(PRACTICE.intakeEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        ...(PRACTICE.intakeAccessKey
          ? { access_key: PRACTICE.intakeAccessKey }
          : {}),
        ...fields,
      }),
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
