import { Link } from "react-router-dom";
import Badge from "../components/common/Badge.jsx";
import PageHeader from "../components/common/PageHeader.jsx";
import Icon from "../components/Icon.jsx";

const links = [
  {
    title: "Profile and security",
    description: "Review your account details and change your password.",
    to: "/dashboard/profile",
    icon: "profile"
  },
  {
    title: "Notifications",
    description: "See task assignments, reminders, and read status.",
    to: "/dashboard/notifications",
    icon: "notifications"
  }
];

export default function SettingsPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        description="Personal security settings are available in your profile. Organization-wide settings will be added in a later step."
        eyebrow="Workspace"
        title="Settings"
      />

      <section className="surface-card p-5 sm:p-6" aria-labelledby="settings-links-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="settings-links-title" className="text-lg font-semibold tracking-tight text-slate-900">Available settings</h2>
          <Badge tone="neutral">Organization settings coming later</Badge>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {links.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-brand-200 hover:bg-brand-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" name={item.icon} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 group-hover:text-brand-800">{item.title}</span>
                  <Icon className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" name="arrow" />
                </span>
                <span className="mt-1 block text-sm leading-6 text-slate-600">{item.description}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
