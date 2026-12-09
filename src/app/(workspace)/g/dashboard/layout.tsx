import { Suspense } from "react";
import { WorkspaceAllDbLoader } from "@/components/layout/workspace-all-db-loader";

export default function GroupDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <WorkspaceAllDbLoader companyCode="GRPA">
        {children}
      </WorkspaceAllDbLoader>
    </Suspense>
  );
}
