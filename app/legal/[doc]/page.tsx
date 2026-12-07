import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { docs, doc } from "@/lib/docs";

export const dynamicParams = false;
export function generateStaticParams() {
  return docs("legal").map((d) => ({ doc: d.slug || "index" }));
}
export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }): Promise<Metadata> {
  const { doc: s } = await params;
  return { title: doc(s, "legal")?.title ?? "Legal" };
}
export default async function Legal({ params }: { params: Promise<{ doc: string }> }) {
  const { doc: s } = await params;
  const d = doc(s, "legal");
  if (!d) notFound();
  return <article className="prose" dangerouslySetInnerHTML={{ __html: d.html }} />;
}
