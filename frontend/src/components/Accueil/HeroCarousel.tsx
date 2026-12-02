import React, { useRef, useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence, useInView } from "framer-motion";
import { useTranslation } from "react-i18next";
import type { Variants } from "framer-motion";
// ℹ️ Keen Slider retiré — on utilise un crossfade maison
//    pour éviter le scroll horizontal brutal entre les slides.

// ✅ Slide 1 — Desk
import heroDeskLg from "../../assets/images/Plan de travail 8001_4500...jpg";
import heroDeskMd from "../../assets/images/Plan de travail 2048_1536..jpg";
import heroDeskMobile from "../../assets/images/Mobile3.png";

// ✅ Slide 2 — IT
import heroItLg from "../../assets/images/Plan de travail 8001_4500.jpg";
import heroItMd from "../../assets/images/Plan de travail 2048_1536...jpg";
import heroItMobile from "../../assets/images/Mobile2.png";

// ✅ Slide 3 — Tech
import heroTechLg from "../../assets/images/Plan de travail 8001_4500..jpg";
import heroTechMd from "../../assets/images/Plan de travail 2048_1536.jpg";
import heroTechMobile from "../../assets/images/mobil.jpg";

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

type SlideConfig = {
  title: string;
  description: string;
  image: string;
  tabletImage: string;
  mobileImage: string;
  titleClass?: string;
  descClass?: string;
  position?: React.CSSProperties["objectPosition"];
};

// ─────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────

const AUTOPLAY_INTERVAL = 5000;
const SLIDER_ID = "hero-main-carousel";

const SLIDES: SlideConfig[] = [
  {
    image: heroDeskLg,
    tabletImage: heroDeskMd,
    mobileImage: heroDeskMobile,
    title: "hero.slides.it.title",
    description: "hero.slides.it.desc",
    titleClass: "text-white",
    descClass: "text-white/90",
    position: "50% 50%",
  },
  {
    image: heroItLg,
    tabletImage: heroItMd,
    mobileImage: heroItMobile,
    title: "hero.slides.desk.title",
    description: "hero.slides.desk.desc",
    titleClass: "text-white",
    descClass: "text-white/90",
    position: "50% 50%",
  },
  {
    image: heroTechLg,
    tabletImage: heroTechMd,
    mobileImage: heroTechMobile,
    title: "hero.slides.tech.title",
    description: "hero.slides.tech.desc",
    titleClass: "text-white",
    descClass: "text-white/90",
    position: "50% 50%",
  },
];

// ─────────────────────────────────────────────
// Animation variants — définis hors du composant
// pour éviter la re-création à chaque render
// ─────────────────────────────────────────────

// Fondu simple synchronisé avec le crossfade de l'image — pas de déplacement y
const textVariants: Variants = {
  hidden: { opacity: 0, y: 28 },

  visible: (delay: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.7,
      delay,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
  }),
};

// ─────────────────────────────────────────────
// Sub-component : contenu textuel d'un slide
// Isolé pour éviter que le carousel entier
// re-render à chaque changement de slide
// ─────────────────────────────────────────────

interface SlideContentProps {
  slide: SlideConfig;
  index: number;
  isActive: boolean;
  isInView: boolean;
}

