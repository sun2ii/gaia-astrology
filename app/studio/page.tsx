"use client";

import { StudioDashboard } from "@/components/practice/StudioDashboard";
import { StudioShell } from "@/components/practice/StudioShell";

export default function StudioPage() {
  return <StudioShell>{(data) => <StudioDashboard data={data} />}</StudioShell>;
}
