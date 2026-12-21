import { Link } from "react-router-dom";
import Icon from "../components/Icon.jsx";

export default function NotFoundPage() {
  return (
    <section className="surface-card mx-auto my-12 max-w-xl overflow-hidden">
      <div aria-hidden="true" className="h-1.5 w-full bg-gradient-to-r from-brand-500 via-brand-600 to-brand-700" />
      <div className="p-6 text-center sm:p-8">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-100">
          <Icon className="h-6 w-6" name="search" />
        </span>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">Error 404</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">The page you requested does not exist or may have been moved.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link className="primary-button" to="/">Return to home</Link>
          <Link className="secondary-button" to="/login">Sign in</Link>
        </div>
      </div>
    </section>
  );
}
