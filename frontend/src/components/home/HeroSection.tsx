import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import erpDashboard from "../../../../imge/0_kArOgBl1GKV8gUJW.png";
import erpSystem from "../../../../imge/erp-system-main.jpg";
import operationsTeam from "../../../../imge/exec-6b025c8e-8548-49af-af1f-d293a17f026f.png";
import corporateOffice from "../../../../imge/images (1).jfif";
import businessTeam from "../../../../imge/images.jfif";
import corporateUseCase from "../../../../imge/usecase-corporates-v2.png";

const galleryImages = [
  {
    src: erpDashboard,
    alt: "ERP dashboard with finance, customer, supplier, and employee modules",
    heading: "Manage Your Organization. Simplify Your Work. Achieve More.",
    description: "A powerful ERP workspace to streamline operations, improve productivity, and support smarter decisions.",
    imageFit: "object-contain"
  },
  {
    src: erpSystem,
    alt: "Illustration of connected ERP finance, sales, inventory, operations, and HR modules",
    heading: "Transform Your Organization",
    description: "Manage your entire organization with one intelligent ERP platform.",
    imageFit: "object-contain"
  },
  {
    src: operationsTeam,
    alt: "Operations team working in a connected warehouse and office",
    heading: "Connect Teams and Operations",
    description: "Bring people, inventory, and day-to-day workflows together.",
    imageFit: "object-cover"
  },
  {
    src: corporateOffice,
    alt: "Corporate office team collaborating with business technology",
    heading: "Make Workflows Visible",
    description: "Give every team a clearer view of work, progress, and priorities.",
    imageFit: "object-cover"
  },
  {
    src: businessTeam,
    alt: "Business team using digital tools in a modern workplace",
    heading: "Turn Insight into Action",
    description: "",
    imageFit: "object-contain",
    hideExploreLink: true
  },
  {
    src: corporateUseCase,
    alt: "Business team collaborating in a corporate office",
    heading: "Build a Smarter Business",
    description: "Support collaboration and growth with one connected platform.",
    imageFit: "object-contain"
  }
];

const loopedSlides = [
  galleryImages[galleryImages.length - 1],
  ...galleryImages,
  galleryImages[0]
];

const AUTOPLAY_DELAY = 5500;

