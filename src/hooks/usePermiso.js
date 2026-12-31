import { useCallback } from 'react'
import { usePermisosStore, P, AUTHENTICATED } from '../store/permisosStore'
import { useAuthStore } from '../store/authStore'
import { isSuperAdmin, isAdminUser } from '../utils/auth'

/**
 * Comprueba permisos contra los códigos reales de la API ("Modulo.Accion").
 * Solo SuperAdmin hace bypass; Admin y Normal dependen de sus permisos.
 * Acepta también las claves legacy mientras termina la migración.
 */
export function usePermiso() {
  const { codigos, permisos, tienePermiso, loaded, catalogo, catalogoLoaded } =
    usePermisosStore()
  const { user } = useAuthStore()

  const isSuper = isSuperAdmin(user)
  const isAdmin = isAdminUser(user)

  const check = useCallback(
    (keyOrCode) => isSuper || tienePermiso(keyOrCode),
    [isSuper, tienePermiso]
  )

  const puedeAcceder = useCallback(
    (required) => {
      const list = Array.isArray(required) ? required : [required]
      return isSuper || list.every(check)
    },
    [isSuper, check]
  )

  return {
    codigos,
    permisos,
    loaded,
    catalogo,
    catalogoLoaded,
    isAdmin,
    isSuper,
    tienePermiso: check,
    puedeVer: check,
    puedeAcceder,
  }
}

export { P, AUTHENTICATED }