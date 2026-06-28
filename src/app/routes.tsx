import { createBrowserRouter, Navigate } from "react-router";
import { Layout } from "./components/pos/Layout";
import { LoginPage } from "./components/pos/LoginPage";
import { LogoutPage } from "./components/pos/LogoutPage";
import { POSPage } from "./components/pos/POSPage";
import { MasterDataPage } from "./components/pos/MasterDataPage";
import { ProductsPage } from "./components/pos/ProductsPage";
import { InventoriPage } from "./components/pos/InventoriPage";
import { LaporanPage } from "./components/pos/LaporanPage";
import { PromosiPage } from "./components/pos/PromosiPage";
import { MarketingPage } from "./components/pos/MarketingPage";
import { PengaturanPage } from "./components/pos/PengaturanPage";
import { DashboardPage } from "./components/pos/DashboardPage";
import { ProtectedRoute } from "./components/pos/ProtectedRoute";
import { getSavedUser } from "./lib/api";

const IndexRedirect = () => {
    const user = getSavedUser();
    if (user?.role === "kasir") return <Navigate to="/pos" replace />;
    return <Navigate to="/dashboard" replace />;
};

export const router = createBrowserRouter([
  { path: "/login", Component: LoginPage },
  { path: "/logout", Component: LogoutPage },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <Layout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <IndexRedirect /> },
      { path: "dashboard", element: <ProtectedRoute allowedPermission="dashboard"><DashboardPage /></ProtectedRoute> },
      { path: "pos", element: <ProtectedRoute allowedPermission="pos"><POSPage /></ProtectedRoute> },
      { path: "master-data", element: <ProtectedRoute allowedPermission="master_data"><MasterDataPage /></ProtectedRoute> },
      { path: "produk", element: <ProtectedRoute allowedPermission="produk"><ProductsPage /></ProtectedRoute> },
      { path: "inventori", element: <ProtectedRoute allowedPermission="inventori"><InventoriPage /></ProtectedRoute> },
      { path: "laporan", element: <ProtectedRoute allowedPermission="laporan"><LaporanPage /></ProtectedRoute> },
      { path: "promosi", element: <ProtectedRoute allowedPermission="promosi"><PromosiPage /></ProtectedRoute> },
      { path: "marketing", element: <ProtectedRoute allowedPermission="marketing"><MarketingPage /></ProtectedRoute> },
      { path: "pengaturan", element: <ProtectedRoute allowedPermission="pengaturan"><PengaturanPage /></ProtectedRoute> },
    ],
  },
]);
