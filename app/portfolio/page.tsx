import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { Portfolio } from "@/components/Portfolio";

export const metadata: Metadata = { title: "Portfolio" };

export default function Page() {
  return (
    <div className="stack-lg">
      <PageHead eyebrow="Your account" title="Portfolio" lede="Your positions in both tranches, read live from the pool." />
      <Portfolio />
    </div>
  );
}
