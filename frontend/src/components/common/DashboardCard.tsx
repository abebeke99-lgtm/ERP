import type { ReactNode } from "react";
import Card from "./Card";

interface DashboardCardProps {
  title: ReactNode;
  icon?: string;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export default function DashboardCard({ title, icon = "reports", description, actions, children, className = "" }: DashboardCardProps) {
  return (
    <Card
      actions={actions}
      className={className}
      description={description}
      icon={icon}
      title={title}
      bodyClassName="p-4 sm:p-5"
    >
      {children}
    </Card>
  );
}
