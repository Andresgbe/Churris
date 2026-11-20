import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { BodyWheel } from "./body-wheel";

export const metadata: Metadata = { title: "Body · Churris" };

export default function BodyPage() {
  return (
    <>
      <PageHeader title="Body" subtitle="Tap the body and see which part comes up." />
      <BodyWheel />
    </>
  );
}
