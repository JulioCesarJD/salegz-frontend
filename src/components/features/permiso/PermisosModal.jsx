import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  ShieldCheck,
  AlertCircle,
  X,
  Check,
  Loader2,
  Layers3,
  Save,
  RotateCcw,
  LockKeyhole,
  CircleCheck,
  Minus,
} from "lucide-react";

import {
  useCatalogoAgrupado,
  useUsuarioPermisos,
  useReemplazarPermisos,
  useCatalogoPermisos,
} from "../../../hooks/usePermisos";

import { useAuthStore } from "../../../store/authStore";
import { isAdminUser, isSuperAdmin, canManageUser } from "../../../utils/auth";

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function normalizarCatalogo(catalogo) {
  const grupos = Array.isArray(catalogo)
    ? catalogo
    : catalogo && typeof catalogo === "object"
      ? Object.entries(catalogo).map(([modulo, permisos]) => ({
          modulo,
          permisos,
        }))
      : [];

  return grupos.map((grupo, index) => ({
    ...grupo,
    modulo: grupo.modulo || `General ${index + 1}`,
    permisos: Array.isArray(grupo.permisos)
      ? grupo.permisos.filter((p) => Number.isFinite(Number(p.permisoId)))
      : [],
  }));
}

function compararSets(a, b) {
  if (a.size !== b.size) return false;

  for (const id of a) {
    if (!b.has(id)) return false;
  }

  return true;
}

// --------------------------------------------------
// Checkbox de selección por módulo
// --------------------------------------------------

function CheckboxGrupo({
  permisos,
  seleccionados,
  onToggle,
  disabled,
  nombre,
}) {
  const ref = useRef(null);

  const ids = permisos.map((p) => Number(p.permisoId));

  const cantidadSeleccionada = ids.filter((id) => seleccionados.has(id)).length;

  const todosSeleccionados =
    ids.length > 0 && cantidadSeleccionada === ids.length;

  const parcialmenteSeleccionados =
    cantidadSeleccionada > 0 && !todosSeleccionados;

  useEffect(() => {
    if (ref.current) {
      ref.current.indeterminate = parcialmenteSeleccionados;
    }
  }, [parcialmenteSeleccionados]);

  return (
    <input
      ref={ref}
      type="checkbox"
      checked={todosSeleccionados}
      disabled={disabled || ids.length === 0}
      onChange={() => onToggle(permisos)}
      aria-label={`Seleccionar permisos de ${nombre}`}
      className="h-[17px] w-[17px] shrink-0 cursor-pointer accent-green-600 disabled:cursor-not-allowed"
    />
  );
}

// --------------------------------------------------
// Componente principal
// --------------------------------------------------

