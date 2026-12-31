import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import * as permisosService from "../services/permisosService";
import { usePermisosStore } from "../store/permisosStore";
import { useAuthStore } from "../store/authStore";
import { isAdminUser, isSuperAdmin } from "../utils/auth";
import { PERMISSIONS_CHANGED_EVENT } from "../lib/tokenStorage";

// ── Catálogo completo: EXCLUSIVO SUPERADMIN ──────────────────────

export const useCatalogoCompleto = () => {
  const cargarCatalogo = usePermisosStore((s) => s.cargarCatalogo);
  const { user } = useAuthStore();

  const esSuperAdmin = isSuperAdmin(user);
  const usuarioId = user?.usuarioId;

  const query = useQuery({
    queryKey: ["permisos-catalogo-completo", usuarioId],
    queryFn: permisosService.getCatalogoCompleto,
    enabled: !!usuarioId && esSuperAdmin,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (esSuperAdmin && query.data) {
      cargarCatalogo(query.data);
    }
  }, [query.data, cargarCatalogo, esSuperAdmin]);

  return query;
};

// ── Catálogo completo agrupado: EXCLUSIVO SUPERADMIN ─────────────

export const useCatalogoAgrupado = () => {
  const { user } = useAuthStore();

  const esSuperAdmin = isSuperAdmin(user);
  const usuarioId = user?.usuarioId;

  return useQuery({
    queryKey: ["permisos-catalogo-agrupado", usuarioId],
    queryFn: permisosService.getCatalogoAgrupado,
    enabled: !!usuarioId && esSuperAdmin,
    staleTime: 5 * 60 * 1000,
  });
};

// ── Catálogo filtrado: ADMIN ─────────────────────────────────────

export const useCatalogoPermisos = () => {
  const { user } = useAuthStore();

  const esSuperAdmin = isSuperAdmin(user);
  const esAdmin = isAdminUser(user) && !esSuperAdmin;
  const usuarioId = user?.usuarioId;

  return useQuery({
    queryKey: ["permisos-catalogo-admin", usuarioId],
    queryFn: permisosService.getCatalogo,
    enabled: !!usuarioId && esAdmin,
    staleTime: 5 * 60 * 1000,
  });
};


// ── Permisos asignados a un usuario ──────────────────────────────

export const useUsuarioPermisos = (usuarioId) => {
  return useQuery({
    queryKey: ["usuario-permisos", usuarioId],
    queryFn: () => permisosService.getUsuarioPermisos(usuarioId),
    enabled: !!usuarioId,
    staleTime: 0,
  });
};

// ── Reemplazar permisos de un usuario ────────────────────────────

export const useReemplazarPermisos = (onSuccess) => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const currentUserId = Number(user?.usuarioId);

  return useMutation({
    mutationFn: ({ usuarioId, permisoIds }) =>
      permisosService.reemplazarPermisos(usuarioId, permisoIds),

    onSuccess: async (_, variables) => {
      const usuarioId = Number(variables.usuarioId);

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["usuario-permisos", usuarioId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["permisos-auditoria"],
        }),
      ]);

      // Si se modifican los permisos del usuario actual,
      // notificar al sistema para actualizar sus permisos.
      if (usuarioId === currentUserId) {
        window.dispatchEvent(
          new CustomEvent(PERMISSIONS_CHANGED_EVENT),
        );
      }

      toast.success("Permisos actualizados");

      onSuccess?.();
    },

    onError: (error) => {
      toast.error(
        error?.response?.data?.message ||
          "Error al actualizar permisos",
      );
    },
  });
};
