import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../components/ajoutproduit/Sidebar";
import Header from "../components/ajoutproduit/Header";
import StatCard from "../components/StatCard";
import ProductTable from "../components/ProductTable";
import RightPanel from "../components/ajoutproduit/RightPanel";
import TopToast from "../components/TopToast";
import { useDashboardStats } from "../hooks/useFetchQuery";

const Dashboard: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Flash message après inscription
  const [flash, setFlash] = React.useState<string | null>(() => {
    const s = (location.state as any)?.flash as string | undefined;
    return s ?? null;
  });

  React.useEffect(() => {
    const st: any = location.state;

    if (st?.flash) {
      navigate(
        { pathname: location.pathname, search: location.search }, // ✅ garde ?tab=categories
        { replace: true, state: null } // ✅ enlève juste le state
      );
    }
  }, [location.state, location.pathname, location.search, navigate]);

  // Stats
  const { data: stats, loading: statsLoading, error: statsError } = useDashboardStats();
  const fmt = (n?: number) => (typeof n === "number" ? n.toLocaleString("fr-FR") : "—");

  return (
    <div className="relative mx-auto w-full px-6 sm:px-10 lg:px-20 py-10 bg-[#F4F5F8] h-full md:h-[100vh] overflow-hidden">
      {/* ✅ Popup animé */}
      {flash && (
        <TopToast
          kind="success"
          message={flash}
          onClose={() => setFlash(null)}
        />
      )}

      <div className="flex justify-between md:gap-10 ">
        <div className="md:fixed">
          <Sidebar />
        </div>
        <div className="w-full md:pl-32">
          <Header />

          {/* Statistiques */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4 mt-4">

            <StatCard
              icon="users"
              label="Total Utilisateurs"
              value={statsLoading ? "…" : fmt(stats?.users)}
            />
            <StatCard
              icon="package"
              label="Total Produits (stock)"
              value={statsLoading ? "…" : fmt(stats?.products_stock)}
            />
            <StatCard
              icon="file-text"
              label="Total Articles"
              value={statsLoading ? "…" : fmt(stats?.articles)}
            />
            <StatCard
              icon="message-square"
              label="Total Messages"
              value={statsLoading ? "…" : fmt(stats?.messages)}
            />
          </div>

          <div className="flex flex-col md:flex-row justify-between gap-10 pt-8">
            <ProductTable />
            <RightPanel />
          </div>

          {statsError && (
            <div className="mt-3 text-sm text-rose-600">
              Erreur stats: {(statsError as any)?.message ?? "inconnue"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
