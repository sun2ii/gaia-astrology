"use client";

import { StudioSettings } from "@/components/practice/StudioSettings";
import { StudioShell } from "@/components/practice/StudioShell";

export default function SettingsPage() {
  return <StudioShell>{(data) => <StudioSettings data={data} />}</StudioShell>;
}
