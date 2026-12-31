import { useState } from "react";
import { Shield, Users } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import {
  isAdminUser,
  isSuperAdmin,
  canManageUser,
  USER_ROLES,
} from "../utils/auth";
import { useUsuarios } from "../hooks/useUsuarios";
import { usePermiso, P } from "../hooks/usePermiso";
import { PermisosModal } from "../components/features/permiso/PermisosModal";

export function PermisosPage() {
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);

  const { user } = useAuthStore();

  const esAdmin = isAdminUser(user);
  const esSuperAdmin = isSuperAdmin(user);
  const puedeAdministrarUsuarios = esAdmin || esSuperAdmin;

  const { puedeVer } = usePermiso();

  const tieneAcceso = puedeVer(P.Permisos.Ver);
  const puedeGestionarPermisos = puedeVer(P.Permisos.Gestionar);

  const {
    data: usuarios = [],
    isLoading,
    isError,
    error,
  } = useUsuarios(
    { pageSize: 1000 },
    {
      enabled: tieneAcceso && puedeAdministrarUsuarios,
    },
  );

  // SuperAdmin puede consultar usuarios de todas las empresas.
  // Los usuarios SuperAdmin no se muestran como destinos de gestión.
  const usuariosFiltrados = usuarios.filter((usuario) => {
    return Number(usuario.tipoUsuario) !== USER_ROLES.SUPERADMIN;
  });

  // La autorización final de gestión se determina con canManageUser.
  const usuariosGestionables = usuariosFiltrados.filter((usuario) =>
    canManageUser(usuario, user),
  );

  if (!tieneAcceso || !puedeAdministrarUsuarios) {
    return <div className="p-6">Sin acceso.</div>;
  }

  return (
    <div className="space-y-5">
      <div className="page-header">
        <div>
          <h1 className="page-title">Permisos</h1>
          <p className="page-sub">
            {usuariosGestionables.length} usuarios disponibles para gestionar
          </p>
        </div>
      </div>

      <div className="tbl-wrap">
        <table className="tbl w-full">
          <thead>
            <tr>
              <th className="w-12">#</th>
              <th>Usuario</th>
              <th>Correo</th>
              <th className="w-32">Tipo</th>
              <th className="w-32">Acción</th>
            </tr>
          </thead>

          <tbody>
            {isLoading ? (
              <tr>
                <td
                  colSpan={5}
                  className="text-center py-10"
                  style={{ color: "var(--text-muted)" }}
                >
                  Cargando usuarios...
                </td>
              </tr>
            ) : isError ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-red-500">
                  {error?.response?.data?.message ||
                    error?.message ||
                    "No fue posible cargar los usuarios."}
                </td>
              </tr>
            ) : usuariosGestionables.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12">
                  <Users
                    size={28}
                    className="mx-auto mb-2"
                    style={{ color: "var(--text-muted)" }}
                  />
                  <p style={{ color: "var(--text-muted)" }}>
                    No hay usuarios disponibles para gestionar.
                  </p>
                </td>
              </tr>
            ) : (
              usuariosGestionables.map((usuario) => (
                <tr key={usuario.usuarioId}>
                  <td
                    className="font-bold text-sm"
                    style={{ color: "var(--brand)" }}
                  >
                    #{usuario.usuarioId}
                  </td>

                  <td className="font-medium">{usuario.nombre}</td>

                  <td style={{ color: "var(--text-secondary)" }}>
                    {usuario.correo}
                  </td>

                  <td>
                    <span
                      className={
                        isSuperAdmin(usuario)
                          ? "badge badge-purple"
                          : isAdminUser(usuario)
                            ? "badge badge-green"
                            : "badge badge-gray"
                      }
                    >
                      {isSuperAdmin(usuario)
                        ? "Superadmin"
                        : isAdminUser(usuario)
                          ? "Admin"
                          : "Normal"}
                    </span>
                  </td>

                  <td>
                    {puedeGestionarPermisos && (
                      <button
                        type="button"
                        onClick={() => setUsuarioSeleccionado(usuario)}
                        className="btn-secondary btn-sm"
                      >
                        <Shield size={14} />
                        Permisos
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {usuarioSeleccionado && puedeGestionarPermisos && (
        <PermisosModal
          usuario={usuarioSeleccionado}
          onClose={() => setUsuarioSeleccionado(null)}
        />
      )}
    </div>
  );
}
