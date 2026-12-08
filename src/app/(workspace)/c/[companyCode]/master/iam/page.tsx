import { IamRbacView } from "@/modules/iam/components/iam-rbac-view";

export const metadata = {
  title: "IAM & RBAC | Master Data | Diastika ITSM",
  description: "Manage employee users, groups, multi-entity role scopes, and permission matrix.",
};

export default function MasterIamPage() {
  return <IamRbacView />;
}
