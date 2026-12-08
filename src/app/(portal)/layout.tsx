import { PortalShellGuard } from "@/components/layout/portal-shell-guard";

export const instant = false;

export default function PortalGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PortalShellGuard>{children}</PortalShellGuard>;
}
