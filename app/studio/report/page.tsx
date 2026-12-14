import { Suspense } from "react";
import { ReportPage } from "@/components/practice/ClientPage";

export default function ReportRoute() {
  return (
    <Suspense fallback={null}>
      <ReportPage />
    </Suspense>
  );
}
