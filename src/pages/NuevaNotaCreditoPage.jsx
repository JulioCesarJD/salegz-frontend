import { useEffect, useState } from "react";
import {
  Trash2,
  Loader2,
  FileText,
  AlertCircle,
  ArrowLeft,
  Search,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import {
  useCreateNotaCredito,
  useNotaCredito,
  useActualizarNotaCredito,
} from "../hooks/useNotasCredito";
import { useFacturas, useFactura } from "../hooks/useFacturas";

const MODIFICACIONES = [
  {
    codigo: 1,
    label: "Anulación total",
    descripcion: "Anula el importe pendiente de la factura original.",
  },
  {
    codigo: 3,
    label: "Corrección de montos",
    descripcion: "Devoluciones, descuentos o ajustes de importes.",
  },
];

const fmt = (value) =>
  new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
  }).format(Number(value) || 0);

const getDetallesFactura = (factura) => {
  if (!factura) return [];

  return factura.detalles ?? factura.facturaDetalles ?? factura.items ?? [];
};

const normalizarEstado = (estado) =>
  String(estado ?? "")
    .trim()
    .toUpperCase();

const puedeEditarNota = (nota) =>
  ["BORRADOR", "RECHAZADO"].includes(normalizarEstado(nota?.estadoComprobante));

const obtenerMensajeError = (error) => {
  const data = error?.response?.data;

  if (typeof data === "string") return data;

  if (data) {
    return (
      data.detail ||
      data.message ||
      data.error ||
      data.title ||
      data.mensaje ||
      error?.message ||
      "No se pudo procesar la nota de crédito."
    );
  }

  return error?.message || "Ocurrió un error inesperado.";
};

const obtenerCantidad = (valor, fallback = 0) => {
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : fallback;
};

