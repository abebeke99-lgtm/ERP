import HeroSection from "../../components/home/HeroSection.jsx";
import Icon from "../../components/Icon.jsx";

const features = [
  { title: "Centralized Management", description: "Manage organizational activities from one platform.", icon: "dashboard" },
  { title: "Human Resource Management", description: "Organize employees, attendance, payroll, and departments.", icon: "hr" },
  { title: "Financial Management", description: "Track budgets, expenses, income, and financial reports.", icon: "finance" },
  { title: "Task Management", description: "Assign, monitor, and complete organizational tasks.", icon: "tasks" },
  { title: "Inventory Management", description: "Track assets, stock, and resources.", icon: "inventory" },
  { title: "Reports & Analytics", description: "Make informed decisions using real-time information.", icon: "reports" },
  { title: "Security & Access Control", description: "Protect organizational information with role-based permissions.", icon: "security" }
];

export default function Home() {
  return (
    <main className="overflow-hidden" id="main-content">
      <HeroSection />
      <section className="bg-slate-50 px-4 py-16 sm:px-6 sm:py-20 lg:px-8" aria-labelledby="why-smart-erp-heading">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-center text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl" id="why-smart-erp-heading">
            Why Choose Smart ERP?
          </h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <li className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={feature.title}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon className="h-5 w-5" name={feature.icon} />
                </span>
                <div>
                  <h3 className="font-bold text-slate-900">{feature.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600">{feature.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
