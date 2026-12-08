import { Suspense } from "react";
import type { Metadata } from "next";
import { InfoIcon } from "lucide-react";

import { GroupDashboardView } from "@/components/dashboard/group-dashboard-view";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { getDemoSession } from "@/modules/iam/demo-session";

export const metadata: Metadata = {
  title: "Group Operations | ITSM & ITAM Platform",
  description:
    "Consolidated Group A overview across PT Daya Buana, PT ABC, and PT DEF.",
};

async function GroupDashboardSection() {
  const session = await getDemoSession();
  const userEmail = session?.email ?? "admin@group-a.local";

  return (
    <>
      <Alert>
        <InfoIcon />
        <AlertTitle>Group A Consolidated Workspace (/g/dashboard)</AlertTitle>
        <AlertDescription>
          Viewing live cross-subsidiary metrics for Group A. Select any PT card
          below or use the header switcher (or <kbd className="font-mono">Ctrl+K</kbd>) to
          isolate inventory under{" "}
          <code className="font-mono">/c/[companyCode]/...</code>.
        </AlertDescription>
      </Alert>

      <GroupDashboardView userEmail={userEmail} />
    </>
  );
}

export default function GroupDashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <GroupDashboardSection />
    </Suspense>
  );
}
