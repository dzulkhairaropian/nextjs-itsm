import { MasterRulesView } from "@/modules/master/components/master-rules-view";

export const metadata = {
  title: "Statuses & Rules | Master Data | Diastika ITSM",
  description: "Configure Zero-Enum statuses, SLA priorities, atomic numbering rules, and depreciation.",
};

export default function MasterRulesPage() {
  return <MasterRulesView />;
}
