import Badge from "./Badge";

export default function StatusBadge({ children, tone = "neutral" }) {
  return <Badge tone={tone}>{children}</Badge>;
}
