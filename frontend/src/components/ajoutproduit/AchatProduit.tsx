
import * as React from "react";
import { FiChevronLeft, FiChevronRight, FiChevronDown } from "react-icons/fi";
import { MdOutlineWhatsapp } from "react-icons/md";
import { FaTelegramPlane } from "react-icons/fa";
import { SiSignal } from "react-icons/si";
import { useTranslation } from "react-i18next";
import ReactCountryFlag from "react-country-flag";
// @ts-ignore : la lib n'a pas de types, on ignore juste l'erreur TS
import { allCountries } from "country-telephone-data";

import { useFetchQuery, api, type ApiProduct } from "../../hooks/useFetchQuery";

import logo from "../../assets/images/logo.webp";
import ordi from "../../assets/images/achat/779c4768-1ab0-4692-92a5-718c01baf4f8.jfif";
import cana from "../../assets/images/achat/0cbf9c9c-7cfd-4c3d-ae29-e2b2b0471cfe.jfif";

const WHATSAPP_DEFAULT_PHONE = "+237691554641";
const TELEGRAM_USERNAME = "Val237"; // ton compte service client, sans @
// const SIGNAL_NUMBER = "+237691554641"; // si tu veux un numéro Signal fixe

const FALLBACK_IMG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='600'%3E%3Crect width='100%25' height='100%25' fill='%23f3f4f6'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%239ca3af' font-family='Arial' font-size='16'%3EImage indisponible%3C/text%3E%3C/svg%3E";

type CanalContact = "whatsapp" | "signal" | "telegram";

type CountryOption = {
  code: string; // "CM", "FR", ...
  name: string;
  dial: string; // "+237"
};

// la forme réelle des objets de la lib
type RawCountry = {
  name: string;
  iso2: string;
  dialCode: string;
};

const COUNTRY_OPTIONS: CountryOption[] = (allCountries as RawCountry[])
  .map((c) => ({
    name: c.name,
    code: c.iso2.toUpperCase(),
    dial: `+${c.dialCode}`,
  }))
  .filter((c) => c.name && c.code && c.dial);

// Type minimal du produit utilisé par le bouton Commander
export type ProduitMini = {
  id: number;
  slug: string;
  nom: string;
  ref?: string;
  image?: string;
  prix_from?: ApiProduct["prix_from"];
  old_price_from?: ApiProduct["old_price_from"];
  promo_now?: ApiProduct["promo_now"];
};

type Props = {
  produit?: ProduitMini | null;
  productId?: number;
  productSlug?: string;
  refEl?: React.RefObject<HTMLDivElement | null>;
  onClose?: () => void; // 🔹 appelé après envoi pour fermer le modal
  compact?: boolean; // ✅ AJOUT (mode modal / compact)
};

const getPrimaryImage = (p?: ApiProduct | null): string | undefined => {
  if (!p?.images?.length) return undefined;
  const primary = p.images.find((im) => im.principale) ?? p.images[0];
  return primary?.url || undefined;
};

const toMini = (p: ApiProduct): ProduitMini => ({
  id: p.id,
  slug: p.slug,
  nom: p.nom,
  ref: p.slug?.toUpperCase(),
  image: getPrimaryImage(p),
  prix_from: p.prix_from,
  old_price_from: p.old_price_from,
  promo_now: p.promo_now,
});

// Galerie commune au modal de commande et à la page produit.
// Les flèches et les miniatures permettent de parcourir TOUTES les photos.
type ProductGalleryProps = {
  images: string[];
  productName: string;
  selectedIndex: number;
  onSelect: (index: number) => void;
  compact?: boolean;
};