export default function NuevaNotaCreditoPage() {
  const navigate = useNavigate();
  const { notaCreditoId } = useParams();

  const esEdicion = Boolean(notaCreditoId);
  const idNota = esEdicion ? Number(notaCreditoId) : undefined;

  const [searchFac, setSearchFac] = useState("");
  const [debouncedFac, setDebouncedFac] = useState("");
  const [facturaSeleccionada, setFacturaSeleccionada] = useState(null);

  const [form, setForm] = useState({
    facturaId: "",
    codigoModificacion: 3,
    razonModificacion: "",
    detalles: [],
    detallesInicializados: false,
  });

  // =========================================================
  // CONSULTAR NOTA EXISTENTE
  // =========================================================

  const {
    data: notaExistente,
    isLoading: loadingNota,
    isError: errorNota,
  } = useNotaCredito(idNota);

  const estadoPermitido = !esEdicion || puedeEditarNota(notaExistente);

  const notaBloqueada =
    esEdicion && notaExistente && !puedeEditarNota(notaExistente);

  // =========================================================
  // MUTACIONES
  // =========================================================

  const createNC = useCreateNotaCredito(() => {
    navigate("/notas-credito");
  });

  const actualizarNC = useActualizarNotaCredito(() => {
    navigate("/notas-credito");
  });

  const guardando = createNC.isPending || actualizarNC.isPending;

  const volverAlListado = () => {
    navigate("/notas-credito");
  };

  // =========================================================
  // INICIALIZAR DATOS DE LA NOTA EN MODO EDICIÓN
  // =========================================================

  useEffect(() => {
    if (!esEdicion || !notaExistente) return;

    if (Number(notaExistente.notaCreditoId) !== idNota) return;

    setForm({
      facturaId: String(notaExistente.facturaId),
      codigoModificacion: Number(notaExistente.codigoModificacion) || 3,
      razonModificacion: notaExistente.razonModificacion ?? "",
      detalles: [],
      detallesInicializados: false,
    });

    setSearchFac(`Factura #${notaExistente.facturaId}`);
  }, [esEdicion, notaExistente, idNota]);

  // =========================================================
  // BÚSQUEDA DE FACTURAS
  // =========================================================

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedFac(searchFac.trim());
    }, 300);

    return () => clearTimeout(timeout);
  }, [searchFac]);

  const { data: facturasPaged, isFetching: loadingFacturas } = useFacturas(
    {
      search: debouncedFac,
      page: 1,
      pageSize: 20,
    },
    {
      enabled: debouncedFac.length >= 2 && !form.facturaId,
    },
  );

  const facturasResultado = facturasPaged?.items ?? [];

  // =========================================================
  // CARGAR FACTURA SELECCIONADA
  // =========================================================

  const {
    data: facturaCompleta,
    isLoading: loadingFactura,
    isError: errorFactura,
  } = useFactura(form.facturaId);

  useEffect(() => {
    if (!form.facturaId || !facturaCompleta) return;

    if (Number(facturaCompleta.facturaId) !== Number(form.facturaId)) {
      return;
    }

    // En edición esperamos a que la nota esté cargada.
    if (esEdicion && !notaExistente) return;

    setFacturaSeleccionada(facturaCompleta);

    setForm((previous) => {
      if (
        Number(previous.facturaId) !== Number(facturaCompleta.facturaId) ||
        previous.detallesInicializados
      ) {
        return previous;
      }

      const detallesNota = notaExistente?.detalles ?? [];

      const detalles = getDetallesFactura(facturaCompleta)
        .map((detalle) => {
          const facturaDetalleId = Number(detalle.facturaDetalleId);

          const detalleNota = detallesNota.find(
            (item) =>
              Number(
                item.facturaDetalleId ?? item.facturaDetalle?.facturaDetalleId,
              ) === facturaDetalleId,
          );

          const cantidadOriginal = obtenerCantidad(detalle.cantidad);

          const cantidadActual = obtenerCantidad(detalleNota?.cantidad);

          /*
           * En edición se devuelve a la disponibilidad la cantidad
           * que ya pertenece a esta nota.
           *
           * Esto presupone que cantidadDisponible incluye el descuento
           * de la nota que estamos editando.
           */
          const disponibleBackend = Number(detalle.cantidadDisponible);

          const cantidadDisponible = Number.isFinite(disponibleBackend)
            ? disponibleBackend + cantidadActual
            : cantidadOriginal;

          return {
            notaCreditoDetalleId: detalleNota?.notaCreditoDetalleId ?? null,

            facturaDetalleId,
            productoId: detalle.productoId,

            descripcion:
              detalle.productoDescripcion ??
              detalle.descripcion ??
              detalle.producto?.descripcion ??
              detalleNota?.productoDescripcion ??
              `Producto #${detalle.productoId ?? ""}`,

            cantidadOriginal,
            cantidadDisponible,
            cantidad: cantidadActual,

            subTotal: obtenerCantidad(detalle.subTotal),
            itbis: obtenerCantidad(detalle.itbis),
            costo: obtenerCantidad(detalle.costo),
            descuento: obtenerCantidad(detalle.descuento),
          };
        })
        .filter(
          (detalle) =>
            detalle.facturaDetalleId && detalle.cantidadDisponible > 0,
        );

      return {
        ...previous,
        detalles,
        detallesInicializados: true,
      };
    });
  }, [facturaCompleta, form.facturaId, esEdicion, notaExistente]);

  // =========================================================
  // CÁLCULO DEL MONTO ESTIMADO
  // =========================================================

  const montoEstimado = form.detalles.reduce((total, detalle) => {
    const cantidad = Number(detalle.cantidad) || 0;
    const original = Number(detalle.cantidadOriginal) || 0;

    if (original <= 0) return total;

    const proporcion = cantidad / original;

    const subtotal = (Number(detalle.subTotal) || 0) * proporcion;
    const itbis = (Number(detalle.itbis) || 0) * proporcion;

    return total + subtotal + itbis;
  }, 0);

  // =========================================================
  // SELECCIONAR FACTURA
  // =========================================================

  const seleccionarFactura = (factura) => {
    if (esEdicion) return;

    setForm({
      facturaId: String(factura.facturaId),
      codigoModificacion: 3,
      razonModificacion: "",
      detalles: [],
      detallesInicializados: false,
    });

    setFacturaSeleccionada(factura);

    setSearchFac(`#${factura.facturaId} - ${factura.nombreCliente ?? ""}`);

    setDebouncedFac("");
  };

  const handleBuscarFactura = (value) => {
    if (esEdicion) return;

    setSearchFac(value);

    if (!value.trim()) {
      setForm({
        facturaId: "",
        codigoModificacion: 3,
        razonModificacion: "",
        detalles: [],
        detallesInicializados: false,
      });

      setFacturaSeleccionada(null);
    }
  };

  // =========================================================
  // MODIFICACIÓN
  // =========================================================

  const cambiarModificacion = (codigo) => {
    if (guardando || !estadoPermitido) return;

    setForm((previous) => {
      const detalles = previous.detalles.map((detalle) => ({
        ...detalle,
        cantidad:
          Number(codigo) === 1 ? detalle.cantidadDisponible : detalle.cantidad,
      }));

      return {
        ...previous,
        codigoModificacion: Number(codigo),
        detalles,
      };
    });
  };

  const cambiarCantidad = (index, value) => {
    if (guardando || !estadoPermitido) return;

    setForm((previous) => {
      const detalles = [...previous.detalles];

      detalles[index] = {
        ...detalles[index],
        cantidad: value,
      };

      return {
        ...previous,
        detalles,
      };
    });
  };

  const quitarDetalle = (index) => {
    if (guardando || !estadoPermitido) return;

    setForm((previous) => ({
      ...previous,
      detalles: previous.detalles.filter(
        (_, currentIndex) => currentIndex !== index,
      ),
    }));
  };

  // =========================================================
  // GUARDAR NOTA DE CRÉDITO
  // =========================================================

  const handleSubmit = () => {
    if (guardando) return;

    if (esEdicion && !estadoPermitido) {
      return toast.error(
        "Esta nota de crédito no se puede editar por su estado actual.",
      );
    }

    if (!form.facturaId) {
      return toast.error("Seleccione una factura.");
    }

    if (!form.razonModificacion.trim()) {
      return toast.error("Escriba la razón de la modificación.");
    }

    const detallesValidos = form.detalles.filter(
      (detalle) => Number(detalle.cantidad) > 0,
    );

    if (!detallesValidos.length) {
      return toast.error(
        "Debe incluir al menos una línea con cantidad a acreditar.",
      );
    }

    const detallesInvalidos = detallesValidos.some((detalle) => {
      const cantidad = Number(detalle.cantidad);
      const disponible = Number(detalle.cantidadDisponible);

      return (
        !Number.isFinite(cantidad) ||
        cantidad <= 0 ||
        cantidad > disponible ||
        !detalle.facturaDetalleId
      );
    });

    if (detallesInvalidos) {
      return toast.error(
        "Revise las cantidades. No pueden superar la cantidad disponible de la factura.",
      );
    }

    if (Number(form.codigoModificacion) === 1) {
      const cantidadesInvalidas = form.detalles.some(
        (detalle) =>
          Math.abs(
            Number(detalle.cantidad) - Number(detalle.cantidadDisponible),
          ) > 0.000001,
      );

      if (cantidadesInvalidas) {
        return toast.error(
          "La anulación total debe incluir todas las cantidades disponibles.",
        );
      }
    }

    const detallesPayload = detallesValidos.map((detalle) => ({
      facturaDetalleId: Number(detalle.facturaDetalleId),
      cantidad: Number(detalle.cantidad),
    }));

    const payload = {
      codigoModificacion: Number(form.codigoModificacion),
      razonModificacion: form.razonModificacion.trim(),
      detalles: detallesPayload,
    };

    if (esEdicion) {
      /*
       * Actualización:
       * La factura original no se modifica.
       *
       * Este formato presupone que useActualizarNotaCredito recibe
       * { notaCreditoId, data }.
       */
      actualizarNC.mutate({
        notaCreditoId: idNota,
        data: payload,
      });

      return;
    }

    createNC.mutate({
      facturaId: Number(form.facturaId),
      ...payload,
    });
  };

  const mostrarDropdownFacturas =
    debouncedFac.length >= 2 && !form.facturaId && searchFac !== "";

  // =========================================================
  // ESTADOS DE CARGA Y ERROR DE EDICIÓN
  // =========================================================

  if (esEdicion && loadingNota) {
    return (
      <div className="card p-8 flex justify-center items-center gap-2">
        <Loader2 size={20} className="animate-spin" />
        Cargando nota de crédito...
      </div>
    );
  }

  if (esEdicion && (errorNota || !notaExistente)) {
    return (
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-2 text-red-500">
          <AlertCircle size={20} />
          <p>No se pudo cargar la nota de crédito.</p>
        </div>

        <button
          type="button"
          onClick={volverAlListado}
          className="btn-secondary"
        >
          <ArrowLeft size={16} className="inline mr-2" />
          Volver al listado
        </button>
      </div>
    );
  }

  // =========================================================
  // PANTALLA
  // =========================================================

  return (
    <div className="space-y-4 sm:space-y-5 px-4 sm:px-0 animate-fade-in">
      {/* ENCABEZADO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={volverAlListado}
            className="btn-icon mt-1"
            disabled={guardando}
            title="Volver a notas de crédito"
          >
            <ArrowLeft size={19} />
          </button>

          <div>
            <h1 className="page-title">
              {esEdicion ? "Editar Nota de Crédito" : "Nueva Nota de Crédito"}
            </h1>

            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              {esEdicion
                ? `Modificando nota de crédito #${notaCreditoId}.`
                : "Seleccione la factura y las líneas que desea acreditar."}
            </p>
          </div>
        </div>
      </div>

      {/* NOTA NO EDITABLE */}
      {notaBloqueada && (
        <div
          className="rounded-lg border p-4 flex gap-3 text-sm"
          style={{
            backgroundColor: "rgba(239,68,68,0.08)",
            borderColor: "rgba(239,68,68,0.35)",
            color: "#dc2626",
          }}
        >
          <AlertCircle size={19} className="shrink-0 mt-0.5" />

          <div>
            <p className="font-semibold">
              Esta nota de crédito no se puede editar.
            </p>
            <p className="mt-1">
              Estado actual: {notaExistente.estadoComprobante || "Sin estado"}.
              Solo se permite editar notas en estado BORRADOR o RECHAZADO.
            </p>
          </div>
        </div>
      )}

      {/* CONTENIDO */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* FORMULARIO PRINCIPAL */}
        <div className="xl:col-span-2 space-y-4">
          {/* FACTURA ORIGINAL */}
          <div className="card p-4 sm:p-5">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <FileText size={17} />
              Factura original
            </h2>

            <div className="relative">
              <label className="label">Buscar factura</label>

              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: "var(--text-muted)" }}
                />

                <input
                  type="text"
                  className="input pl-9"
                  placeholder="Buscar factura # o cliente (mín. 2 caracteres)..."
                  value={searchFac}
                  onChange={(event) => handleBuscarFactura(event.target.value)}
                  disabled={esEdicion || guardando || notaBloqueada}
                />
              </div>

              {mostrarDropdownFacturas && (
                <div
                  className="absolute z-20 mt-1 w-full rounded-lg border shadow-lg max-h-60 overflow-y-auto"
                  style={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border)",
                  }}
                >
                  {loadingFacturas ? (
                    <div className="px-3 py-3 text-sm flex items-center gap-2">
                      <Loader2 size={14} className="animate-spin" />
                      Buscando facturas...
                    </div>
                  ) : facturasResultado.length === 0 ? (
                    <div
                      className="px-3 py-3 text-sm"
                      style={{ color: "var(--text-muted)" }}
                    >
                      No se encontraron facturas.
                    </div>
                  ) : (
                    facturasResultado.slice(0, 10).map((factura) => (
                      <button
                        key={factura.facturaId}
                        type="button"
                        className="w-full text-left px-3 py-2 text-sm hover:bg-[var(--bg-tertiary)]"
                        onClick={() => seleccionarFactura(factura)}
                      >
                        <div className="font-semibold">
                          Factura #{factura.facturaId}
                        </div>

                        <div
                          className="text-xs"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {factura.nombreCliente} — {fmt(factura.total)}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {facturaSeleccionada && (
              <div
                className="mt-4 p-3 rounded-lg border"
                style={{
                  borderColor: "var(--border)",
                  backgroundColor: "var(--bg-tertiary)",
                }}
              >
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <FileText size={15} />
                  Factura #{facturaSeleccionada.facturaId}
                </div>

                <p className="mt-1 text-sm">
                  {facturaSeleccionada.nombreCliente}
                </p>

                <div className="flex justify-between items-center mt-2 text-sm">
                  <span style={{ color: "var(--text-muted)" }}>
                    Total de factura
                  </span>

                  <strong>{fmt(facturaSeleccionada.total)}</strong>
                </div>
              </div>
            )}
          </div>

          {/* DETALLES DE LA FACTURA */}
          {form.facturaId && (
            <>
              {loadingFactura || !form.detallesInicializados ? (
                <div className="card p-6 flex justify-center items-center gap-2 text-sm">
                  <Loader2 size={18} className="animate-spin" />
                  Cargando detalles de la factura...
                </div>
              ) : errorFactura ? (
                <div className="card p-4 text-sm text-red-500">
                  No se pudieron cargar los detalles de la factura.
                </div>
              ) : (
                <>
                  {/* TIPO DE MODIFICACIÓN */}
                  <div className="card p-4 sm:p-5 space-y-4">
                    <div>
                      <label className="label">Tipo de modificación</label>

                      <select
                        className="input"
                        value={form.codigoModificacion}
                        onChange={(event) =>
                          cambiarModificacion(event.target.value)
                        }
                        disabled={guardando || notaBloqueada}
                      >
                        {MODIFICACIONES.map((item) => (
                          <option key={item.codigo} value={item.codigo}>
                            {item.codigo} - {item.label}
                          </option>
                        ))}
                      </select>

                      <p
                        className="text-xs mt-1"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {
                          MODIFICACIONES.find(
                            (item) =>
                              item.codigo === Number(form.codigoModificacion),
                          )?.descripcion
                        }
                      </p>
                    </div>

                    {/* RAZÓN */}
                    <div>
                      <label className="label">Razón de modificación</label>

                      <textarea
                        className="input min-h-24 resize-y"
                        maxLength={90}
                        placeholder="Explique el motivo de la nota de crédito..."
                        value={form.razonModificacion}
                        onChange={(event) =>
                          setForm((previous) => ({
                            ...previous,
                            razonModificacion: event.target.value,
                          }))
                        }
                        disabled={guardando || notaBloqueada}
                      />

                      <p
                        className="text-xs text-right mt-1"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {form.razonModificacion.length}/90
                      </p>
                    </div>
                  </div>

                  {/* PRODUCTOS */}
                  <div className="card p-4 sm:p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-semibold">Detalles de la factura</h2>

                      <span
                        className="text-xs"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {form.detalles.length} líneas
                      </span>
                    </div>

                    {form.detalles.length === 0 ? (
                      <div
                        className="p-4 rounded-lg text-sm text-center"
                        style={{
                          backgroundColor: "var(--bg-tertiary)",
                          color: "var(--text-muted)",
                        }}
                      >
                        Esta factura no tiene cantidades disponibles para
                        acreditar.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {form.detalles.map((detalle, index) => (
                          <div
                            key={detalle.facturaDetalleId}
                            className="p-3 rounded-lg border"
                            style={{
                              borderColor: "var(--border)",
                              backgroundColor: "var(--bg-tertiary)",
                            }}
                          >
                            <div className="flex items-start gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold">
                                  {detalle.descripcion}
                                </p>

                                <p
                                  className="text-xs mt-1"
                                  style={{ color: "var(--text-muted)" }}
                                >
                                  Disponible para esta nota:{" "}
                                  {detalle.cantidadDisponible}
                                </p>

                                {esEdicion && detalle.cantidad > 0 && (
                                  <p className="text-xs text-blue-500 mt-1">
                                    Cantidad acreditada anteriormente:{" "}
                                    {detalle.cantidad}
                                  </p>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => quitarDetalle(index)}
                                className="btn-ghost btn-icon btn-sm text-red-500"
                                title="Quitar línea"
                                disabled={
                                  guardando ||
                                  notaBloqueada ||
                                  Number(form.codigoModificacion) === 1
                                }
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-3 mt-3">
                              <label className="text-xs">
                                Cantidad a acreditar
                              </label>

                              <input
                                type="number"
                                min="0"
                                max={detalle.cantidadDisponible}
                                step="0.01"
                                className="input w-28 text-right py-1"
                                value={detalle.cantidad}
                                disabled={
                                  guardando ||
                                  notaBloqueada ||
                                  Number(form.codigoModificacion) === 1
                                }
                                onChange={(event) =>
                                  cambiarCantidad(index, event.target.value)
                                }
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {Number(form.codigoModificacion) === 1 && (
                      <div
                        className="mt-4 p-3 rounded-lg flex gap-2 text-xs"
                        style={{
                          backgroundColor: "var(--bg-tertiary)",
                          color: "var(--text-muted)",
                        }}
                      >
                        <AlertCircle size={16} className="shrink-0" />
                        La anulación total incluye todas las cantidades
                        disponibles de las líneas cargadas.
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {/* RESUMEN */}
        <div className="space-y-4">
          <div className="card p-4 sm:p-5 xl:sticky xl:top-4">
            <h2 className="font-semibold mb-4">Resumen de nota de crédito</h2>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <span style={{ color: "var(--text-muted)" }}>Factura</span>

                <strong>
                  {form.facturaId ? `#${form.facturaId}` : "Sin seleccionar"}
                </strong>
              </div>

              <div className="flex justify-between gap-3">
                <span style={{ color: "var(--text-muted)" }}>Tipo</span>

                <strong>
                  {MODIFICACIONES.find(
                    (item) => item.codigo === Number(form.codigoModificacion),
                  )?.label ?? "—"}
                </strong>
              </div>

              <div className="flex justify-between gap-3">
                <span style={{ color: "var(--text-muted)" }}>Líneas</span>

                <strong>{form.detalles.length}</strong>
              </div>

              <div
                className="border-t pt-3"
                style={{ borderColor: "var(--border)" }}
              >
                <p
                  className="text-xs mb-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  Monto estimado de la nota
                </p>

                <p className="text-2xl font-extrabold">{fmt(montoEstimado)}</p>

                <p
                  className="text-xs mt-2"
                  style={{ color: "var(--text-muted)" }}
                >
                  Es una estimación proporcional. El servidor calcula los
                  importes definitivos.
                </p>
              </div>
            </div>

            {(createNC.isError || actualizarNC.isError) && (
              <div
                className="mt-4 p-3 rounded-lg flex gap-2 text-sm border border-red-500/40"
                style={{
                  backgroundColor: "rgba(239,68,68,0.1)",
                  color: "#ef4444",
                }}
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5" />

                <span>
                  {obtenerMensajeError(
                    esEdicion ? actualizarNC.error : createNC.error,
                  )}
                </span>
              </div>
            )}

            <div className="space-y-2 mt-5">
              <button
                type="button"
                onClick={handleSubmit}
                className="btn-primary w-full flex items-center justify-center gap-2"
                disabled={
                  guardando ||
                  !estadoPermitido ||
                  !form.facturaId ||
                  loadingFactura ||
                  !form.detallesInicializados ||
                  form.detalles.length === 0
                }
              >
                {guardando ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    {esEdicion ? "Actualizando nota..." : "Creando nota..."}
                  </>
                ) : esEdicion ? (
                  "Guardar cambios"
                ) : (
                  "Crear Nota de Crédito"
                )}
              </button>

              <button
                type="button"
                onClick={volverAlListado}
                className="btn-secondary w-full"
                disabled={guardando}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