export default function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(1);
  const [transitionEnabled, setTransitionEnabled] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const trackRef = useRef(null);
  const transitionLockRef = useRef(false);
  const pointerStartRef = useRef(null);
  const suppressClickRef = useRef(false);
  const wheelCooldownRef = useRef(null);
  const clickResetTimerRef = useRef(null);
  const resetFrameRef = useRef(null);
  const restoreFrameRef = useRef(null);
  const slideCount = galleryImages.length;
  const activeSlide = (activeIndex - 1 + slideCount) % slideCount;

  const moveBy = useCallback((step) => {
    if (transitionLockRef.current || !step) return;
    transitionLockRef.current = true;
    setTransitionEnabled(true);
    setActiveIndex((current) => current + step);
  }, []);

  const moveToSlide = useCallback((slideIndex) => {
    const currentSlide = (activeIndex - 1 + slideCount) % slideCount;
    let step = slideIndex - currentSlide;
    if (step > slideCount / 2) step -= slideCount;
    if (step < -slideCount / 2) step += slideCount;
    moveBy(step);
  }, [activeIndex, moveBy, slideCount]);

  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = (event) => setPrefersReducedMotion(event.matches);
    motionPreference.addEventListener("change", updateMotionPreference);
    return () => motionPreference.removeEventListener("change", updateMotionPreference);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || isHovered || isFocused || isInteracting) return undefined;
    const timer = window.setTimeout(() => moveBy(1), AUTOPLAY_DELAY);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isFocused, isHovered, isInteracting, moveBy, prefersReducedMotion]);

  useEffect(() => () => {
    if (wheelCooldownRef.current) window.clearTimeout(wheelCooldownRef.current);
    if (clickResetTimerRef.current) window.clearTimeout(clickResetTimerRef.current);
    if (resetFrameRef.current) window.cancelAnimationFrame(resetFrameRef.current);
    if (restoreFrameRef.current) window.cancelAnimationFrame(restoreFrameRef.current);
  }, []);

  function handleTransitionEnd(event) {
    if (event.target !== trackRef.current || event.propertyName !== "transform") return;

    if (activeIndex === 0 || activeIndex === slideCount + 1) {
      setTransitionEnabled(false);
      setActiveIndex(activeIndex === 0 ? slideCount : 1);
      resetFrameRef.current = window.requestAnimationFrame(() => {
        restoreFrameRef.current = window.requestAnimationFrame(() => {
          setTransitionEnabled(true);
          transitionLockRef.current = false;
        });
      });
      return;
    }

    transitionLockRef.current = false;
  }

  function handlePointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointerStartRef.current = { x: event.clientX, y: event.clientY };
    setIsInteracting(true);
  }

  function handlePointerMove(event) {
    const start = pointerStartRef.current;
    if (!start) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (!start.captured && Math.abs(deltaX) > 8 && Math.abs(deltaX) > Math.abs(deltaY)) {
      start.captured = true;
      if (event.pointerType !== "touch") {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      setIsDragging(true);
    }
  }

  function handlePointerUp(event) {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    setIsInteracting(false);
    setIsDragging(false);
    if (!start) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) < Math.abs(deltaY)) return;

    suppressClickRef.current = true;
    if (clickResetTimerRef.current) window.clearTimeout(clickResetTimerRef.current);
    clickResetTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 350);
    moveBy(deltaX < 0 ? 1 : -1);
  }

  function handlePointerCancel() {
    pointerStartRef.current = null;
    setIsInteracting(false);
    setIsDragging(false);
  }

  function handleClickCapture(event) {
    if (!suppressClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickRef.current = false;
    if (clickResetTimerRef.current) window.clearTimeout(clickResetTimerRef.current);
  }

  function handleWheel(event) {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || Math.abs(event.deltaX) < 8) return;
    if (wheelCooldownRef.current || transitionLockRef.current) return;

    moveBy(event.deltaX > 0 ? 1 : -1);
    wheelCooldownRef.current = window.setTimeout(() => {
      wheelCooldownRef.current = null;
    }, 650);
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      moveBy(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveBy(-1);
    }
  }

  function handleBlur(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
  }

  return (
    <section className="relative isolate overflow-hidden bg-slate-50 pb-5 pt-0 text-slate-900">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_80%_-10%,rgba(11,127,199,0.12),transparent),radial-gradient(40rem_28rem_at_0%_100%,rgba(72,180,228,0.1),transparent)]" />
      <div aria-hidden="true" className="hero-grid-pan absolute inset-0 -z-10 opacity-60 [background-image:linear-gradient(rgba(15,23,42,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.06)_1px,transparent_1px)] [background-size:44px_44px]" />

      <div className="relative w-full">
        <h1 className="sr-only">Manage your organization with Smart ERP</h1>
        <div
          className="relative"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div
            aria-label="Smart ERP homepage carousel"
            aria-roledescription="carousel"
            className={`relative h-[min(72vh,44rem)] min-h-[26rem] select-none overflow-hidden bg-slate-900 shadow-2xl shadow-slate-900/20 touch-pan-y sm:min-h-[32rem] lg:min-h-[34rem] ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
            onBlur={handleBlur}
            onFocus={() => setIsFocused(true)}
            onKeyDown={handleKeyDown}
            onPointerCancel={handlePointerCancel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onWheel={handleWheel}
            role="region"
            tabIndex={0}
          >
            <div
              aria-live="off"
              className={`flex h-full w-full ${transitionEnabled ? "transition-transform duration-700 ease-in-out" : ""}`}
              onTransitionEnd={handleTransitionEnd}
              ref={trackRef}
              style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
            >
              {loopedSlides.map((slide, index) => {
                const isActive = index === activeIndex;
                return (
                  <article
                    aria-hidden={!isActive}
                    aria-label={`${((index - 1 + slideCount) % slideCount) + 1} of ${slideCount}`}
                    aria-roledescription="slide"
                    className="group relative h-full w-full flex-none overflow-hidden"
                    inert={!isActive}
                    key={`${slide.heading}-${index}`}
                    role="group"
                  >
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 scale-110 bg-cover bg-center blur-2xl"
                      style={{ backgroundImage: `url("${slide.src}")` }}
                    />
                    <img
                      alt={slide.alt}
                      className={`absolute inset-0 h-full w-full ${slide.imageFit} ${isActive && !prefersReducedMotion ? "carousel-image-reveal" : ""} transition-transform duration-700 group-hover:scale-[1.03]`}
                      draggable="false"
                      loading={index < 3 ? "eager" : "lazy"}
                      src={slide.src}
                    />
                    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/40 to-slate-950/25" />
                    <div className="absolute inset-0 flex items-center justify-center px-6 py-10 text-center text-white sm:px-14">
                      <div className="max-w-4xl">
                        <h2
                          className={`text-3xl font-extrabold leading-tight tracking-tight drop-shadow sm:text-4xl lg:text-6xl ${isActive && !prefersReducedMotion ? "carousel-text-reveal" : ""}`}
                          style={{ animationDelay: "80ms" }}
                        >
                          {slide.heading}
                        </h2>
                        {slide.description && (
                          <p
                            className={`mx-auto mt-5 max-w-2xl text-base leading-7 text-white/95 drop-shadow sm:text-lg sm:leading-8 ${isActive && !prefersReducedMotion ? "carousel-text-reveal" : ""}`}
                            style={{ animationDelay: "180ms" }}
                          >
                            {slide.description}
                          </p>
                        )}
                        {!slide.hideExploreLink && (
                          <Link
                            className={`mt-7 inline-flex min-h-12 items-center justify-center rounded-lg bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-black/20 transition duration-200 hover:scale-105 hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-700 active:scale-95 ${isActive && !prefersReducedMotion ? "carousel-text-reveal" : ""}`}
                            onClickCapture={handleClickCapture}
                            style={{ animationDelay: "280ms" }}
                            to="/services"
                          >
                            Explore Smart ERP
                            <ChevronRight aria-hidden="true" className="ml-2 h-4 w-4" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <button
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/60 bg-white/90 text-slate-800 shadow-lg transition duration-200 hover:scale-110 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 sm:left-5 sm:h-12 sm:w-12"
            onClick={() => moveBy(-1)}
            type="button"
          >
            <ChevronLeft aria-hidden="true" className="h-6 w-6" />
          </button>
          <button
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/60 bg-white/90 text-slate-800 shadow-lg transition duration-200 hover:scale-110 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 sm:right-5 sm:h-12 sm:w-12"
            onClick={() => moveBy(1)}
            type="button"
          >
            <ChevronRight aria-hidden="true" className="h-6 w-6" />
          </button>
        </div>

        <div aria-label="Choose a carousel slide" className="mt-5 flex justify-center gap-2" role="group">
          {galleryImages.map((slide, index) => (
            <button
              aria-current={index === activeSlide ? "true" : undefined}
              aria-label={`Go to slide ${index + 1}: ${slide.heading}`}
              className={`h-2.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 ${index === activeSlide ? "w-8 bg-brand-600" : "w-2.5 bg-slate-300 hover:bg-slate-400"}`}
              key={slide.heading}
              onClick={() => moveToSlide(index)}
              type="button"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
