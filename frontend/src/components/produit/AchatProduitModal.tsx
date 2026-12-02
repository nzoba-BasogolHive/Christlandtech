import * as React from "react";
import { createPortal } from "react-dom";
import { MdClose } from "react-icons/md";
import AchatProduit from "../ajoutproduit/AchatProduit";
import type { ProduitMini } from "../../pages/Produits";

type Props = {
  open: boolean;
  produit: ProduitMini;
  onClose: () => void;
};

const AchatProduitModal: React.FC<Props> = ({ open, produit, onClose }) => {
  React.useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999]">
      <button
        type="button"
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
        aria-label="Fermer la fenêtre de commande"
      />

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-2 sm:p-6">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="achat-produit-title"
          className="pointer-events-auto relative w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/10"
        >
          <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wider text-gray-500">COMMANDE</p>
              {/* <h2
                id="achat-produit-title"
                className="truncate text-base font-extrabold text-gray-900 sm:text-lg"
              >
                Achat de produit
              </h2>
              <p className="truncate text-sm text-gray-600">
                {produit.nom} {produit.ref ? `• ${produit.ref}` : ""}
              </p> */}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              aria-label="Fermer"
            >
              <MdClose className="h-6 w-6" />
            </button>
          </div>

          <div className="max-h-[min(80vh,850px)] overflow-y-auto overscroll-contain">
            <AchatProduit produit={produit} onClose={onClose} compact />
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default AchatProduitModal;
