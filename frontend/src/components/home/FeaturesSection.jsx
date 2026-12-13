import Icon from "../Icon.jsx";
import { systemFeatures } from "../../data/publicContent.js";

export default function FeaturesSection() {
  return (
    <section className="bg-navy-900 px-4 py-14 sm:px-6 sm:py-20" id="features">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-300">Built for everyday work</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">Tools that work better together</h2>
          <p className="mt-3 text-sm leading-6 text-slate-300">Practical capabilities support a more connected view of your operations.</p>
        </div>
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
          {systemFeatures.map((feature) => (
            <article className="flex items-start gap-3" key={feature.title}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5 text-brand-300">
                <Icon name={feature.icon} className="h-[21px] w-[21px]" />
              </span>
              <div><h3 className="text-sm font-semibold text-white">{feature.title}</h3><p className="mt-1.5 text-xs leading-5 text-slate-300">{feature.description}</p></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
