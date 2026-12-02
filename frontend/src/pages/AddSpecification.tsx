
import React from "react";
import Sidebar from "../components/ajoutproduit/Sidebar";
import Header from "../components/ajoutproduit/Header";
import Banner from "../components/ajoutproduit/Banner";
import SpecificationForm from "../components/ajoutSpecification/SpecificationForm";
import RightPanel from "../components/ajoutproduit/RightPanel";

const AddSpecification: React.FC = () => {
  return (
    <div className="mx-auto w-full min-h-screen bg-[#F4F5F8] px-6 sm:px-10 lg:px-20 pt-10 pb-16">
      <div className="flex justify-between md:gap-10">

        {/* Sidebar */}
        <div className="shrink-0">
          <Sidebar />
        </div>

        {/* Contenu principal */}
        <div className="w-full min-w-0">
          <Header />

          <Banner label="Ajouter une caractéristique" />

          <div className="flex flex-col lg:flex-row justify-between items-start gap-6 lg:gap-10 pt-8 pb-10">

            {/* Formulaire */}
            <SpecificationForm />

            {/* Panneau droit */}
            <RightPanel />

          </div>
        </div>
      </div>
    </div>
  );
};

export default AddSpecification;
