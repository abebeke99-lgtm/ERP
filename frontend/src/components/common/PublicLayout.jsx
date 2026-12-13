import { Outlet, ScrollRestoration } from "react-router-dom";
import Header from "./Header.jsx";
import Footer from "./Footer.jsx";

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-800">
      <ScrollRestoration />
      <a className="sr-only z-50 rounded-md bg-navy-900 px-4 py-3 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4" href="#main-content">Skip to content</a>
      <Header />
      <div className="flex-1"><Outlet /></div>
      <Footer />
    </div>
  );
}
