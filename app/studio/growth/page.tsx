"use client";

import { StudioGrowth } from "@/components/practice/StudioGrowth";
import { StudioShell } from "@/components/practice/StudioShell";

export default function GrowthPage() {
  return <StudioShell>{(data) => <StudioGrowth data={data} />}</StudioShell>;
}
