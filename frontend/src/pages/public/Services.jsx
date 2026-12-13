import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";

const services = [
  {
    id: "finance",
    title: "Finance Management",
    icon: "finance",
    status: "Schema defined",
    description: "Financial records are modeled for budgets, income, expenses, payments, and cash flows.",
    capability: "The data model is present; finance CRUD endpoints are not currently exposed."
  },
  {
    id: "accounting",
    title: "Accounting Management",
    icon: "accounting",
    status: "Schema defined",
    description: "Accounting models cover accounts, journal entries, journal lines, and general ledger records.",
    capability: "The data model is present; accounting CRUD endpoints are not currently exposed."
  },
  {
    id: "audit",
    title: "Audit Management",
    icon: "audit",
    status: "Schema defined",
    description: "Audit and activity records are represented for traceability and accountability.",
    capability: "Audit data structures exist; a public audit-management API is not currently exposed."
  },
  {
    id: "human-resources",
    title: "Human Resource Management",
    icon: "people",
    status: "Schema defined",
    description: "The relational model includes employee, attendance, leave, salary, and payroll records.",
    capability: "HR data structures exist; HR-specific CRUD endpoints are not currently exposed."
  },
  {
    id: "employees",
    title: "Employee Management",
    icon: "users",
    status: "Schema defined",
    description: "Employee records can be related to user accounts, departments, and branches.",
    capability: "Employee data structures exist; employee CRUD endpoints are not currently exposed."
  },
  {
    id: "inventory",
    title: "Inventory Management",
    icon: "inventory",
    status: "Schema defined",
    description: "Inventory models cover items, categories, warehouses, stock, and stock movements.",
    capability: "Inventory data structures exist; inventory CRUD endpoints are not currently exposed."
  },
  {
    id: "procurement",
    title: "Procurement Management",
    icon: "procurement",
    status: "Schema defined",
    description: "Procurement models include suppliers, purchase requests, orders, and goods receiving.",
    capability: "Procurement data structures exist; procurement CRUD endpoints are not currently exposed."
  },
  {
    id: "sales",
    title: "Sales Management",
    icon: "sales",
    status: "Schema defined",
    description: "Sales records are modeled for quotations, orders, deliveries, invoices, and credit notes.",
    capability: "Sales data structures exist; sales CRUD endpoints are not currently exposed."
  },
  {
    id: "customers",
    title: "Customer Management",
    icon: "customers",
    status: "Schema defined",
    description: "Customer and category data can be associated with sales workflows.",
    capability: "Customer data structures exist; customer CRUD endpoints are not currently exposed."
  },
  {
    id: "reporting",
    title: "Reporting and Analytics",
    icon: "reports",
    status: "Schema defined",
    description: "The data model includes report runs and financial reporting snapshots.",
    capability: "Reporting data structures exist; reporting endpoints are not currently exposed."
  },
  {
    id: "user-roles",
    title: "User and Role Management",
    icon: "roles",
    status: "API available",
    description: "Administrator APIs manage users, roles, permissions, and departments.",
    capability: "Backend routes enforce authentication and Administrator authorization."
  },
  {
    id: "notifications",
    title: "Notifications and System Administration",
    icon: "notifications",
    status: "Partial API available",
    description: "Authenticated users can list and update their notifications; administrators manage core access records.",
    capability: "Notification and admin APIs exist. A general system-settings API is not currently exposed."
  }
];

export default function Services() {
  return (
    <main id="main-content">
      <section className="border-b border-slate-200 bg-slate-50 px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Smart ERP services</span>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">A connected foundation for organizational work.</h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600">
            Explore the capabilities represented in Smart ERP. Each listing distinguishes implemented APIs from data models prepared for future modules.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mb-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-emerald-500" />API available</span>
          <span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-amber-500" />Schema defined, API not exposed</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <article className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card" id={service.id} key={service.id}>
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon name={service.icon} className="h-6 w-6" />
                </span>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${service.status === "API available" ? "bg-emerald-50 text-emerald-700" : service.status === "Partial API available" ? "bg-blue-50 text-blue-700" : "bg-amber-50 text-amber-800"}`}>
                  {service.status}
                </span>
              </div>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">{service.title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{service.description}</p>
              <p className="mt-3 flex-1 border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">{service.capability}</p>
              {service.id === "user-roles" && (
                <Link className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-900" to="/login">
                  Sign in for administrator access <Icon name="arrow" className="h-4 w-4" />
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>
      <section className="bg-navy-900 px-4 py-12 text-white sm:px-6 sm:py-14">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Explore the Smart ERP workspace</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Registration is available for employee accounts. Administrative access is assigned through the backend.</p>
          </div>
          <Link className="inline-flex min-h-11 items-center justify-center rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 transition hover:bg-slate-100" to="/register">
            Get Started
          </Link>
        </div>
      </section>
    </main>
  );
}
