import { WorkspaceShellGuard } from "@/components/layout/workspace-shell-guard";

export default function GroupWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceShellGuard scopeCode="GRPA">{children}</WorkspaceShellGuard>;
}
