import { Suspense } from "react";
import { ClientPageFromQuery } from "@/components/practice/ClientPage";

export default function ClientByQuery() {
  return (
    <Suspense fallback={null}>
      <ClientPageFromQuery />
    </Suspense>
  );
}
