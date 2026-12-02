import React from "react";
import Footer from "../components/Footer";
import Presentation from "../components/produit/Presentation";
import ContactSection from "../components/Accueil/ContactSection";
import AchatProduitModal from "../components/produit/AchatProduitModal";

export type ProduitMini = {
  id: number;
  slug: string;
  nom: string;
  ref?: string;
  image?: string;
};

const Produits: React.FC = () => {
  const [selectedProduct, setSelectedProduct] =
    React.useState<ProduitMini | null>(null);

  const handleOrder = (produit: ProduitMini) => {
    // Le modal s'ouvre sur la page actuelle ; ne pas naviguer vers une autre route.
    setSelectedProduct(produit);
  };

  const handleCloseOrderModal = () => setSelectedProduct(null);

  return (
    <main className="pt-1 md:pt-10">
      <Presentation onOrder={handleOrder} />

      {selectedProduct !== null && (
        <AchatProduitModal
          open={true}
          produit={selectedProduct}
          onClose={handleCloseOrderModal}
        />
      )}

      <ContactSection id="contact" />
      <Footer />
    </main>
  );
};

export default Produits;
