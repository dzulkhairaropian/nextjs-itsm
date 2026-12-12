import { IamUserCreatePage } from "@/modules/iam/components/iam-user-create-page";

export const metadata = {
  title: "Add User | IAM & RBAC | Diastika ITSM",
  description: "Create an employee account and configure its access scope.",
};

export default function NewIamUserPage() {
  return <IamUserCreatePage />;
}
