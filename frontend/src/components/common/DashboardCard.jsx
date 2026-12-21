import Card from "./Card.jsx";

export default function DashboardCard({ title, icon = "reports", description, actions, children, className = "" }) {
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
