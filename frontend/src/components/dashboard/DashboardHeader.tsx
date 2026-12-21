import type { ReactNode } from "react";
import PageHeader from "../common/PageHeader";

interface DashboardHeaderProps {
  roleName?: string;
  name?: string;
  description?: string;
  actions?: ReactNode;
}

export default function DashboardHeader({ actions }: DashboardHeaderProps) {
  return (
    <PageHeader
      actions={actions}
    />
  );
}
