
import React from "react";
import Footer from "../components/Footer";
import AssistanceHero from "../components/Assistance/AssistanceHero";
import PostsSection from "../components/Assistance/PostsSection";
import ContactSection from "../components/Accueil/ContactSection";


const Assistance: React.FC = () => {
  

  return (
    <div>
      <AssistanceHero />
      <PostsSection />
      <ContactSection id="contact" />
      <Footer />
    </div>
  );
};

export default Assistance;
