import { LicensesPoolsView } from "@/modules/licenses/licenses-pools-view";

export const metadata = {
  title: "Licenses & Seats | Diastika ITSM",
  description: "Software license pools, masked product keys, and seat allocations.",
};

export default function LicensesPage() {
  return <LicensesPoolsView />;
}
