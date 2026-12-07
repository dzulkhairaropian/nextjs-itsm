import { LicensesExpiringView } from "@/modules/licenses/licenses-expiring-view";

export const metadata = {
  title: "Expiring & Renewals | Licenses | Diastika ITSM",
  description: "Track expiring software licenses, renewals, and vendor contract end dates.",
};

export default function ExpiringLicensesPage() {
  return <LicensesExpiringView />;
}