const SlideContent: React.FC<SlideContentProps> = React.memo(
  ({ slide, index, isActive, isInView }) => {
    const { t } = useTranslation();

    // Décalage vertical pour le slide 3 (identique à l'original)
    const positionClass =
      index === 2
        ? "top-[54%] -translate-y-1/2 sm:top-1/2"
        : "top-1/2 -translate-y-1/2";

    return (
      <div
        className={`
          absolute left-0 right-0 flex flex-col items-center text-center
          px-5 sm:px-8 md:px-12 ${positionClass}
        `}
      >
        {/*
          AnimatePresence sans mode="wait" : sortie et entrée se chevauchent
          → le texte s'efface pendant que le nouveau apparaît, comme l'image
        */}
        <AnimatePresence>
          {isActive && (
            <motion.h2
              key={`title-${index}`}
              custom={0.2}
              variants={textVariants}
              initial="hidden"
              animate={isInView ? "visible" : "hidden"}
              exit="exit"
              className={`
                font-extrabold leading-[1.08]
                text-2xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl
                max-w-[18ch] sm:max-w-3xl lg:max-w-5xl
                ${slide.titleClass ?? "text-white"}
              `}
            >
              {t(slide.title)}
            </motion.h2>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isActive && (
            <motion.p
              key={`desc-${index}`}
              custom={0.38}
              variants={textVariants}
              initial="hidden"
              animate={isInView ? "visible" : "hidden"}
              exit="exit"
              className={`
                font-semibold
                mt-3 sm:mt-4 md:mt-6
                text-sm sm:text-base md:text-lg lg:text-xl xl:text-2xl
                max-w-[28ch] sm:max-w-xl md:max-w-2xl lg:max-w-3xl
                ${slide.descClass ?? "text-white/90"}
              `}
            >
              {t(slide.description)}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

SlideContent.displayName = "SlideContent";

// ─────────────────────────────────────────────
// Sub-component : dot de navigation
// ─────────────────────────────────────────────

interface DotProps {
  index: number;
  isActive: boolean;
  total: number;
  onClick: (index: number) => void;
}

const Dot: React.FC<DotProps> = React.memo(({ index, isActive, total, onClick }) => {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={() => onClick(index)}
      aria-label={t("hero.goToSlide", { number: index + 1 })}
      role="tab"
      aria-selected={isActive}
      aria-controls={SLIDER_ID}
      aria-posinset={index + 1}
      aria-setsize={total}
      className={`
        relative h-[3px] rounded-full transition-all duration-500 ease-out
        focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2
        ${isActive ? "w-7 bg-white" : "w-2.5 bg-white/50 hover:bg-white/75"}
      `}
    />
  );
});

Dot.displayName = "Dot";

// ─────────────────────────────────────────────
// Composant principal — crossfade sans Keen Slider
// ─────────────────────────────────────────────

const HeroCarousel: React.FC = () => {
  const containerRef = useRef<HTMLElement | null>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-100px" });
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // ── Autoplay : avance au slide suivant en boucle
  useEffect(() => {
    if (!isInView || isPaused) return;

    const id = setInterval(
      () => setCurrentSlide((prev) => (prev + 1) % SLIDES.length),
      AUTOPLAY_INTERVAL
    );

    return () => clearInterval(id);
  }, [isInView, isPaused]);

  const goToSlide = useCallback((index: number) => setCurrentSlide(index), []);
  const handlePause = useCallback(() => setIsPaused(true), []);
  const handleResume = useCallback(() => setIsPaused(false), []);

  return (
    <section
      ref={containerRef}
      aria-label="Carrousel principal"
      aria-roledescription="carrousel"
      onMouseEnter={handlePause}
      onMouseLeave={handleResume}
      onFocusCapture={handlePause}
      onBlurCapture={handleResume}
      className="w-screen max-w-none relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw]"
    >
      {/*
        ── Conteneur de hauteur fixe.
           Chaque slide est en position absolute + opacity animée (crossfade).
           Zéro scroll horizontal.
      */}
      <div
        id={SLIDER_ID}
        className="
          relative w-screen max-w-none overflow-hidden
          h-[70vh] sm:h-[75vh] lg:h-[calc(100vh-140px)]
        "
        aria-live="polite"
        aria-atomic="false"
      >
        {SLIDES.map((slide, index) => {
          const isActive = index === currentSlide;

          return (
            <motion.div
              key={index}
              role="group"
              aria-roledescription="diapositive"
              aria-label={`${index + 1} sur ${SLIDES.length}`}
              aria-hidden={!isActive}
              // ── Crossfade : opacity + léger zoom Ken Burns sur l'image active
              initial={false}
              animate={{
                opacity: isActive ? 1 : 0,
                // Le slide inactif passe derrière pour éviter les clics parasites
                zIndex: isActive ? 1 : 0,
              }}
              transition={{ duration: 1.1, ease: "easeInOut" }}
              className="absolute inset-0"
            >
              {/* ── Image responsive avec effet Ken Burns sur le slide actif ── */}
              <motion.div
                className="w-full h-full"
                animate={{ scale: isActive ? 1.04 : 1 }}
                transition={{ duration: 6, ease: "easeOut" }}
              >
                <picture>
                  <source media="(max-width: 767px)" srcSet={slide.mobileImage} />
                  <source
                    media="(min-width: 768px) and (max-width: 1023px)"
                    srcSet={slide.tabletImage}
                  />
                  <source media="(min-width: 1024px)" srcSet={slide.image} />
                  <img
                    src={slide.image}
                    alt=""
                    width={1920}
                    height={1080}
                    loading={index === 0 ? "eager" : "lazy"}
                    fetchPriority={index === 0 ? "high" : "auto"}
                    decoding="async"
                    style={{ objectPosition: slide.position ?? "50% 50%" }}
                    className="w-full h-full object-cover"
                  />
                </picture>
              </motion.div>

              {/* ── Overlay sombre ── */}
              <div className="absolute inset-0 bg-black/20" aria-hidden="true" />

              {/* ── Texte animé ── */}
              <SlideContent
                slide={slide}
                index={index}
                isActive={isActive}
                isInView={isInView}
              />
            </motion.div>
          );
        })}

        {/* ── Dots de navigation ── */}
        <div
          className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2 z-10"
          role="tablist"
          aria-label="Navigation du carrousel"
        >
          {SLIDES.map((_, idx) => (
            <Dot
              key={idx}
              index={idx}
              isActive={idx === currentSlide}
              total={SLIDES.length}
              onClick={goToSlide}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroCarousel;
