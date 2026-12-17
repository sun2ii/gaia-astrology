"use client";

import { useSearchParams } from "next/navigation";
import { ClientWorkspace } from "./ClientWorkspace";
import { Presentation } from "./Presentation";
import { Report } from "./Report";
import { SessionGuide } from "./SessionGuide";
import { StudioShell } from "./StudioShell";

/** Reads ?id=… (a sequence number like 001). Callers wrap these in <Suspense> for the static export. */
const useQueryId = () => useSearchParams().get("id") ?? "";

export function ClientPage({ id }: { id: string }) {
  return (
    <StudioShell>
      {(data) => <ClientWorkspace data={data} id={id} />}
    </StudioShell>
  );
}

export function ClientPageFromQuery() {
  return <ClientPage id={useQueryId()} />;
}

export function PresentPage() {
  const id = useQueryId();
  return (
    <StudioShell bare>
      {(data) => <Presentation data={data} id={id} />}
    </StudioShell>
  );
}

export function ReportPage() {
  const id = useQueryId();
  return (
    <StudioShell bare>{(data) => <Report data={data} id={id} />}</StudioShell>
  );
}

export function GuidePage() {
  const id = useQueryId();
  return (
    <StudioShell bare>
      {(data) => <SessionGuide data={data} id={id} />}
    </StudioShell>
  );
}
