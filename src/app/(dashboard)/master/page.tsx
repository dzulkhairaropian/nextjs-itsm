import { MasterOrganizationView } from "@/modules/master/components/master-organization-view";

export const metadata = {
  title: "Organization | Master Data | Diastika ITSM",
  description: "Manage Group-to-PT entities, locations, departments, and positions.",
};

export default function MasterOrganizationPage() {
  return <MasterOrganizationView />;
}
