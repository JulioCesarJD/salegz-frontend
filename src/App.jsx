import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { useEffect } from "react";

import { useThemeStore } from "./store/themeStore";
import { useAuthStore } from "./store/authStore";
import { usePermisosStore } from "./store/permisosStore";
import { useCatalogoCompleto } from "./hooks/usePermisos";
import { P, AUTHENTICATED } from "./hooks/usePermiso";
import { PERMISSIONS_CHANGED_EVENT } from "./lib/tokenStorage";
import { isAdminUser } from "./utils/auth";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { PermissionRoute } from "./components/PermissionRoute";
import { MainLayout } from "./components/layout/MainLayout";

import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { WelcomePage } from "./pages/WelcomePage";
import { ClientesPage } from "./pages/ClientesPage";
import { CategoriasPage } from "./pages/CategoriasPage";
import { ProductosPage } from "./pages/ProductosPage";
import { FacturasPage } from "./pages/FacturasPage";
import { CotizacionesPage } from "./pages/CotizacionesPage";
import { ComprasPage } from "./pages/ComprasPage";
import { GastosPage } from "./pages/GastosPage";
import { CuadresPage } from "./pages/CuadresPage";
import { ReportesPage } from "./pages/ReportesPage";
import { UsuariosPage } from "./pages/UsuariosPage";
import { ConfiguracionPage } from "./pages/ConfiguracionPage";
import { PerfilPage } from "./pages/PerfilPage";
import { CuentaPorCobrarPage } from "./pages/CuentaPorCobrarPage";
import { CuentasPagarPage } from "./pages/CuentasPagarPage";
import { OrdenesPage } from "./pages/OrdenesPage";
import { NotasCreditoPage } from "./pages/NotasCreditoPage";
import { FiscalPage } from "./pages/FiscalPage";
import { EscuelasPage } from "./pages/EscuelasPage";
import { MenuComidaPage } from "./pages/MenuComidaPage";
import { RecetasPage } from "./pages/RecetasPage";
import { MenuSemanalPage } from "./pages/MenuSemanalPage";
import { PostresPage } from "./pages/PostresPage";
import { ConducesPage } from "./pages/ConducesPage";
import { NuevaFacturaPage } from "./pages/NuevaFacturaPage";
import ComprobantesPage from "./pages/ComprobantesPage";
import NuevaNotaCreditoPage from "./pages/NuevaNotaCreditoPage";
import { PermisosPage } from "./pages/PermisosPage";

const qc = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

// ── Guards por rol ───────────────────────────────────────────────

function AdminRoute({ children }) {
  const { user } = useAuthStore();
  const isAdmin = isAdminUser(user);
  return isAdmin ? children : <Navigate to="/welcome" replace />;
}

function NonAdminRoute({ children }) {
  const { user } = useAuthStore();
  const isAdmin = isAdminUser(user);
  return !isAdmin ? children : <Navigate to="/dashboard" replace />;
}

function WelcomeRoute({ children }) {
  const { user } = useAuthStore();
  const isAdmin = isAdminUser(user);
  return isAdmin ? <Navigate to="/dashboard" replace /> : children;
}

// ── Sincronización de permisos ───────────────────────────────────

/**
 * Carga el catálogo completo de permisos al iniciar sesión.
 * Se remonta cuando cambia el usuario actual.
 */
function CatalogoLoader() {
  const { user } = useAuthStore();
  useCatalogoCompleto();
  return null;
}

/**
 * Escucha PERMISSIONS_CHANGED_EVENT y:
 *  - Refresca el usuario (nuevos permisos en el JWT)
 *  - Recarga los permisos en el store
 *  - Invalida las queries de catálogo
 */
