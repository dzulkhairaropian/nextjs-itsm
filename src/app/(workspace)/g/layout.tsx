import { WorkspaceShellGuard } from "@/components/layout/workspace-shell-guard";

export const instant = false;

export default function GroupWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceShellGuard scopeCode="GRPA">{children}</WorkspaceShellGuard>;
}
