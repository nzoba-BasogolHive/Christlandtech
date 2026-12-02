
import { useState, useEffect } from "react";
import {
  Home,
  BarChart2,
  LogOut,
  Menu,
  X,
  UserPlus,
  ExternalLink,
} from "lucide-react";

import logo from "../../assets/images/logo1.webp";
import { useLocation, useNavigate } from "react-router-dom";
import { auth } from "../../auth";

const GA_URL =
  "https://analytics.google.com/analytics/web/?authuser=0#/p377242813";

const Sidebar = () => {
  const [open, setOpen] = useState(false);

  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Navigation interne
  const go = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  // Google Analytics
  const openAnalytics = () => {
    setOpen(false);

    window.open(
      GA_URL,
      "_blank",
      "noopener,noreferrer"
    );
  };

  // Déconnexion
  const handleLogout = () => {
    setOpen(false);
    auth.logout();
  };

  // Fermeture lors du changement de page
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Fermeture avec la touche Escape
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // Empêcher le défilement de la page
  // lorsque le menu mobile est ouvert
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Fermer le menu au passage vers le desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const navItems = [
    {
      label: "Tableau de bord",
      icon: Home,
      active: pathname === "/dashboard",
      onClick: () => go("/dashboard"),
      external: false,
    },
    {
      label: "Google Analytics",
      icon: BarChart2,
      active: false,
      onClick: openAnalytics,
      external: true,
    },
    {
      label: "Créer un compte",
      icon: UserPlus,
      active:
        pathname.toLowerCase() === "/dashboard/sighup",
      onClick: () => go("/dashboard/Sighup"),
      external: false,
    },
  ];

  return (
    <>
      {/* =====================================
          BOUTON MENU MOBILE
      ===================================== */}

      <div className="md:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="
            fixed left-4 top-4 z-40
            flex h-11 w-11
            items-center justify-center
            rounded-xl
            bg-black text-white
            shadow-md
            transition-colors
            hover:bg-gray-800
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-[#00A8E8]
          "
          aria-label="Ouvrir le menu"
          aria-expanded={open}
          aria-controls="dashboard-sidebar-mobile"
        >
          <Menu size={23} aria-hidden="true" />
        </button>
      </div>

      {/* =====================================
          OVERLAY MOBILE
      ===================================== */}

      <div
        onClick={() => setOpen(false)}
        aria-hidden="true"
        className={`
          fixed inset-0 z-50
          bg-black/50
          backdrop-blur-[2px]
          transition-opacity duration-300
          md:hidden

          ${
            open
              ? "visible opacity-100"
              : "invisible pointer-events-none opacity-0"
          }
        `}
      />

      {/* =====================================
          SIDEBAR MOBILE
      ===================================== */}

      <aside
        id="dashboard-sidebar-mobile"
        aria-label="Menu de navigation mobile"
        aria-hidden={!open}
        className={`
          fixed inset-y-0 left-0 z-[60]
          flex h-[100dvh]
          w-[280px] max-w-[85vw]
          flex-col
          overflow-y-auto
          bg-black text-white
          shadow-2xl
          transition-transform duration-300 ease-in-out
          md:hidden

          ${
            open
              ? "visible translate-x-0"
              : "invisible -translate-x-full"
          }
        `}
      >
        {/* En-tête mobile */}

        <div
          className="
            flex items-center justify-between
            gap-3 border-b border-white/10
            px-5 py-6
          "
        >
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={logo}
              alt="Christland Tech"
              width={42}
              height={42}
              className="h-10 w-10 shrink-0 object-contain"
            />

            <div className="min-w-0">
              <p className="text-xs font-bold tracking-wide">
                CHRISTLAND
                <span className="ml-1 text-[#00A8E8]">
                  TECH
                </span>
              </p>

              <p className="mt-1 text-[11px] text-gray-400">
                Administration
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Fermer le menu"
            className="
              flex h-8 w-8 shrink-0
              items-center justify-center
              rounded-lg
              text-gray-400
              transition-colors
              hover:bg-white/10 hover:text-white
            "
          >
            <X size={21} aria-hidden="true" />
          </button>
        </div>

        {/* Navigation mobile */}

        <nav
          aria-label="Navigation tableau de bord"
          className="flex-1 space-y-2 px-4 py-7"
        >
          <p
            className="
              mb-4 px-3
              text-[10px] font-semibold
              uppercase tracking-widest
              text-gray-500
            "
          >
            Navigation
          </p>

          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                aria-current={item.active ? "page" : undefined}
                className={`
                  flex w-full items-center gap-3
                  rounded-xl px-4 py-3.5
                  text-left text-sm font-medium
                  transition-colors duration-200
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-[#00A8E8]

                  ${
                    item.active
                      ? "bg-[#00A8E8] text-white"
                      : "text-gray-300 hover:bg-white/10 hover:text-white"
                  }
                `}
              >
                <Icon
                  size={21}
                  className="shrink-0"
                  aria-hidden="true"
                />

                <span className="flex-1">
                  {item.label}
                </span>

                {item.external && (
                  <ExternalLink
                    size={13}
                    className="shrink-0 opacity-60"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Déconnexion mobile */}

        <div className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={handleLogout}
            className="
              flex w-full items-center gap-3
              rounded-xl px-4 py-3.5
              text-left text-sm font-medium
              text-red-400
              transition-colors
              hover:bg-red-500/10
              hover:text-red-300
            "
          >
            <LogOut
              size={21}
              className="shrink-0"
              aria-hidden="true"
            />

            <span>Se déconnecter</span>
          </button>
        </div>
      </aside>

      {/* =====================================
          ESPACE RESERVE DESKTOP
      ===================================== */}

      <div
        className="hidden w-20 shrink-0 md:block"
        aria-hidden="true"
      />

      {/* =====================================
          SIDEBAR DESKTOP / TABLETTE
      ===================================== */}

      <aside
        aria-label="Barre latérale"
        className="
          fixed bottom-8 left-8 top-8 z-40
          hidden w-20 flex-col items-center
          rounded-3xl
          bg-black py-6 text-white
          md:flex
        "
      >
        {/* Logo desktop */}

        <div className="h-10 w-10 shrink-0">
          <img
            src={logo}
            alt="Christland Tech"
            width={42}
            height={42}
            className="h-full w-full object-contain"
          />
        </div>

        {/* Navigation desktop */}

        <nav
          aria-label="Navigation tableau de bord"
          className="mt-12 flex flex-col items-center gap-4"
        >
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.label}
                type="button"
                title={item.label}
                aria-label={item.label}
                aria-current={item.active ? "page" : undefined}
                onClick={item.onClick}
                className={`
                  flex h-12 w-12
                  items-center justify-center
                  rounded-xl
                  transition-colors duration-200
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-[#00A8E8]

                  ${
                    item.active
                      ? "bg-[#00A8E8] text-white"
                      : "text-gray-300 hover:bg-white/10 hover:text-white"
                  }
                `}
              >
                <Icon size={22} aria-hidden="true" />
              </button>
            );
          })}
        </nav>

        {/* Déconnexion desktop */}

        <button
          type="button"
          title="Se déconnecter"
          aria-label="Se déconnecter"
          onClick={handleLogout}
          className="
            mt-auto flex h-12 w-12
            shrink-0
            items-center justify-center
            rounded-xl
            text-gray-300
            transition-colors
            hover:bg-red-500/10
            hover:text-red-400
          "
        >
          <LogOut size={22} aria-hidden="true" />
        </button>
      </aside>
    </>
  );
};

export default Sidebar;
