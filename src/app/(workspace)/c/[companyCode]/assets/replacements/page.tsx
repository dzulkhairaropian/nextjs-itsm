import type { Metadata } from "next";

import { ReplacementsPlannerView } from "@/modules/itam/components/replacements-planner-view";

export const metadata: Metadata = {
  title: "Replacements Planner | ITSM & ITAM Platform",
  description:
    "Plan hardware lifecycle refresh cycles, EOL retirements, and CapEx replacement budgets.",
};

export default function AssetReplacementsPage() {
  return <ReplacementsPlannerView />;
}
