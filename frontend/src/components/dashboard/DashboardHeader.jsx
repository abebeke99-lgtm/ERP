import { useEffect, useState } from "react";
import PageHeader from "../common/PageHeader.jsx";

function currentDateTime() {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date());
}

export default function DashboardHeader({ roleName, name, description, actions }) {
  const [dateTime, setDateTime] = useState(currentDateTime);

  useEffect(() => {
    const timer = window.setInterval(() => setDateTime(currentDateTime()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <PageHeader
      actions={actions}
      description={`${description} · ${dateTime}`}
      eyebrow={`${roleName} dashboard`}
      title={`Welcome${name ? `, ${name}` : ""}`}
    />
  );
}
