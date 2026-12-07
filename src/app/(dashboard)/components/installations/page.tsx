import type { Metadata } from "next";

import { ComponentsInstallationsView } from "@/modules/components/components-installations-view";

export const metadata: Metadata = {
  title: "Installed Components | ITSM & ITAM Platform",
  description:
    "Inspect hardware parts currently installed inside tracked laptops and desktops.",
};

export default function ComponentInstallationsPage() {
  return <ComponentsInstallationsView />;
}
