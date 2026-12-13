import Icon from "../Icon.jsx";
import { benefits } from "../../data/publicContent.js";

export default function WhyChooseUs() {
  return (
    <section className="mx-auto grid max-w-7xl gap-9 px-4 py-14 sm:px-6 md:grid-cols-[0.9fr_1.1fr] md:gap-16 md:py-20 lg:px-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Why Smart ERP</span>
        <h2 className="mt-3 max-w-lg text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Make room for the work that matters.</h2>
        <p className="mt-4 max-w-lg text-sm leading-7 text-slate-600">Bring operational information closer together and give your teams a clearer foundation for getting work done.</p>
        <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-700"><Icon name="spark" className="h-[22px] w-[22px]" /> Connected by design</div>
      </div>
      <ul className="space-y-4">
        {benefits.map((benefit) => (
          <li className="flex items-start gap-3 text-sm leading-6 text-slate-700" key={benefit}>
            <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700"><Icon name="arrow" className="h-3.5 w-3.5" /></span>{benefit}
          </li>
        ))}
      </ul>
    </section>
  );
}
