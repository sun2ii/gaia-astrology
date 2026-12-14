import type { Metadata } from "next";
import { PracticeFooter, PracticeNav } from "@/components/practice/PracticeChrome";
import { PRACTICE, PRACTICE_DISCLAIMER } from "@/lib/practice/config";

export const metadata: Metadata = { title: "Privacy and consent" };

export default function PrivacyPage() {
  const relay = Boolean(PRACTICE.intakeEndpoint);
  return (
    <div className="pr pr-public">
      <PracticeNav />
      <main className="pr-section" style={{ paddingTop: "3rem" }}>
        <div className="pr-wrap pr-body">
          <p className="pr-eyebrow">Privacy and consent</p>
          <h1 className="pr-h2">Your birth details, handled with care.</h1>

          <h2 className="pr-h3">What is collected</h2>
          <p>
            Your preferred name, email, date, time and place of birth, current time zone, availability, your question and areas of interest,
            and, for founding applications, your note. Nothing else is collected by the booking form, and the readings pages use no
            analytics or advertising trackers.
          </p>

          <h2 className="pr-h3">Why</h2>
          <p>Only to prepare and deliver your reading and report, and to arrange the session with you.</p>

          <h2 className="pr-h3">Where it goes</h2>
          <p>
            {relay
              ? "When you send the form, your request travels over an encrypted connection to a form-delivery service that forwards it to Ben's email inbox."
              : "Your request is sent by you, by email, to Ben."}{" "}
            Ben then keeps client records in an encrypted vault on his own device (AES-256, unlocked only by his passphrase). Your details are
            never put into a web address, never published, and never sold or shared.
          </p>

          <h2 className="pr-h3">Your report</h2>
          <p>
            Your report is for you. It is reviewed by Ben before delivery and never shared or published beyond you without your explicit
            permission.
          </p>

          <h2 className="pr-h3">Deletion</h2>
          <p>
            You can ask Ben to delete your records at any time{PRACTICE.contactEmail ? ` by writing to ${PRACTICE.contactEmail}` : " by replying to any of his emails"}. He will
            delete them from his studio and confirm when it is done.
          </p>

          <h2 className="pr-h3">What a reading is, and isn&rsquo;t</h2>
          <p>{PRACTICE_DISCLAIMER}</p>
        </div>
      </main>
      <PracticeFooter />
    </div>
  );
}
