import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { ComponentForm } from "@/modules/components/component-form";

export const metadata: Metadata = {
  title: "Register Component | ITSM & ITAM Platform",
  description:
    "Add new RAM, SSD, battery, or replacement hardware components to inventory.",
};

export default function NewComponentPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <ComponentForm />
    </Suspense>
  );
}
