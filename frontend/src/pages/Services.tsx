
import React from "react";
import Footer from "../components/Footer";
import ServiceIntro from "../components/Services/ServiceIntro";
import ServicesBloc from "../components/Services/ServicesBloc";
import ServicesExtra from "../components/Services/ServicesExtra";
import ContactSection from "../components/Accueil/ContactSection";


const Services: React.FC = () => {
  React.useEffect(() => {
  
  }, []);

  return (
    <div>
      <ServiceIntro />
      <ServicesBloc />
      <ServicesExtra />
      <ContactSection id="contact" />
      <Footer />
    </div>
  );
};

export default Services;
