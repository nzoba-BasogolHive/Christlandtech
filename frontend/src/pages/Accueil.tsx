
import React from "react";
import Footer from "../components/Footer";
import Sponsor from "../components/Accueil/Sponsor";
import HeroCarousel from "../components/Accueil/HeroCarousel";
import ContactSection from "../components/Accueil/ContactSection";
import ServiceSection from "../components/Accueil/ServiceSection";
import CategoriesCarousel from "../components/Accueil/CategoriesCarousel";
import Nouveautes from "../components/Accueil/Nouveautes";

// petit helper local


const Accueil: React.FC = () => {

  return (
    <>  
<div className="space-y-10 md:space-y-14 lg:space-y-20">
  <section className="mx-auto w-full max-w-screen-2xl px-6 sm:px-8 lg:px-10">
    <HeroCarousel />
  </section>
  <section className="mx-auto w-full max-w-screen-2xl px-6 sm:px-8 lg:px-10">
    <CategoriesCarousel />
  </section>
</div>
      <Sponsor />
      <Nouveautes />
      <ServiceSection />
      <ContactSection id="contact" />
      <Footer />
    </>
  );
};

export default Accueil;
