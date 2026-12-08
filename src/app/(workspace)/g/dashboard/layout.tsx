import { Suspense } from "react";
import { BastDbHydrator } from "@/modules/bast/components/bast-db-hydrator";
import { loadWorkspaceBastsForCurrentActor } from "@/modules/bast/queries";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";

async function GroupDashboardDbLoader({
  children,
}: {
  children: React.ReactNode;
}) {
  const [dbAssets, dbBasts] = await Promise.all([
    loadWorkspaceAssetsForCurrentActor("GRPA"),
    loadWorkspaceBastsForCurrentActor("GRPA"),
  ]);

  return (
    <>
      <ItamDbHydrator assets={dbAssets} />
      <BastDbHydrator basts={dbBasts} />
      {children}
    </>
  );
}

export default function GroupDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <GroupDashboardDbLoader>{children}</GroupDashboardDbLoader>
    </Suspense>
  );
}
