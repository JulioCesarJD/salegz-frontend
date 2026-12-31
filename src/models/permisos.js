/**
 * @typedef {Object} Permiso
 * @property {number} permisoId
 * @property {string} codigo Código "Modulo.Accion".
 * @property {string|null} modulo
 * @property {string|null} descripcion
 */

/**
 * `GET /api/permisos` devuelve el catálogo agrupado por módulo:
 * `{ [modulo: string]: Permiso[] }`.
 * @typedef {Record<string, Permiso[]>} CatalogoPermisos
 */

/**
 * `GET /api/permisos/catalogo` devuelve el catálogo COMPLETO plano:
 * `Permiso[]`.
 * @typedef {Permiso[]} CatalogoPermisosPlano
 */

/**
 * `GET /api/permisos/catalogo/agrupado` devuelve el catálogo COMPLETO
 * agrupado por módulo:
 * `{ modulo: string, permisos: Permiso[] }[]`.
 * @typedef {{ modulo: string, permisos: Permiso[] }} CatalogoPermisosAgrupado
 */

/**
 * @typedef {Object} AuditoriaPermiso
 * @property {number} auditoriaId
 * @property {number} usuarioActorId
 * @property {number} usuarioDestinoId
 * @property {string} permisoCodigo
 * @property {number} accion 0 = Otorgar, 1 = Revocar
 * @property {string} fecha
 */

export const PERMISO_ENDPOINTS = Object.freeze({
  // Legacy: catálogo filtrado por el usuario autenticado (agrupado)
  catalogo: '/api/permisos',
  // Nuevos: catálogo completo (sin filtrar)
  catalogoCompleto: '/api/permisos/catalogo',
  catalogoAgrupado: '/api/permisos/catalogo/agrupado',
  // Por usuario
  usuario: (usuarioId) => `/api/permisos/usuarios/${usuarioId}/permisos`,
  usuarioPermiso: (usuarioId, permisoId) =>
    `/api/permisos/usuarios/${usuarioId}/permisos/${permisoId}`,
  // Auditoría
  auditoria: '/api/permisos/auditoria',
})