export function PermisosModal({ usuario, onClose }) {
  const usuarioId = usuario?.usuarioId;

  const { user } = useAuthStore();

  const esSuperAdmin = isSuperAdmin(user);
  const esAdmin = isAdminUser(user) && !esSuperAdmin;

  const puedeGestionarDestino = canManageUser(usuario, user);

  // Catálogo SuperAdmin
  const {
    data: catalogoCompleto = [],
    isLoading: loadingCompleto,
    isError: errorCompleto,
    error: completoError,
  } = useCatalogoAgrupado();

  // Catálogo autorizado para Admin
  const {
    data: catalogoAdmin = {},
    isLoading: loadingAdmin,
    isError: errorAdmin,
    error: adminError,
  } = useCatalogoPermisos();

  const catalogoAgrupado = esSuperAdmin
    ? catalogoCompleto
    : esAdmin
      ? catalogoAdmin
      : [];

  const loadingCatalogo = esSuperAdmin ? loadingCompleto : loadingAdmin;

  const errorCatalogo = esSuperAdmin ? errorCompleto : errorAdmin;

  const catalogoError = esSuperAdmin ? completoError : adminError;

  // Permisos actuales del usuario
  const {
    data: asignados = [],
    isLoading: loadingAsignados,
    isSuccess: asignadosCargados,
    isError: errorAsignados,
    error: asignadosError,
  } = useUsuarioPermisos(usuarioId);

  const guardar = useReemplazarPermisos(() => onClose());

  // Estados
  const [seleccionados, setSeleccionados] = useState(new Set());
  const [busqueda, setBusqueda] = useState("");

  const seleccionInicial = useRef(new Set());

  const [confirmarReset, setConfirmarReset] = useState(false);

  // --------------------------------------------------
  // Inicialización
  // --------------------------------------------------

  useEffect(() => {
    if (!asignadosCargados) return;

    const ids = new Set(asignados.map((p) => Number(p.permisoId)));

    seleccionInicial.current = new Set(ids);
    setSeleccionados(ids);
  }, [asignados, asignadosCargados, usuarioId]);

  // --------------------------------------------------
  // Catálogo normalizado
  // --------------------------------------------------

  const grupos = useMemo(
    () => normalizarCatalogo(catalogoAgrupado),
    [catalogoAgrupado],
  );

  const gruposFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();

    if (!q) return grupos;

    return grupos
      .map((grupo) => ({
        ...grupo,
        permisos: grupo.permisos.filter(
          (permiso) =>
            (permiso.codigo || "").toLowerCase().includes(q) ||
            (permiso.descripcion || "").toLowerCase().includes(q),
        ),
      }))
      .filter((grupo) => grupo.permisos.length > 0);
  }, [grupos, busqueda]);

  // IDs que pertenecen al catálogo que el usuario actual
  // está autorizado a gestionar.
  const idsCatalogo = useMemo(
    () =>
      new Set(
        grupos.flatMap((grupo) =>
          grupo.permisos.map((p) => Number(p.permisoId)),
        ),
      ),
    [grupos],
  );

  const totalPermisos = idsCatalogo.size;

  const totalSeleccionados = [...seleccionados].filter((id) =>
    idsCatalogo.has(id),
  ).length;

  const porcentaje = totalPermisos
    ? Math.round((totalSeleccionados / totalPermisos) * 100)
    : 0;

  // --------------------------------------------------
  // Cambios pendientes
  // --------------------------------------------------

  const tieneCambios = !compararSets(seleccionados, seleccionInicial.current);

  const isLoading = loadingCatalogo || loadingAsignados;

  const tieneError = errorCatalogo || errorAsignados;

  const mensajeError =
    asignadosError?.response?.data?.message ||
    catalogoError?.response?.data?.message ||
    asignadosError?.message ||
    catalogoError?.message ||
    "No fue posible cargar los permisos.";

  // --------------------------------------------------
  // Selección individual
  // --------------------------------------------------

  const togglePermiso = (permisoId) => {
    const id = Number(permisoId);

    setSeleccionados((actuales) => {
      const siguiente = new Set(actuales);

      if (siguiente.has(id)) {
        siguiente.delete(id);
      } else {
        siguiente.add(id);
      }

      return siguiente;
    });

    setConfirmarReset(false);
  };

  // --------------------------------------------------
  // Selección por módulo
  // --------------------------------------------------

  const toggleGrupo = (permisos) => {
    const ids = permisos.map((p) => Number(p.permisoId));

    setSeleccionados((actuales) => {
      const siguiente = new Set(actuales);

      const todosSeleccionados =
        ids.length > 0 && ids.every((id) => actuales.has(id));

      ids.forEach((id) => {
        if (todosSeleccionados) {
          siguiente.delete(id);
        } else {
          siguiente.add(id);
        }
      });

      return siguiente;
    });

    setConfirmarReset(false);
  };

  // --------------------------------------------------
  // Seleccionar todos los permisos autorizados
  // --------------------------------------------------

  const seleccionarTodos = () => {
    setSeleccionados((actuales) => {
      const siguiente = new Set(actuales);

      const todosSeleccionados = totalSeleccionados === totalPermisos;

      idsCatalogo.forEach((id) => {
        if (todosSeleccionados) {
          siguiente.delete(id);
        } else {
          siguiente.add(id);
        }
      });

      return siguiente;
    });

    setConfirmarReset(false);
  };

  // --------------------------------------------------
  // Restaurar selección original
  // --------------------------------------------------

  const restaurarSeleccion = () => {
    setSeleccionados(new Set(seleccionInicial.current));
    setConfirmarReset(false);
  };

  // --------------------------------------------------
  // Cerrar modal
  // --------------------------------------------------

  const handleClose = () => {
    if (guardar.isPending) return;
    onClose();
  };

  // --------------------------------------------------
  // Guardar
  // --------------------------------------------------

  const handleGuardar = () => {
    if (
      !puedeGestionarDestino ||
      isLoading ||
      tieneError ||
      guardar.isPending ||
      !asignadosCargados ||
      !tieneCambios
    ) {
      return;
    }

    guardar.mutate({
      usuarioId,
      permisoIds: [...seleccionados],
    });
  };

  const puedeGuardar =
    puedeGestionarDestino &&
    !isLoading &&
    !tieneError &&
    !guardar.isPending &&
    asignadosCargados &&
    tieneCambios;

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div
      className="modal-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        className="modal-box relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden !p-0"
        role="dialog"
        aria-modal="true"
        aria-labelledby="permisos-title"
      >
        {/* ==========================================
            HEADER
        ========================================== */}

        <div
          className="shrink-0 border-b px-5 py-4 sm:px-6"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--bg-secondary)",
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--brand) 12%, transparent)",
                  color: "var(--brand)",
                }}
              >
                <ShieldCheck size={23} />
              </div>

              <div className="min-w-0">
                <h2
                  id="permisos-title"
                  className="text-lg font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Administrar permisos
                </h2>

                <p
                  className="mt-0.5 text-xs"
                  style={{ color: "var(--text-muted)" }}
                >
                  Configuración de acceso del usuario
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              disabled={guardar.isPending}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-50"
              style={{ color: "var(--text-muted)" }}
              aria-label="Cerrar modal"
            >
              <X size={20} />
            </button>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                style={{
                  backgroundColor: "var(--bg-tertiary)",
                  color: "var(--text-secondary)",
                }}
              >
                {(usuario?.nombre || "U").charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0">
                <p
                  className="truncate text-sm font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {usuario?.nombre || "Usuario"}
                </p>

                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Gestión de acceso y módulos
                </p>
              </div>
            </div>

            <div
              className="flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
              style={{
                color: puedeGestionarDestino ? "#16a34a" : "var(--text-muted)",
                backgroundColor: puedeGestionarDestino
                  ? "rgba(22,163,74,0.10)"
                  : "var(--bg-tertiary)",
              }}
            >
              {puedeGestionarDestino ? (
                <ShieldCheck size={13} />
              ) : (
                <LockKeyhole size={13} />
              )}

              {puedeGestionarDestino ? "Gestionable" : "Sin autorización"}
            </div>
          </div>
        </div>

        {/* ==========================================
            CONTENIDO
        ========================================== */}

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Sin autorización */}

          {!puedeGestionarDestino ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
                <LockKeyhole size={27} />
              </div>

              <h3
                className="font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Acceso no autorizado
              </h3>

              <p
                className="mt-2 max-w-sm text-sm"
                style={{ color: "var(--text-muted)" }}
              >
                No tienes autorización para gestionar los permisos de este
                usuario.
              </p>
            </div>
          ) : isLoading ? (
            /* Cargando */

            <div className="flex flex-col items-center justify-center py-16">
              <Loader2
                size={34}
                className="animate-spin"
                style={{ color: "var(--brand)" }}
              />

              <p
                className="mt-4 text-sm font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                Cargando configuración de permisos...
              </p>

              <p
                className="mt-1 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                Consultando catálogo y permisos asignados
              </p>
            </div>
          ) : tieneError ? (
            /* Error */

            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 text-red-500">
                <AlertCircle size={28} />
              </div>

              <h3 className="font-semibold text-red-500">
                Error al cargar los permisos
              </h3>

              <p
                className="mt-2 max-w-sm text-sm"
                style={{ color: "var(--text-muted)" }}
              >
                {mensajeError}
              </p>
            </div>
          ) : (
            /* Contenido normal */

            <>
              {/* Resumen */}

              <div
                className="mb-5 rounded-xl border p-4"
                style={{
                  borderColor: "var(--border)",
                  backgroundColor: "var(--bg-secondary)",
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p
                      className="text-xs font-semibold uppercase tracking-wide"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Permisos asignados
                    </p>

                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span
                        className="text-3xl font-bold tabular-nums"
                        style={{ color: "var(--brand)" }}
                      >
                        {totalSeleccionados}
                      </span>

                      <span
                        className="text-sm"
                        style={{ color: "var(--text-muted)" }}
                      >
                        / {totalPermisos} disponibles
                      </span>
                    </div>
                  </div>

                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor:
                        "color-mix(in srgb, var(--brand) 12%, transparent)",
                      color: "var(--brand)",
                    }}
                  >
                    <Layers3 size={23} />
                  </div>
                </div>

                <div
                  className="mt-4 h-2 overflow-hidden rounded-full"
                  style={{ backgroundColor: "var(--bg-tertiary)" }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${porcentaje}%`,
                      backgroundColor: "var(--brand)",
                    }}
                  />
                </div>

                <div className="mt-2 flex justify-between">
                  <span
                    className="text-xs"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {porcentaje}% de permisos habilitados
                  </span>

                  <span
                    className="text-xs font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {grupos.length} módulos
                  </span>
                </div>
              </div>

              {/* Búsqueda */}

              <div className="mb-4">
                <label
                  htmlFor="buscar-permiso"
                  className="mb-2 block text-sm font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Buscar permisos
                </label>

                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--text-muted)" }}
                  />

                  <input
                    id="buscar-permiso"
                    type="search"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar por descripción o código..."
                    className="input w-full !pl-10 !pr-10"
                  />

                  {busqueda && (
                    <button
                      type="button"
                      onClick={() => setBusqueda("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2"
                      style={{ color: "var(--text-muted)" }}
                      aria-label="Limpiar búsqueda"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              </div>

              {/* Acciones globales */}

              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p
                    className="text-sm font-semibold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    Módulos y permisos
                  </p>

                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    Selecciona los accesos que tendrá este usuario.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={seleccionarTodos}
                  disabled={totalPermisos === 0}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-tertiary)] disabled:opacity-40"
                  style={{ color: "var(--brand)" }}
                >
                  {totalSeleccionados === totalPermisos ? (
                    <>
                      <Minus size={14} />
                      Desmarcar todos
                    </>
                  ) : (
                    <>
                      <Check size={14} />
                      Seleccionar todos
                    </>
                  )}
                </button>
              </div>

              {/* Lista de módulos */}

              <div className="space-y-3">
                {gruposFiltrados.map((grupo) => {
                  const ids = grupo.permisos.map((p) => Number(p.permisoId));

                  const cantidadSeleccionada = ids.filter((id) =>
                    seleccionados.has(id),
                  ).length;

                  const todosSeleccionados =
                    ids.length > 0 && cantidadSeleccionada === ids.length;

                  const parcialmenteSeleccionados =
                    cantidadSeleccionada > 0 && !todosSeleccionados;

                  return (
                    <div
                      key={grupo.modulo}
                      className="overflow-hidden rounded-xl border transition-colors"
                      style={{
                        borderColor: "var(--border)",
                        backgroundColor: "var(--bg-primary)",
                      }}
                    >
                      {/* Cabecera del módulo */}

                      <div
                        className="flex items-center justify-between gap-3 px-4 py-3"
                        style={{
                          backgroundColor: "var(--bg-secondary)",
                        }}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <CheckboxGrupo
                            permisos={grupo.permisos}
                            seleccionados={seleccionados}
                            onToggle={toggleGrupo}
                            disabled={guardar.isPending}
                            nombre={grupo.modulo}
                          />

                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                            style={{
                              backgroundColor:
                                "color-mix(in srgb, var(--brand) 10%, transparent)",
                              color: "var(--brand)",
                            }}
                          >
                            <Layers3 size={18} />
                          </div>

                          <div className="min-w-0">
                            <p
                              className="truncate text-sm font-bold"
                              style={{ color: "var(--text-primary)" }}
                            >
                              {grupo.modulo}
                            </p>

                            <p
                              className="text-xs"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {ids.length} permisos
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {parcialmenteSeleccionados && (
                            <span
                              className="hidden text-xs sm:inline"
                              style={{ color: "#d97706" }}
                            >
                              Parcial
                            </span>
                          )}

                          {todosSeleccionados && (
                            <CircleCheck size={15} className="text-green-600" />
                          )}

                          <span
                            className="rounded-full px-2.5 py-1 text-xs font-bold tabular-nums"
                            style={{
                              color: todosSeleccionados
                                ? "#16a34a"
                                : "var(--text-secondary)",
                              backgroundColor: todosSeleccionados
                                ? "rgba(22,163,74,0.10)"
                                : "var(--bg-tertiary)",
                            }}
                          >
                            {cantidadSeleccionada}/{ids.length}
                          </span>
                        </div>
                      </div>

                      {/* Permisos individuales */}

                      <div>
                        {grupo.permisos.map((permiso) => {
                          const id = Number(permiso.permisoId);
                          const activo = seleccionados.has(id);

                          return (
                            <label
                              key={id}
                              className="group flex cursor-pointer items-center justify-between gap-3 border-t px-4 py-3 transition-colors hover:bg-[var(--bg-tertiary)]"
                              style={{
                                borderColor: "var(--border)",
                                opacity: guardar.isPending ? 0.6 : 1,
                              }}
                            >
                              <div className="min-w-0 flex-1">
                                <p
                                  className="truncate text-sm font-medium"
                                  style={{
                                    color: activo
                                      ? "var(--text-primary)"
                                      : "var(--text-secondary)",
                                  }}
                                >
                                  {permiso.descripcion || permiso.codigo}
                                </p>

                                <p
                                  className="mt-0.5 truncate font-mono text-xs"
                                  style={{ color: "var(--text-muted)" }}
                                >
                                  {permiso.codigo}
                                </p>
                              </div>

                              <div
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-all"
                                style={{
                                  borderColor: activo
                                    ? "#16a34a"
                                    : "var(--border)",
                                  backgroundColor: activo
                                    ? "#16a34a"
                                    : "transparent",
                                  color: "#ffffff",
                                }}
                              >
                                {activo && <Check size={15} />}
                              </div>

                              <input
                                type="checkbox"
                                className="sr-only"
                                checked={activo}
                                disabled={guardar.isPending}
                                onChange={() => togglePermiso(id)}
                              />
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {/* Sin resultados */}

                {gruposFiltrados.length === 0 && (
                  <div
                    className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <Search size={30} style={{ color: "var(--text-muted)" }} />

                    <p
                      className="mt-3 text-sm font-semibold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      No se encontraron permisos
                    </p>

                    <p
                      className="mt-1 text-xs"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Intenta con otro nombre o código.
                    </p>

                    <button
                      type="button"
                      onClick={() => setBusqueda("")}
                      className="mt-3 text-sm font-semibold"
                      style={{ color: "var(--brand)" }}
                    >
                      Limpiar búsqueda
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* ==========================================
            FOOTER FIJO
        ========================================== */}

        <div
          className="shrink-0 border-t px-5 py-4 sm:px-6"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--bg-secondary)",
          }}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-2">
              {tieneCambios ? (
                <>
                  <div className="h-2 w-2 shrink-0 rounded-full bg-amber-500" />

                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                      Cambios pendientes
                    </p>

                    <p
                      className="text-xs"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Tienes modificaciones sin guardar.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <CircleCheck size={17} className="shrink-0 text-green-600" />

                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {totalSeleccionados} permisos seleccionados
                  </p>
                </>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
              {tieneCambios && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirmarReset) {
                      restaurarSeleccion();
                    } else {
                      setConfirmarReset(true);
                    }
                  }}
                  disabled={guardar.isPending}
                  className="flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--bg-tertiary)] disabled:opacity-50"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <RotateCcw size={15} />

                  {confirmarReset ? "Confirmar restauración" : "Restaurar"}
                </button>
              )}

              <button
                type="button"
                onClick={handleClose}
                disabled={guardar.isPending}
                className="btn-secondary justify-center"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleGuardar}
                disabled={!puedeGuardar}
                className="btn-primary flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {guardar.isPending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    Guardar cambios
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
