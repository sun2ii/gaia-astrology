import { ClientPage } from "@/components/practice/ClientPage";

/**
 * Static export: only Client Zero gets a pre-rendered path (/studio/clients/000).
 * Every other client opens at /studio/client?id=NNN. Ids are sequence numbers,
 * never names or birth details.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ id: "000" }];
}

export default async function ClientByPath({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ClientPage id={id} />;
}