const ProductGallery: React.FC<ProductGalleryProps> = ({
  images,
  productName,
  selectedIndex,
  onSelect,
  compact = false,
}) => {
  const pictures = images.length ? images : [FALLBACK_IMG];
  const current = Math.min(Math.max(selectedIndex, 0), pictures.length - 1);
  const multiple = pictures.length > 1;

  const move = (step: number) => {
    onSelect((current + step + pictures.length) % pictures.length);
  };

  return (
    <div className="w-full min-w-0">
      <div
        className={`relative overflow-hidden rounded-xl border border-gray-200 bg-white ${
          compact ? "h-44 sm:h-48" : "aspect-[4/3]"
        }`}
      >
        <img
          key={pictures[current]}
          src={pictures[current]}
          alt={`${productName} - photo ${current + 1}`}
          loading="lazy"
          className="h-full w-full object-contain p-3"
          onError={(event) => {
            if (event.currentTarget.src !== FALLBACK_IMG) {
              event.currentTarget.src = FALLBACK_IMG;
            }
          }}
        />
        {multiple && (
          <>
            <button
              type="button"
              onClick={() => move(-1)}
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full border border-gray-200 bg-white/95 p-2 text-gray-800 shadow-sm hover:bg-sky-50"
              aria-label="Photo précédente"
            >
              <FiChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full border border-gray-200 bg-white/95 p-2 text-gray-800 shadow-sm hover:bg-sky-50"
              aria-label="Photo suivante"
            >
              <FiChevronRight size={18} />
            </button>
            <span className="absolute bottom-2 right-2 rounded-full bg-gray-900/70 px-2.5 py-1 text-[11px] font-medium text-white">
              {current + 1} / {pictures.length}
            </span>
          </>
        )}
      </div>

      {multiple && (
        <div
          className="mt-2 flex max-w-full gap-2 overflow-x-auto pb-2"
          role="group"
          aria-label="Toutes les photos du produit - défilement horizontal"
        >
          {pictures.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => onSelect(index)}
              aria-label={`Afficher la photo ${index + 1} sur ${pictures.length}`}
              aria-pressed={index === current}
              className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 bg-white p-1 transition-colors ${
                index === current
                  ? "border-[#00A8E8]"
                  : "border-gray-200 hover:border-sky-300"
              }`}
            >
              <img
                src={image}
                alt=""
                loading="lazy"
                className="h-full w-full object-contain"
                onError={(event) => {
                  if (event.currentTarget.src !== FALLBACK_IMG) {
                    event.currentTarget.src = FALLBACK_IMG;
                  }
                }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const AchatProduit: React.FC<Props> = ({
  produit,
  productId,
  productSlug,
  refEl,
  onClose,
  compact,
}) => {
  const { t } = useTranslation();

  // 🔑 IDs accessibles pour les champs de formulaire
  const typeId = React.useId();
  const qteId = React.useId();
  const nomId = React.useId();
  const telId = React.useId();
  const countrySearchId = React.useId();

  // Important : même en mode modal, `produit` est généralement une fiche
  // miniature. Il faut charger les informations détaillées depuis Django.
  const slugPourDetail = productSlug || produit?.slug || "";
  const idPourDetail = productId || produit?.id;
  const detailPath = React.useMemo(() => {
    if (slugPourDetail) {
      return `/api/catalog/products/${encodeURIComponent(slugPourDetail)}/`;
    }
    if (idPourDetail) return `/api/catalog/products/${idPourDetail}/`;
    return "";
  }, [slugPourDetail, idPourDetail]);
  const shouldFetch = Boolean(detailPath);
  const [activeImageIndex, setActiveImageIndex] = React.useState(0);
  React.useEffect(() => {
    setActiveImageIndex(0);
  }, [idPourDetail, slugPourDetail]);

  // Chargement du produit
  const {
    data: fetched,
    loading: loadingProduct,
    error: productError,
  } = useFetchQuery<ApiProduct>(api(detailPath), {
    enabled: shouldFetch && !!detailPath,
    keepPreviousData: false,
  });

  React.useEffect(() => {
    if (productError && import.meta.env.DEV) {
      console.warn("[AchatProduit] Échec du détail", detailPath, productError);
    }
  }, [productError, detailPath]);

  const mini: ProduitMini | null = React.useMemo(() => {
    if (produit) return produit;
    if (fetched) return toMini(fetched);
    return null;
  }, [produit, fetched]);

  // Réunit les données partielles de la liste et les données de détail.
  // Le détail est prioritaire lorsqu'il est disponible.
  const detail = React.useMemo<Record<string, unknown>>(() => ({
    ...((produit || {}) as unknown as Record<string, unknown>),
    ...((fetched || {}) as unknown as Record<string, unknown>),
  }), [produit, fetched]);

  const asRecord = (value: unknown): Record<string, unknown> =>
    value !== null && typeof value === "object" && !Array.isArray(value)
      ? value as Record<string, unknown>
      : {};

  const pick = (source: unknown, ...keys: string[]): unknown => {
    const obj = asRecord(source);
    for (const key of keys) {
      const value = obj[key];
      if (value !== null && value !== undefined && value !== "") return value;
    }
    return undefined;
  };

  const stringify = (value: unknown): string => {
    if (value == null || value === "") return "";
    if (typeof value === "boolean") return value ? "Oui" : "Non";
    if (typeof value === "string" || typeof value === "number") return String(value);
    if (Array.isArray(value)) return value.map(stringify).filter(Boolean).join(", ");
    return stringify(pick(value, "nom", "label", "valeur", "value"));
  };

  // Aucun texte de remplacement ne doit apparaître pour les valeurs absentes.
  const show = (value: unknown): string => stringify(value);

  const withUnit = (value: unknown, unit: string): string | undefined =>
    value === undefined || value === null || value === ""
      ? undefined
      : `${stringify(value)} ${unit}`;

  const normalizeCode = (value: string): string =>
    value.toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");

  // Les spécifications viennent des données du produit renvoyées par Django.
  // On n'impose pas la même liste de champs à toutes les catégories.
  type SpecItem = { code: string; label: string; value: unknown; unit: string };

  const isUsable = (value: unknown): boolean => {
    const text = stringify(value).trim();
    return !!text && !["undefined", "null", "non renseigné", "n/a", "—", "-"].includes(text.toLowerCase());
  };

  const readSpecs = (source: unknown): SpecItem[] => {
    if (!Array.isArray(source)) return [];

    return source.flatMap((item): SpecItem[] => {
      const raw = asRecord(item);
      const attribut = asRecord(raw.attribut);
      const code = stringify(
        pick(raw, "code", "slug") ?? pick(attribut, "code", "slug")
      );
      const label = stringify(
        pick(raw, "libelle", "label") ?? pick(attribut, "libelle", "nom") ?? code
      );
      const value = pick(raw, "value", "valeur", "valeur_text", "valeur_int", "valeur_dec", "valeur_choice");

      if (!code || !isUsable(value)) return [];

      return [{
        code: normalizeCode(code),
        label: label || code,
        value,
        unit: stringify(pick(raw, "unite", "unit") ?? pick(attribut, "unite")),
      }];
    });
  };

  const variants = Array.isArray(detail.variantes) ? detail.variantes : [];
  const firstVariant = variants[0];

  // Une variante n'est affichée dans la fiche générale que si elle est
  // unique ou si TOUTES les variantes possèdent la même valeur.
  // Cela évite d'annoncer arbitrairement la RAM, la couleur ou le stockage
  // de la première variante quand le client peut en acheter une autre.
  const variantSpecLists = variants.map((v) => readSpecs(pick(v, "specs")));
  let sharedVariantSpecs: SpecItem[] = [];

  if (variants.length === 1) {
    sharedVariantSpecs = variantSpecLists[0].length
      ? variantSpecLists[0]
      : readSpecs(pick(detail, "specs_variante"));
  } else if (variants.length > 1 && variantSpecLists.every((list) => list.length > 0)) {
    sharedVariantSpecs = variantSpecLists[0].filter((candidate) =>
      variantSpecLists.slice(1).every((list) =>
        list.some((item) =>
          item.code === candidate.code &&
          stringify(item.value).trim() === stringify(candidate.value).trim() &&
          item.unit === candidate.unit
        )
      )
    );
  }

  const specsByCode = new Map<string, SpecItem>();
  for (const item of readSpecs(
    pick(detail, "specs_produit", "attributs", "caracteristiques")
  )) {
    specsByCode.set(item.code, item);
  }
  for (const item of sharedVariantSpecs) {
    specsByCode.set(item.code, item);
  }

  // Les attributs internes ne doivent jamais apparaître sur une fiche publique.
  const excludedCodes = new Set(["prix_achat", "cout_achat", "prix_promo", "nom_variante", "prix_vente", "prix_normal", "prix_promotionnel", "prix_from", "price", "prix"]);

  const technicalFields: Array<[string, string]> = Array.from(specsByCode.values())
    .filter((item) => !excludedCodes.has(item.code))
    .map((item): [string, string] => {
      const rawValue = stringify(item.value).trim();
      const hasUnit = item.unit && rawValue.toLowerCase().endsWith(` ${item.unit.toLowerCase()}`);
      const value = item.unit && !hasUnit ? `${rawValue} ${item.unit}` : rawValue;
      return [item.label, value];
    })
    .filter(([label, value]) => Boolean(label.trim()) && isUsable(value));

  // Prix publics uniquement : ne jamais afficher le coût d'achat fournisseur.
  const readPrice = (value: unknown): number | undefined => {
    if (typeof value !== "number" && typeof value !== "string") return undefined;
    if (typeof value === "string" && !value.trim()) return undefined;
    const amount = Number(value);
    return Number.isFinite(amount) && amount >= 0 ? amount : undefined;
  };

  const formattedPrice = (value: number): string =>
    `${value.toLocaleString("fr-FR")} FCFA`;

  // Le catalogue fournit déjà le prix effectif et le statut de promotion.
  // Garder les trois champs d'une même réponse, sans mélanger les variantes.
  const priceSource = readPrice(fetched?.prix_from) !== undefined
    ? fetched
    : produit;
  const displayPrice = readPrice(priceSource?.prix_from);
  const normalPrice = readPrice(priceSource?.old_price_from);
  const hasDiscount = priceSource?.promo_now === true &&
    displayPrice !== undefined && normalPrice !== undefined &&
    normalPrice > displayPrice;

  const renderProductPrice = () => displayPrice === undefined ? null : (
    <div className="mt-3 border-t border-gray-100 pt-3" aria-label="Prix du produit">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-gray-500">
          {hasDiscount ? "Prix promotionnel" : "Prix de vente"}
        </span>
        {hasDiscount && (
          <span className="rounded-md bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700">PROMO</span>
        )}
      </div>
      <p className={`mt-1 break-words text-xl font-extrabold sm:text-2xl ${hasDiscount ? "text-red-600" : "text-gray-900"}`}>
        {formattedPrice(displayPrice)}
      </p>
      {hasDiscount && normalPrice !== undefined && (
        <p className="mt-1 text-sm text-gray-500">
          <span className="mr-2">Ancien prix :</span>
          <del>{formattedPrice(normalPrice)}</del>
        </p>
      )}
    </div>
  );

  const stock = pick(detail, "stock") ?? pick(firstVariant, "stock");
  const stockNum = stock === undefined ? NaN : Number(stock);
  const available = pick(detail, "disponibilite") ?? (
    Number.isFinite(stockNum)
      ? (stockNum > 0 ? "En stock" : "Rupture de stock")
      : undefined
  );

  // La valeur affichée sous « Modèle / Référence » vient UNIQUEMENT
  // de la description courte renseignée dans le dashboard.
  const modeleReference = pick(detail, "description_courte");

  // Les informations générales ne s'affichent que lorsqu'elles existent.
  // Les champs techniques spécifiques sont construits dynamiquement ci-dessus.
  const identificationFields: Array<[string, unknown]> = ([
    ["Marque", pick(detail, "marque")],
    ["Modèle / Référence", modeleReference],
    ["Catégorie", pick(detail, "categorie", "category")],
    ["État", pick(detail, "etat", "state")],
    ["Garantie", withUnit(pick(detail, "garantie_mois"), "mois") ?? pick(detail, "garantie")],
    ["Disponibilité", available],
    ["Dimensions", pick(detail, "dimensions")],
    ["Poids", withUnit(pick(detail, "poids_grammes"), "g") ?? pick(detail, "poids")],
  ] as Array<[string, unknown]>).filter(([, value]) => isUsable(value));

  const description = pick(detail, "description_long", "description_longue", "description");

  const isModal = !!onClose; // si onClose existe, on est dans le modal
  const isCompact = !!compact || isModal; // ✅ mode compact auto en modal

  // ------- État formulaire -------
  const [typeDemande, setTypeDemande] = React.useState("Devis");
  const [qte, setQte] = React.useState("");
  const [nom, setNom] = React.useState("");

  // téléphone : pays + numéro local
  const [country, setCountry] = React.useState<CountryOption>(
    COUNTRY_OPTIONS.find((c) => c.code === "CM") || COUNTRY_OPTIONS[0]
  );
  const [countryOpen, setCountryOpen] = React.useState(false);
  const [countrySearch, setCountrySearch] = React.useState("");
  const [telLocal, setTelLocal] = React.useState("");

  const [canal, setCanal] = React.useState<CanalContact>("whatsapp");
  const [submitting, setSubmitting] = React.useState(false);

  const filteredCountries = React.useMemo(() => {
    const term = countrySearch.trim().toLowerCase();
    if (!term) return COUNTRY_OPTIONS;
    return COUNTRY_OPTIONS.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.dial.replace("+", "").includes(term)
    );
  }, [countrySearch]);

  // ------- Promo (slide vertical auto) -------
  const PROMOS = React.useMemo(
    () => [
      cana,
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?q=80&w=1060&auto=format&fit=crop",
      ordi,
    ],
    []
  );

  const [promoIndex, setPromoIndex] = React.useState(0);
  const AUTO_MS = 3500;
  const timerRef = React.useRef<number | null>(null);

  const startAuto = React.useCallback(() => {
    if (timerRef.current) return;
    timerRef.current = window.setInterval(() => {
      setPromoIndex((i) => (i + 1) % PROMOS.length);
    }, AUTO_MS);
  }, [PROMOS.length]);

  const stopAuto = React.useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    if (isCompact) return; // ✅ pas de promo auto en compact
    startAuto();
    return stopAuto;
  }, [startAuto, stopAuto, isCompact]);

  React.useEffect(() => {
    if (isCompact) return;
    const onVis = () => (document.hidden ? stopAuto() : startAuto());
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [startAuto, stopAuto, isCompact]);

  // ------- Messageries externes -------
  const ensureRecipientPhone = (): string | null => {
    const p = WHATSAPP_DEFAULT_PHONE.replace(/\D/g, "");
    if (p.length < 7 || p.length > 15) {
      alert(
        "Numéro WhatsApp invalide. Utilisez le format international, sans + ni espaces."
      );
      return null;
    }
    return p;
  };

  const openChatChannel = (channel: CanalContact, fullMsg: string) => {
    const encoded = encodeURIComponent(fullMsg);

    if (channel === "whatsapp") {
      const recipient = ensureRecipientPhone();
      if (!recipient) return;
      window.open(`https://wa.me/${recipient}?text=${encoded}`, "_blank");
      return;
    }

    if (channel === "telegram") {
      window.open(`https://t.me/${TELEGRAM_USERNAME}?text=${encoded}`, "_blank");
      return;
    }

    // if (channel === "signal") {
    //   const openSignal = () => {
    //     window.open(`https://signal.me/#p/${SIGNAL_NUMBER}`, "_blank");
    //   };

    //   if (navigator.clipboard && window.isSecureContext) {
    //     navigator.clipboard
    //       .writeText(fullMsg)
    //       .then(() => {
    //         openSignal();
    //         alert(
    //           "Signal va s'ouvrir.\nLe message a été copié, il vous suffit de le coller dans la conversation et de l'envoyer."
    //         );
    //       })
    //       .catch(() => {
    //         window.prompt("Copiez ce message puis collez-le dans Signal :", fullMsg);
    //         openSignal();
    //       });
    //   } else {
    //     window.prompt("Copiez ce message puis collez-le dans Signal :", fullMsg);
    //     openSignal();
    //   }
    //   return;
    // }
  };

  const baseBtnClasses =
    "flex w-full max-w-[360px] sm:max-w-[420px] md:max-w-[480px] lg:max-w-[520px] mx-auto items-center justify-center gap-2 rounded-xl border px-4 py-3.5 text-[15px] font-semibold transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed";

  const channelBtnClasses: Record<CanalContact, string> = {
    whatsapp: "bg-[#25D366] hover:bg-[#1ebe57] text-white border-[#25D366]",
    signal: "bg-[#3a76f0] hover:bg-[#275ccd] text-white border-[#3a76f0]",
    telegram: "bg-[#229ED9] hover:bg-[#1b86b8] text-white border-[#229ED9]",
  };

  const renderSubmitIcon = () => {
    if (submitting) return null;
    switch (canal) {
      case "whatsapp":
        return <MdOutlineWhatsapp className="h-5 w-5" />;
      case "signal":
        return <SiSignal className="h-5 w-5" />;
      case "telegram":
        return <FaTelegramPlane className="h-5 w-5" />;
      default:
        return null;
    }
  };

  const renderSubmitLabel = () => {
    if (submitting) return t("form.sending") || "Envoi…";
    switch (canal) {
      case "whatsapp":
        return t("form.button.whatsapp") || "Envoyer via WhatsApp";
      case "signal":
        return t("form.button.signal") || "Ouvrir Signal";
      case "telegram":
        return t("form.button.telegram") || "Envoyer via Telegram";
      default:
        return t("com.sen") || "Envoyer";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mini) return;

    if (!qte.trim() || !nom.trim() || !telLocal.trim()) {
      alert("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    const fullTel = `${country.dial} ${telLocal}`.trim();

    const fullMsg = `Bonjour, je suis intéressé par le produit : ${mini.nom} (${mini.ref ?? "—"})
Type de demande : ${typeDemande}
Quantité : ${qte || "—"}
Nom & Prénom : ${nom || "—"}
Téléphone : ${fullTel || "—"}`;

    setSubmitting(true);
    try {
      openChatChannel(canal, fullMsg);

      // ✅ ferme le modal si on est dedans
      if (onClose) onClose();
    } finally {
      setSubmitting(false);
    }
  };

  // ---- États intermédiaires ----
  if (shouldFetch && loadingProduct && !produit) {
    return (
      <section ref={refEl} className="w-full">
        <div className="mx-auto max-w-screen-2xl px-4 py-10 text-center text-gray-600">
          Chargement du produit…
        </div>
      </section>
    );
  }

  if (shouldFetch && productError && !produit) {
    return (
      <section ref={refEl} className="w-full">
        <div className="mx-auto max-w-screen-2xl px-4 py-10 text-center text-red-600">
          Impossible de charger ce produit pour le moment.
        </div>
      </section>
    );
  }

  if (!mini) return <section ref={refEl} className="w-full" />;

  const translatePct = (promoIndex / PROMOS.length) * 100;
  const itemHeightPct = 100 / PROMOS.length;
  // L'API de détail renvoie « images » (photo principale en premier).
  // On utilise toute cette liste, et une photo de secours uniquement si elle est vide.
  const imagesFromDetail = Array.isArray(detail.images) ? detail.images : [];
  const galleryImages: string[] = Array.from(new Set(
    imagesFromDetail
      .map((image) => {
        const url = typeof image === "string" ? image : pick(image, "url");
        return typeof url === "string" ? url.trim() : "";
      })
      .filter((url): url is string => url.length > 0)
  ));
  if (galleryImages.length === 0) {
    const fallback = stringify(pick(detail, "image")) || mini.image || FALLBACK_IMG;
    galleryImages.push(fallback);
  }

  // =======================
  // ✅ MODE COMPACT (MODAL)
  // =======================
  if (isCompact) {
    return (
      <section ref={refEl} className="w-full" aria-labelledby="achat-produit-titre">
        <div className="p-4 sm:p-6">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            {/* À gauche : galerie + nom, hors du panneau défilant d'informations. */}
            <div className="flex min-w-0 flex-col gap-3">
              <div className="shrink-0 rounded-2xl border border-gray-200 bg-white p-3">
                <ProductGallery
                  images={galleryImages}
                  productName={mini.nom}
                  selectedIndex={activeImageIndex}
                  onSelect={setActiveImageIndex}
                  compact
                />
                <div className="px-1 pt-3">
                  <p className="text-xs font-semibold tracking-wider text-gray-500">PRODUIT SÉLECTIONNÉ</p>
                  <h3 className="mt-1 break-words text-lg font-extrabold text-gray-900">{mini.nom}</h3>
                  {renderProductPrice()}
                </div>
              </div>

              {/* Les informations techniques défilent séparément des photos. */}
              <aside className="min-w-0 rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:p-5 lg:max-h-[34vh] lg:overflow-y-auto">
              {loadingProduct && (
                <p className="mt-3 text-xs text-gray-500" role="status">
                  Chargement de la fiche technique…
                </p>
              )}
              {productError && (
                <p className="mt-3 text-xs text-amber-700" role="alert">
                 
                </p>
              )}

              {/* Une section vide est entièrement masquée : titre et séparateur inclus. */}
              {identificationFields.length > 0 && (
                <div className="mt-5 border-t border-gray-200 pt-4">
                  <h4 className="text-sm font-extrabold text-gray-900">Identification du produit</h4>
                  <dl className="mt-2 divide-y divide-gray-200/80">
                    {identificationFields.map(([label, value]) => (
                      <div key={label} className="grid grid-cols-[44%_minmax(0,1fr)] gap-2 py-2 text-xs">
                        <dt className="font-semibold text-gray-600">{label}</dt>
                        <dd className="min-w-0 break-words text-gray-900">{show(value)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {technicalFields.length > 0 && (
                <div className="mt-5 border-t border-gray-200 pt-4">
                  <h4 className="text-sm font-extrabold text-gray-900">Caractéristiques techniques</h4>
                  <dl className="mt-2 divide-y divide-gray-200/80">
                    {technicalFields.map(([label, value], index) => (
                      <div key={`${label}-${index}`} className="grid grid-cols-[44%_minmax(0,1fr)] gap-2 py-2 text-xs">
                        <dt className="font-semibold text-gray-600">{label}</dt>
                        <dd className="min-w-0 break-words text-gray-900">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {isUsable(description) && (
                <div className="mt-5 border-t border-gray-200 pt-4">
                  <h4 className="text-sm font-extrabold text-gray-900">Description</h4>
                  <p className="mt-2 whitespace-pre-line break-words text-xs leading-relaxed text-gray-700">
                    {show(description)}
                  </p>
                </div>
              )}
              </aside>
            </div>

            {/* RIGHT: form */}
            <article className="rounded-2xl border border-gray-200 bg-white shadow-sm">
              <div className="p-4 sm:p-6">
                <h2
                  id="achat-produit-titre"
                  className="text-lg sm:text-xl font-extrabold text-gray-900 text-center"
                >
                  {t("com.ach")}
                </h2>

                <div className="mt-4">
                  {/* Le nom du produit apparaît déjà au-dessus des informations, à gauche. */}
                  <form className="mt-5" onSubmit={handleSubmit}>
                    <div className="grid gap-5 w-full max-w-[620px] mx-auto">
                      <div>
                        <label htmlFor={typeId} className="block text-sm font-semibold text-gray-800 mb-1">
                          {t("com.type")} <span className="text-red-500">*</span>
                        </label>
                        <select
                          id={typeId}
                          value={typeDemande}
                          onChange={(e) => setTypeDemande(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm focus:border-[#00A8E8] focus:ring-2 focus:ring-[#00A8E8]/30"
                        >
                          <option>{t("com.qo")}</option>
                          <option>{t("com.ac")}</option>
                          <option>{t("com.in")}</option>
                          <option>{t("com.di")}</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor={qteId} className="block text-sm font-semibold text-gray-800 mb-1">
                          {t("com.quc")} <span className="text-red-500">*</span>
                        </label>
                        <input
                          id={qteId}
                          type="number"
                          min={1}
                          placeholder="Ex: 3"
                          value={qte}
                          onChange={(e) => setQte(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm focus:border-[#00A8E8] focus:ring-2 focus:ring-[#00A8E8]/30"
                          required
                        />
                      </div>

                      <div>
                        <label htmlFor={nomId} className="block text-sm font-semibold text-gray-800 mb-1">
                          {t("com.np")} <span className="text-red-500">*</span>
                        </label>
                        <input
                          id={nomId}
                          type="text"
                          placeholder="Ex: Nzogue Rachel"
                          value={nom}
                          onChange={(e) => setNom(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm focus:border-[#00A8E8] focus:ring-2 focus:ring-[#00A8E8]/30"
                          required
                        />
                      </div>

                      {/* Téléphone */}
                      <div>
                        <label htmlFor={telId} className="block text-sm font-semibold text-gray-800 mb-1">
                          {t("com.tel")} <span className="text-red-500">*</span>
                        </label>

                        <div className="relative">
                          <div className="flex rounded-lg border border-gray-300 bg-white focus-within:ring-2 focus-within:ring-[#00A8E8]/30 focus-within:border-[#00A8E8]">
                            <button
                              type="button"
                              onClick={() => setCountryOpen((open) => !open)}
                              className="flex items-center gap-2 px-3 py-2 text-sm bg-gray-50 hover:bg-gray-100 border-r border-gray-200"
                              aria-haspopup="listbox"
                              aria-expanded={countryOpen}
                              aria-controls="country-listbox"
                            >
                              <ReactCountryFlag
                                svg
                                countryCode={country.code}
                                className="h-4 w-6 rounded-sm shadow-sm"
                              />
                              <span className="font-medium text-gray-800">{country.dial}</span>
                              <FiChevronDown className="h-3 w-3 text-gray-500" aria-hidden="true" />
                            </button>

                            <input
                              id={telId}
                              type="tel"
                              value={telLocal}
                              onChange={(e) => setTelLocal(e.target.value)}
                              className="flex-1 px-3 py-2 text-sm bg-transparent outline-none"
                              placeholder="Ex : 699 99 99 99"
                              required
                            />
                          </div>

                          {countryOpen && (
                            <div className="absolute z-20 mt-2 w-full rounded-lg border border-gray-200 bg-white shadow-lg">
                              <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-100">
                                <label htmlFor={countrySearchId} className="sr-only">
                                  Rechercher un pays
                                </label>
                                <input
                                  id={countrySearchId}
                                  type="text"
                                  value={countrySearch}
                                  onChange={(e) => setCountrySearch(e.target.value)}
                                  placeholder="Rechercher un pays"
                                  className="w-full text-sm bg-transparent outline-none"
                                />
                              </div>

                              <ul
                                id="country-listbox"
                                className="max-h-64 overflow-y-auto text-sm"
                                role="listbox"
                              >
                                {filteredCountries.map((c) => (
                                  <li key={c.code}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCountry(c);
                                        setCountryOpen(false);
                                        setCountrySearch("");
                                      }}
                                      className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-gray-50 text-left"
                                      role="option"
                                      aria-selected={c.code === country.code}
                                    >
                                      <ReactCountryFlag
                                        svg
                                        countryCode={c.code}
                                        className="h-4 w-6 rounded-sm shadow-sm"
                                      />
                                      <span className="flex-1 truncate">{c.name}</span>
                                      <span className="text-xs text-gray-500">{c.dial}</span>
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Canal */}
                      <fieldset className="mt-1">
                        <legend className="block text-gray-700 mb-2 text-sm">
                          {t("contact.channel.label") || "Canal de contact préféré"}
                        </legend>
                        <div className="flex flex-wrap gap-2" role="radiogroup">
                          {[
                            { key: "whatsapp", label: t("contact.channel.whatsapp") || "WhatsApp" },
                            // { key: "signal", label: t("contact.channel.signal") || "Signal" },
                            { key: "telegram", label: t("contact.channel.telegram") || "Telegram" },
                          ].map((opt) => {
                            const active = canal === (opt.key as CanalContact);
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() => setCanal(opt.key as CanalContact)}
                                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition ${
                                  active
                                    ? "bg-[#00A8E8] text-white border-[#00A8E8]"
                                    : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                                }`}
                                role="radio"
                                aria-checked={active}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>

                      <div
                        className="pt-2 flex justify-center mt-2"
                        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
                      >
                        <button
                          type="submit"
                          disabled={submitting}
                          className={`${baseBtnClasses} ${channelBtnClasses[canal]}`}
                        >
                          {renderSubmitIcon()}
                          <span>{renderSubmitLabel()}</span>
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>
    );
  }

  // =======================
  // ✅ MODE NORMAL (PAGE)
  // =======================
  return (
    <section ref={refEl} className="w-full" aria-labelledby="achat-produit-titre">
      <div
        className={
          isModal
            ? "mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-4"
            : "mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6 md:py-10"
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-6 lg:gap-8">
          {/* ---- CARTE PROMO ---- */}
          <article className="relative md:self-center" aria-label="Promotions Christland Tech">
            <div
              className="relative overflow-hidden rounded-2xl border border-gray-200 shadow-sm bg-black h-[360px] sm:h-[380px] md:h-[420px] lg:h-[460px]"
              onMouseEnter={stopAuto}
              onMouseLeave={startAuto}
            >
              <div
                className="absolute inset-0 transition-transform duration-500 ease-out"
                style={{
                  height: `${PROMOS.length * 100}%`,
                  transform: `translateY(-${translatePct}%)`,
                }}
              >
                {PROMOS.map((src, i) => (
                  <div key={i} className="w-full" style={{ height: `${itemHeightPct}%` }}>
                    <img
                      src={src}
                      width={300}
                      height={300}
                      alt={`Promotion ${i + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
              <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/60 to-black/80" />
              <div className="relative h-full flex flex-col justify-between p-5 sm:p-6 text-white">
                <div className="space-y-2 drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]">
                  <h3 className="font-extrabold leading-tight tracking-wide text-[17px] sm:text-[18px]">
                    {t("com.ex")}
                    <br />
                  </h3>
                  <div className="text-3xl font-semibold opacity-90 pt-20">8:54</div>
                  <p className="lg:max-w-[40ch] md:max-w-[50ch] sm:max-w-[50ch] text-[11px] sm:text-[12px] lg:text-[15px] md:text-[15px] leading-relaxed opacity-90 pt-4">
                    {t("com.do")}
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => setPromoIndex((i) => (i + 1) % PROMOS.length)}
                    className="group inline-flex items-center gap-3 text-sm font-semibold"
                    aria-label={t("com.vo") || "Voir une autre promotion"}
                  >
                    <span className="tracking-wide">{t("com.vo")}</span>
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-black ring-2 ring-white/70 shadow-sm transition-transform duration-200 group-hover:translate-x-0.5">
                      <FiChevronRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* ---- CARTE ACHAT ---- */}
          <article className="relative md:self-center" aria-label="Achat produit">
  <div className="relative overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-[0_10px_30px_-18px_rgba(0,0,0,0.35)]">
    {/* Glow + ring */}
    <div className="pointer-events-none absolute -top-32 -right-32 h-72 w-72 rounded-full bg-[#00A8E8]/10 blur-3xl" />
    <div className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-black/5" />

    <div className="px-5 sm:px-7 md:px-10 py-7 md:py-9">
      <div
        className="
          grid grid-cols-1
          sm:grid-cols-[220px_minmax(0,1fr)]
          md:grid-cols-[260px_minmax(0,1fr)]
          lg:grid-cols-[320px_minmax(0,1fr)]
          xl:grid-cols-[360px_minmax(0,1fr)]
          2xl:grid-cols-[420px_minmax(0,1fr)]
          gap-7 md:gap-10 items-start
        "
      >
        {/* GAUCHE : image + infos */}
        <div className="flex flex-col">
          <ProductGallery
            images={galleryImages}
            productName={mini.nom}
            selectedIndex={activeImageIndex}
            onSelect={setActiveImageIndex}
          />

          <div className="mt-4">
            <h3 className="text-[18px] md:text-[20px] font-extrabold tracking-tight text-gray-900">
              {mini.nom}
            </h3>
            <p className="mt-1 text-[12px] md:text-[13px] text-gray-500">
              {t("com.ref")} <span className="font-medium text-gray-700">{mini.ref}</span>
            </p>
            {renderProductPrice()}
          </div>
        </div>

        {/* DROITE : titre + bouton + FORM */}
        <div className="relative flex flex-col gap-4 md:gap-5 sm:pl-2 md:pl-4">
          {/* watermark */}
          <img
            src={logo}
            loading="lazy"
            width={300}
            height={300}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="
              pointer-events-none select-none
              absolute right-0 md:right-2 top-3
              w-[240px] sm:w-[300px] md:w-[340px] lg:w-[520px]
              opacity-[0.06]
            "
          />

          <div className="relative z-10">
            <div className="mx-auto w-full max-w-[680px]">
              <h2
                id="achat-produit-titre"
                className="text-center text-[18px] md:text-[22px] font-black tracking-wide text-gray-900"
              >
                {t("com.ach")}
              </h2>

              {/* Subtle divider */}
              <div className="mx-auto mt-3 h-[3px] w-16 rounded-full bg-[#00A8E8]/70" />

              {/* ====== FORM ====== */}
              <form className="mt-6" onSubmit={handleSubmit}>
                <div className="grid gap-6 w-full max-w-[680px] mx-auto pb-2">
                  {/* TYPE */}
                  <div>
                    <label htmlFor={typeId} className="block text-sm font-semibold text-gray-800 mb-1.5">
                      {t("com.type")} <span className="text-red-500">*</span>
                    </label>
                    <select
                      id={typeId}
                      value={typeDemande}
                      onChange={(e) => setTypeDemande(e.target.value)}
                      className="
                        w-full rounded-xl border border-gray-300 bg-white
                        px-3.5 py-3 text-sm
                        shadow-sm
                        focus:border-[#00A8E8] focus:ring-4 focus:ring-[#00A8E8]/20
                        outline-none
                      "
                    >
                      <option>{t("com.qo")}</option>
                      <option>{t("com.ac")}</option>
                      <option>{t("com.in")}</option>
                      <option>{t("com.di")}</option>
                    </select>
                  </div>

                  {/* QTE */}
                  <div>
                    <label htmlFor={qteId} className="block text-sm font-semibold text-gray-800 mb-1.5">
                      {t("com.quc")} <span className="text-red-500">*</span>
                    </label>
                    <input
                      id={qteId}
                      type="number"
                      min={1}
                      placeholder="Ex: 3"
                      value={qte}
                      onChange={(e) => setQte(e.target.value)}
                      className="
                        w-full rounded-xl border border-gray-300 bg-white
                        px-3.5 py-3 text-sm
                        shadow-sm
                        focus:border-[#00A8E8] focus:ring-4 focus:ring-[#00A8E8]/20
                        outline-none
                      "
                      required
                    />
                  </div>

                  {/* NOM */}
                  <div>
                    <label htmlFor={nomId} className="block text-sm font-semibold text-gray-800 mb-1.5">
                      {t("com.np")} <span className="text-red-500">*</span>
                    </label>
                    <input
                      id={nomId}
                      type="text"
                      placeholder="Ex: Nzogue Rachel"
                      value={nom}
                      onChange={(e) => setNom(e.target.value)}
                      className="
                        w-full rounded-xl border border-gray-300 bg-white
                        px-3.5 py-3 text-sm
                        shadow-sm
                        focus:border-[#00A8E8] focus:ring-4 focus:ring-[#00A8E8]/20
                        outline-none
                      "
                      required
                    />
                  </div>

                  {/* Téléphone */}
                  <div>
                    <label htmlFor={telId} className="block text-sm font-semibold text-gray-800 mb-1.5">
                      {t("com.tel")} <span className="text-red-500">*</span>
                    </label>

                    <div className="relative">
                      <div
                        className="
                          flex overflow-hidden rounded-xl border border-gray-300 bg-white
                          shadow-sm
                          focus-within:ring-4 focus-within:ring-[#00A8E8]/20
                          focus-within:border-[#00A8E8]
                        "
                      >
                        <button
                          type="button"
                          onClick={() => setCountryOpen((open) => !open)}
                          className="
                            flex items-center gap-2 px-3.5 py-3 text-sm
                            bg-gray-50 hover:bg-gray-100
                            border-r border-gray-200
                          "
                          aria-haspopup="listbox"
                          aria-expanded={countryOpen}
                          aria-controls="country-listbox"
                        >
                          <ReactCountryFlag
                            svg
                            countryCode={country.code}
                            className="h-4 w-6 rounded-sm shadow-sm"
                          />
                          <span className="font-semibold text-gray-800">{country.dial}</span>
                          <FiChevronDown className="h-3 w-3 text-gray-500" aria-hidden="true" />
                        </button>

                        <input
                          id={telId}
                          type="tel"
                          value={telLocal}
                          onChange={(e) => setTelLocal(e.target.value)}
                          className="flex-1 px-3.5 py-3 text-sm bg-transparent outline-none"
                          placeholder="Ex : 699 99 99 99"
                          required
                        />
                      </div>

                      {countryOpen && (
                        <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
                          <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-100 bg-gray-50">
                            <label htmlFor={countrySearchId} className="sr-only">
                              Rechercher un pays
                            </label>
                            <input
                              id={countrySearchId}
                              type="text"
                              value={countrySearch}
                              onChange={(e) => setCountrySearch(e.target.value)}
                              placeholder="Rechercher un pays"
                              className="w-full text-sm bg-transparent outline-none"
                            />
                          </div>

                          <ul
                            id="country-listbox"
                            className="max-h-64 overflow-y-auto text-sm"
                            role="listbox"
                          >
                            {filteredCountries.map((c) => (
                              <li key={c.code}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCountry(c);
                                    setCountryOpen(false);
                                    setCountrySearch("");
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2 hover:bg-gray-50 text-left"
                                  role="option"
                                  aria-selected={c.code === country.code}
                                >
                                  <ReactCountryFlag
                                    svg
                                    countryCode={c.code}
                                    className="h-4 w-6 rounded-sm shadow-sm"
                                  />
                                  <span className="flex-1 truncate">{c.name}</span>
                                  <span className="text-xs font-medium text-gray-500">{c.dial}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Canal */}
                  <fieldset className="mt-1">
                    <legend className="block text-gray-700 mb-2 text-sm font-semibold">
                      {t("contact.channel.label") || "Canal de contact préféré"}
                    </legend>

                    <div className="flex flex-wrap gap-2" role="radiogroup">
                      {[
                        { key: "whatsapp", label: t("contact.channel.whatsapp") || "WhatsApp" },
                        // { key: "signal", label: t("contact.channel.signal") || "Signal" },
                        { key: "telegram", label: t("contact.channel.telegram") || "Telegram" },
                      ].map((opt) => {
                        const active = canal === (opt.key as CanalContact);
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => setCanal(opt.key as CanalContact)}
                            className={`
                              px-3.5 py-2 rounded-xl text-xs font-semibold border transition
                              ${active
                                ? "bg-[#00A8E8] text-white border-[#00A8E8] shadow-[0_10px_22px_-18px_rgba(0,168,232,1)]"
                                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                              }
                            `}
                            role="radio"
                            aria-checked={active}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  {/* Submit */}
                  <div
                    className="pt-2 flex justify-center mt-2"
                    style={{ marginBottom: "env(safe-area-inset-bottom)" }}
                  >
                    <button
                      type="submit"
                      disabled={submitting}
                      className={`${baseBtnClasses} ${channelBtnClasses[canal]}`}
                    >
                      {renderSubmitIcon()}
                      <span>{renderSubmitLabel()}</span>
                    </button>
                  </div>
                </div>
              </form>
              {/* ====== /FORM ====== */}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 rounded-b-3xl bg-gradient-to-t from-black/5 to-transparent" />
  </div>
</article>
        </div>
      </div>
    </section>
  );
};

export default AchatProduit;
