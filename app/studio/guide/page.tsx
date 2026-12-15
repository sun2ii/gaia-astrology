import { Suspense } from "react";
import { GuidePage } from "@/components/practice/ClientPage";

export default function GuideRoute() {
  return (
    <Suspense fallback={null}>
      <GuidePage />
    </Suspense>
  );
}