function PermissionsSync() {
  const cargarPermisos = usePermisosStore((s) => s.cargarPermisos);
  const { user, refreshUser } = useAuthStore();

  useEffect(() => {
    const handler = async () => {
      // 1) Refresca el usuario desde el backend (si authStore lo soporta)
      if (refreshUser) {
        await refreshUser();
      }

      // 2) Recarga los permisos en el store
      const current = useAuthStore.getState().user;
      if (current) cargarPermisos(current);

      // 3) Invalida queries para que la UI se actualice
      qc.invalidateQueries({ queryKey: ["permisos-catalogo-completo"] });
      qc.invalidateQueries({ queryKey: ["permisos-catalogo-agrupado"] });
    };

    window.addEventListener(PERMISSIONS_CHANGED_EVENT, handler);
    return () => window.removeEventListener(PERMISSIONS_CHANGED_EVENT, handler);
  }, [cargarPermisos, refreshUser, user]);

  return null;
}

// ── App ──────────────────────────────────────────────────────────

export default function App() {
  const { init } = useThemeStore();
  const { user, ready, restoreSession } = useAuthStore();
  const { cargarPermisos } = usePermisosStore();

  useEffect(() => {
    init();
  }, [init]);

  // Restaura la sesión al arrancar usando la cookie del refresh token.
  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  // Los permisos ya vienen en la sesión; este efecto cubre el recargado de página.
  useEffect(() => {
    cargarPermisos(user);
  }, [user, cargarPermisos]);

  // Mientras se intenta restaurar la sesión, no se renderizan las rutas.
  if (!ready) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-secondary)",
        }}
      >
        Cargando...
      </div>
    );
  }

  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        {/* Sincronización de permisos */}
        <CatalogoLoader />
        <PermissionsSync />

        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            {/* Dashboard / Welcome */}
            <Route
              path="dashboard"
              element={
                <AdminRoute>
                  <DashboardPage />
                </AdminRoute>
              }
            />
            <Route
              path="welcome"
              element={
                <NonAdminRoute>
                  <WelcomePage />
                </NonAdminRoute>
              }
            />

            {/* Clientes / Categorías / Productos */}
            <Route
              path="clientes"
              element={
                <PermissionRoute permission={P.Clientes.Ver}>
                  <ClientesPage />
                </PermissionRoute>
              }
            />
            <Route
              path="categorias"
              element={
                <PermissionRoute permission={P.Categorias.Ver}>
                  <CategoriasPage />
                </PermissionRoute>
              }
            />
            <Route
              path="productos"
              element={
                <PermissionRoute permission={P.Productos.Ver}>
                  <ProductosPage />
                </PermissionRoute>
              }
            />

            {/* Facturas */}
            <Route
              path="facturas"
              element={
                <PermissionRoute permission={P.Facturas.Ver}>
                  <FacturasPage />
                </PermissionRoute>
              }
            />
            <Route
              path="facturas/nueva"
              element={
                <PermissionRoute permission={P.Facturas.Crear}>
                  <NuevaFacturaPage />
                </PermissionRoute>
              }
            />
            <Route
              path="facturas/editar/:facturaId"
              element={
                <PermissionRoute permission={P.Facturas.Editar}>
                  <NuevaFacturaPage />
                </PermissionRoute>
              }
            />

            {/* Cotizaciones */}
            <Route
              path="cotizaciones"
              element={
                <PermissionRoute permission={P.Cotizaciones.Ver}>
                  <CotizacionesPage />
                </PermissionRoute>
              }
            />

            {/* Compras / Gastos / Cuadres / Reportes */}
            <Route
              path="compras"
              element={
                <PermissionRoute permission={P.Compras.Ver}>
                  <ComprasPage />
                </PermissionRoute>
              }
            />
            <Route
              path="gastos"
              element={
                <PermissionRoute permission={P.Gastos.Ver}>
                  <GastosPage />
                </PermissionRoute>
              }
            />
            <Route
              path="cuadres"
              element={
                <PermissionRoute permission={P.Cuadres.Ver}>
                  <CuadresPage />
                </PermissionRoute>
              }
            />
            <Route
              path="reportes"
              element={
                <PermissionRoute permission={P.Reportes.Ver}>
                  <ReportesPage />
                </PermissionRoute>
              }
            />

            {/* Usuarios / Permisos / Configuración */}
            <Route
              path="usuarios"
              element={
                <PermissionRoute permission={P.Usuarios.Ver}>
                  <UsuariosPage />
                </PermissionRoute>
              }
            />
            <Route
              path="permisos"
              element={
                <PermissionRoute permission={P.Permisos.Ver}>
                  <PermisosPage />
                </PermissionRoute>
              }
            />
            <Route
              path="configuracion"
              element={
                <AdminRoute>
                  <ConfiguracionPage />
                </AdminRoute>
              }
            />

            {/* Perfil */}
            <Route path="perfil" element={<PerfilPage />} />

            {/* Cuentas por cobrar / pagar */}
            <Route
              path="cuentaporcobrar"
              element={
                <PermissionRoute permission={P.Facturas.Ver}>
                  <CuentaPorCobrarPage />
                </PermissionRoute>
              }
            />
            <Route
              path="cuentas-pagar"
              element={
                <PermissionRoute permission={P.Compras.Ver}>
                  <CuentasPagarPage />
                </PermissionRoute>
              }
            />

            {/* Órdenes (módulo sin respaldo en la API → solo autenticado) */}
            <Route
              path="ordenes"
              element={
                <PermissionRoute permission={AUTHENTICATED}>
                  <OrdenesPage />
                </PermissionRoute>
              }
            />

            {/* Notas de crédito */}
            <Route
              path="notas-credito"
              element={
                <PermissionRoute permission={P.NotasCredito.Ver}>
                  <NotasCreditoPage />
                </PermissionRoute>
              }
            />
            <Route
              path="notas-credito/nueva"
              element={
                <PermissionRoute permission={P.NotasCredito.Crear}>
                  <NuevaNotaCreditoPage />
                </PermissionRoute>
              }
            />
            <Route
              path="notas-credito/editar/:notaCreditoId"
              element={
                <PermissionRoute permission={P.NotasCredito.Editar}>
                  <NuevaNotaCreditoPage />
                </PermissionRoute>
              }
            />

            {/* Escuelas / Menú / Recetas / Postres / Conduces */}
            <Route
              path="escuelas"
              element={
                <PermissionRoute permission={P.Escuelas.Ver}>
                  <EscuelasPage />
                </PermissionRoute>
              }
            />
            <Route
              path="menu-comida"
              element={
                <PermissionRoute permission={P.MenuComida.Ver}>
                  <MenuComidaPage />
                </PermissionRoute>
              }
            />
            <Route
              path="recetas"
              element={
                <PermissionRoute permission={P.Recetas.Ver}>
                  <RecetasPage />
                </PermissionRoute>
              }
            />
            <Route
              path="menu-semanal"
              element={
                <PermissionRoute permission={P.MenuSemanal.Ver}>
                  <MenuSemanalPage />
                </PermissionRoute>
              }
            />
            <Route
              path="postres"
              element={
                <PermissionRoute permission={P.Postres.Ver}>
                  <PostresPage />
                </PermissionRoute>
              }
            />
            <Route
              path="conduces"
              element={
                <PermissionRoute permission={P.Conduces.Ver}>
                  <ConducesPage />
                </PermissionRoute>
              }
            />

            {/* Comprobantes / Fiscal */}
            <Route path="comprobantes" element={<ComprobantesPage />} />
            <Route
              path="fiscal"
              element={
                <AdminRoute>
                  <FiscalPage />
                </AdminRoute>
              }
            />
          </Route>
        </Routes>

        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "var(--bg-card)",
              color: "var(--text-primary)",
              border: "1px solid var(--border)",
              borderRadius: "0.75rem",
              fontSize: "0.875rem",
            },
          }}
        />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
