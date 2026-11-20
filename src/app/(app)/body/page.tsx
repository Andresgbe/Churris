import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { BodyWheel } from "./body-wheel";

export const metadata: Metadata = { title: "Send · Churris" };

export default function BodyPage() {
  return (
    <>
      <PageHeader title="Send" subtitle="Tap the body and see which part comes up." />
      <BodyWheel />
    </>
  );
}
