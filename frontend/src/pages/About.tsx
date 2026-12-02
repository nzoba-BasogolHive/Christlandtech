
import React from "react";
import Footer from "../components/Footer";
import HeroAbout from "../components/Apropos/HeroAbout";
import ContactSection from "../components/Accueil/ContactSection";
import OrgChart from "../components/Apropos/OrgChart ";
import StatsSection from "../components/Apropos/StatsSection";



const About: React.FC = () => {
  
  return (
    <div>
      <HeroAbout />
      <OrgChart />
      <StatsSection />
      <ContactSection id="contact" />
      <Footer />
   
    </div>
  );
};

export default About;
