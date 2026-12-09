import { Suspense } from "react";
import { KbDbHydrator } from "@/modules/kb/components/kb-db-hydrator";
import { loadWorkspaceKbArticlesForCurrentActor } from "@/modules/kb/queries";

async function KbDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const articles = await loadWorkspaceKbArticlesForCurrentActor(companyCode);

  return (
    <>
      <KbDbHydrator articles={articles} />
      {children}
    </>
  );
}

export default function KbDbLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <KbDbLoader params={params}>{children}</KbDbLoader>
    </Suspense>
  );
}
