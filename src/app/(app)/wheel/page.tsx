import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { Wheel } from "./wheel";

export const metadata: Metadata = { title: "Wheel · Churris" };

export default function WheelPage() {
  return (
    <>
      <PageHeader title="Wheel" subtitle="Add the options and let chance decide." />
      <Wheel />
    </>
  );
}
