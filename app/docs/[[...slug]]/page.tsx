import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { docs, doc } from "@/lib/docs";

export const dynamicParams = false;
export function generateStaticParams() {
  return docs().map((d) => ({ slug: d.slug ? [d.slug] : [] }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }): Promise<Metadata> {
  const { slug } = await params;
  const d = doc(slug?.[0] ?? "");
  return { title: d ? `${d.title} · Docs` : "Docs" };
}

export default async function DocsPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const cur = slug?.[0] ?? "";
  const d = doc(cur);
  if (!d) notFound();
  const all = docs();
  const groups = [...new Set(all.map((x) => x.group))];
  return (
    <div className="docs">
      <nav aria-label="Docs">
        {groups.map((g) => (
          <div key={g} style={{ display: "contents" }}>
            <span className="grp">{g}</span>
            {all.filter((x) => x.group === g).map((x) => (
              <a key={x.slug} href={`/docs${x.slug ? "/" + x.slug : ""}`} aria-current={x.slug === cur ? "page" : undefined}>{x.title}</a>
            ))}
          </div>
        ))}
      </nav>
      <article className="prose" dangerouslySetInnerHTML={{ __html: d.html }} />
    </div>
  );
}
