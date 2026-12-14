import { Suspense } from "react";
import { PresentPage } from "@/components/practice/ClientPage";

export default function Present() {
  return (
    <Suspense fallback={null}>
      <PresentPage />
    </Suspense>
  );
}
