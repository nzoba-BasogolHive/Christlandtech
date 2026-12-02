import React, { useRef, useState, useEffect } from "react";
import { useKeenSlider } from "keen-slider/react";
import "keen-slider/keen-slider.min.css";
import { motion, useInView } from "framer-motion";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  useTopCategories1,
  type ApiCategory,
  media,
} from "../../hooks/useFetchQuery";
import GlobalLoader from "../GlobalLoader";

const FALLBACK_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  <defs>
    <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stop-color="#e5e7eb"/>
      <stop offset="100%" stop-color="#f3f4f6"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <g fill="#9ca3af" text-anchor="middle" font-family="Arial, Helvetica, sans-serif">
    <circle cx="128" cy="96" r="36" fill="#d1d5db"/>
    <rect x="64" y="150" width="128" height="18" rx="9" fill="#d1d5db"/>
  </g>
</svg>`);

const CategoriesCarousel: React.FC = () => {
  const { t } = useTranslation();

  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => {
      if (typeof window !== "undefined") {
        setIsMobile(window.innerWidth < 640);
      }
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const { data: cats, loading, error } = useTopCategories1();
  const items: ApiCategory[] = cats ?? [];

  const [currentSlide, setCurrentSlide] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [maxSlide, setMaxSlide] = useState(0);

  const [sliderRef, instanceRef] = useKeenSlider<HTMLDivElement>({
    loop: false,
    slides: { perView: 2, spacing: 16 },
    breakpoints: {
      "(max-width: 379px)": { slides: { perView: 1, spacing: 12 } },
      "(min-width: 640px)": { slides: { perView: 3, spacing: 16 } },
      "(min-width: 900px)": { slides: { perView: 4, spacing: 18 } },
      "(min-width: 1200px)": { slides: { perView: 5, spacing: 20 } },
    },
    created(slider) {
      setLoaded(true);
      setCurrentSlide(slider.track.details?.rel ?? 0);
      setMaxSlide(slider.track.details?.maxIdx ?? 0);
    },
    updated(slider) {
      setCurrentSlide(slider.track.details?.rel ?? 0);
      setMaxSlide(slider.track.details?.maxIdx ?? 0);
    },
    slideChanged(slider) {
      setCurrentSlide(slider.track.details?.rel ?? 0);
      setMaxSlide(slider.track.details?.maxIdx ?? 0);
    },
  });

  useEffect(() => {
    if (!loading && items.length > 0) instanceRef.current?.update();
  }, [loading, items.length, instanceRef]);

  const sectionRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { once: true, margin: "-80px" });

  const cardVariants = {
    hidden: { opacity: 0, y: 12 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: Math.min(i, 5) * 0.08, duration: 0.45 },
    }),
  };

  const canPrev = loaded ? currentSlide > 0 : false;
  const canNext = loaded
    ? currentSlide < maxSlide
    : false;

  return (
    <section
      className="bg-white py-8"
      aria-labelledby="categories-carousel-title"
      role="region"
    >
      <div ref={sectionRef} className="mx-auto w-full max-w-screen-2xl px-4 sm:px-6 lg:px-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.4 }}
          className="mb-6 flex items-center justify-between gap-3"
        >
          <h2
            id="categories-carousel-title"
            className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-gray-900"
          >
            {t("categorie")}
          </h2>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => instanceRef.current?.prev()}
              disabled={!canPrev}
              className={[
                "flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00A8E8]",
                canPrev ? "hover:bg-[#00A8E8] hover:text-white hover:border-[#00A8E8]" : "opacity-40 cursor-not-allowed",
              ].join(" ")}
              aria-label="Afficher les catégories précédentes"
            >
              <FaArrowLeft aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => instanceRef.current?.next()}
              disabled={!canNext}
              className={[
                "flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00A8E8]",
                canNext ? "hover:bg-[#00A8E8] hover:text-white hover:border-[#00A8E8]" : "opacity-40 cursor-not-allowed",
              ].join(" ")}
              aria-label="Afficher les catégories suivantes"
            >
              <FaArrowRight aria-hidden="true" />
            </button>
          </div>
        </motion.div>

        {error && (
          <p className="mb-4 text-red-600" role="status">
            {error}
          </p>
        )}

        {loading && items.length === 0 && (
          <div className="py-10 flex items-center justify-center">
            <GlobalLoader />
          </div>
        )}

        {!loading && items.length > 0 && (
          <div className="pb-10 pt-4">
            <div className="relative min-w-0">
              <div
                ref={sliderRef}
                className="keen-slider !overflow-hidden"
                aria-live="polite"
                aria-roledescription="carrousel de catégories"
              >
                {items.map((cat, i) => {
                  const rawImage = cat.image_url || (cat as any).image || "";
                  const imgSrc = rawImage ? media(rawImage) : FALLBACK_SVG;

                  const eagerLimit = isMobile ? 2 : 1;
                  const shouldEagerLoad = i < eagerLimit;

                  return (
                    <div
                      key={cat.id}
                      className="keen-slider__slide !overflow-visible px-3 pt-6 pb-8"
                      role="group"
                      aria-label={`${cat.nom}`}
                    >
                      <motion.div
                        custom={i}
                        variants={cardVariants}
                        initial="hidden"
                        animate={isInView ? "visible" : "hidden"}
                        whileHover={{ y: -5 }}
                        whileTap={{ scale: 0.98 }}
                        className="h-full"
                      >
                      <Link
                        to={`/produits/${encodeURIComponent(String(cat.slug ?? ""))}`}
                        className="group relative flex h-full min-h-[230px] w-full min-w-0 flex-col items-center justify-center gap-4 rounded-2xl border border-gray-200 bg-white px-3 py-5 text-center shadow-sm transition-[border-color,box-shadow,background-color] duration-300 hover:border-[#00A8E8] hover:bg-sky-50/40 hover:shadow-[0_8px_14px_rgba(0,95,130,0.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A8E8] sm:min-h-[250px] sm:px-4"
                      >
                        <div className="relative aspect-square w-full max-w-[120px] shrink-0 overflow-hidden rounded-xl border border-gray-100 bg-gray-50 sm:max-w-[135px] lg:max-w-[152px]">
                          <img
                            src={imgSrc}
                            alt={cat.nom}
                            className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                            loading={shouldEagerLoad ? "eager" : "lazy"}
                            width={300}
                            height={300}
                            decoding="async"
                            onError={(e) => {
                              if (e.currentTarget.getAttribute("src") !== FALLBACK_SVG) {
                                e.currentTarget.src = FALLBACK_SVG;
                              }
                            }}
                          />
                        </div>
                        <div className="flex min-h-[48px] w-full min-w-0 items-center justify-center">
                          <p title={cat.nom} className="max-w-[13rem] break-words text-center text-sm font-semibold leading-snug text-gray-900 transition-colors duration-300 group-hover:text-[#008db9] lg:text-base">
                            {cat.nom}
                          </p>
                        </div>
                        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/2 h-[3px] w-0 -translate-x-1/2 rounded-t-full bg-[#00A8E8] opacity-0 transition-all duration-300 group-hover:w-12 group-hover:opacity-100" />
                      </Link>
                      </motion.div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {!loading && !error && items.length === 0 && (
          <p className="text-gray-500" role="status">
            {t("categorie.empty") || "Aucune catégorie disponible pour le moment."}
          </p>
        )}
      </div>
    </section>
  );
};

export default CategoriesCarousel;