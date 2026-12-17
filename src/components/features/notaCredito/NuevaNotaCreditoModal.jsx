import { useEffect, useMemo, useState } from "react";
import { XCircle, Trash2, Loader2, FileText, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";

import { useCreateNotaCredito } from "../../../hooks/useNotasCredito";
import { useFacturas, useFactura } from "../../../hooks/useFacturas";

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

export default function NuevaNotaCreditoModal({ onClose }) {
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

  const createNC = useCreateNotaCredito(onClose);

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
      enabled: debouncedFac.length >= 2,
    },
  );

  const facturasResultado = facturasPaged?.items ?? [];

  const {
    data: facturaCompleta,
    isLoading: loadingFactura,
    isError: errorFactura,
  } = useFactura(form.facturaId);

  const detallesFactura = useMemo(
    () => getDetallesFactura(facturaCompleta),
    [facturaCompleta],
  );

  useEffect(() => {
    if (!facturaCompleta || !form.facturaId) return;

    if (Number(facturaCompleta.facturaId) !== Number(form.facturaId)) {
      return;
    }

    setFacturaSeleccionada(facturaCompleta);

    setForm((previous) => {
      if (
        !previous ||
        Number(previous.facturaId) !== Number(facturaCompleta.facturaId) ||
        previous.detallesInicializados
      ) {
        return previous;
      }

      const detalles = getDetallesFactura(facturaCompleta)
        .map((detalle) => ({
          facturaDetalleId: detalle.facturaDetalleId,
          productoId: detalle.productoId,
          descripcion:
            detalle.productoDescripcion ??
            detalle.descripcion ??
            detalle.producto?.descripcion ??
            `Producto #${detalle.productoId ?? ""}`,
          cantidadOriginal: Number(detalle.cantidad) || 0,

          // Sustituir por cantidad restante cuando el backend la proporcione.
          cantidadDisponible: Number(detalle.cantidad) || 0,

          cantidad: Number(detalle.cantidad) || 0,
          subTotal: Number(detalle.subTotal) || 0,
          itbis: Number(detalle.itbis) || 0,
          costo: Number(detalle.costo) || 0,
          descuento: Number(detalle.descuento) || 0,
        }))
        .filter((detalle) => detalle.facturaDetalleId);

      return {
        ...previous,
        detalles,
        detallesInicializados: true,
      };
    });
  }, [facturaCompleta, form.facturaId, form.detallesInicializados]);

  const montoEstimado = useMemo(() => {
    if (!form.detalles.length) return 0;

    return form.detalles.reduce((total, detalle) => {
      const cantidad = Number(detalle.cantidad) || 0;
      const original = Number(detalle.cantidadOriginal) || 0;

      if (original <= 0) return total;

      const proporcion = cantidad / original;
      const subtotal = (Number(detalle.subTotal) || 0) * proporcion;
      const itbis = (Number(detalle.itbis) || 0) * proporcion;

      return total + subtotal + itbis;
    }, 0);
  }, [form.detalles]);

  const seleccionarFactura = (factura) => {
    setForm({
      facturaId: factura.facturaId,
      codigoModificacion: 3,
      razonModificacion: "",
      detalles: [],
      detallesInicializados: false,
    });

    setFacturaSeleccionada(factura);
    setSearchFac(`#${factura.facturaId} - ${factura.nombreCliente ?? ""}`);
    setDebouncedFac("");
  };

  const cambiarModificacion = (codigo) => {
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
    setForm((previous) => {
      const detalles = [...previous.detalles];
      detalles[index] = { ...detalles[index], cantidad: value };
      return { ...previous, detalles };
    });
  };

  const quitarDetalle = (index) => {
    setForm((previous) => ({
      ...previous,
      detalles: previous.detalles.filter(
        (_, currentIndex) => currentIndex !== index,
      ),
    }));
  };

  const handleBuscarFactura = (value) => {
    setSearchFac(value);

    if (!value.trim()) {
      setForm((previous) => ({
        ...previous,
        facturaId: "",
        detalles: [],
        detallesInicializados: false,
      }));
      setFacturaSeleccionada(null);
    }
  };

  const handleSubmit = () => {
    if (!form.facturaId) {
      return toast.error("Seleccione una factura");
    }

    if (!form.razonModificacion.trim()) {
      return toast.error("Escriba la razón de la modificación");
    }

    if (!form.detalles.length) {
      return toast.error(
        "La factura no tiene detalles disponibles para acreditar",
      );
    }

    const detallesInvalidos = form.detalles.some((detalle) => {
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
      const cantidadTotal = form.detalles.reduce(
        (sum, detalle) => sum + Number(detalle.cantidad),
        0,
      );

      const cantidadDisponibleTotal = form.detalles.reduce(
        (sum, detalle) => sum + Number(detalle.cantidadDisponible),
        0,
      );

      if (Math.abs(cantidadTotal - cantidadDisponibleTotal) > 0.000001) {
        return toast.error(
          "La anulación total debe incluir todas las cantidades disponibles.",
        );
      }
    }

    const payload = {
      facturaId: Number(form.facturaId),
      codigoModificacion: Number(form.codigoModificacion),
      razonModificacion: form.razonModificacion.trim(),
      detalles: form.detalles.map((detalle) => ({
        facturaDetalleId: Number(detalle.facturaDetalleId),
        cantidad: Number(detalle.cantidad),
      })),
    };

    createNC.mutate(payload);
  };

  const mostrarDropdownFacturas =
    debouncedFac.length >= 2 && !form.facturaId && searchFac !== "";

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2
              className="text-lg font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Nueva Nota de Crédito
            </h2>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Seleccione la factura y las líneas que desea acreditar.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-icon"
            disabled={createNC.isPending}
          >
            <XCircle size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label">Factura original</label>
            <input
              type="text"
              className="input"
              placeholder="Buscar factura # o cliente (mín. 2 caracteres)..."
              value={searchFac}
              onChange={(event) => handleBuscarFactura(event.target.value)}
              disabled={createNC.isPending}
            />

            {mostrarDropdownFacturas && (
              <div
                className="mt-1 rounded-lg border shadow-lg max-h-60 overflow-y-auto"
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

            {facturaSeleccionada && (
              <div
                className="mt-2 p-3 rounded-lg border text-sm"
                style={{
                  borderColor: "var(--border)",
                  backgroundColor: "var(--bg-tertiary)",
                }}
              >
                <div className="flex items-center gap-2 font-semibold">
                  <FileText size={15} />
                  Factura #{facturaSeleccionada.facturaId}
                </div>
                <p className="mt-1">{facturaSeleccionada.nombreCliente}</p>
                <p
                  className="mt-1 font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Total actual: {fmt(facturaSeleccionada.total)}
                </p>
              </div>
            )}
          </div>

          {form.facturaId && (
            <>
              {loadingFactura ? (
                <div
                  className="flex items-center gap-2 py-5 text-sm"
                  style={{ color: "var(--text-muted)" }}
                >
                  <Loader2 size={16} className="animate-spin" />
                  Cargando detalles de la factura...
                </div>
              ) : errorFactura ? (
                <p className="text-sm text-red-500">
                  No se pudieron cargar los detalles de la factura.
                </p>
              ) : (
                <>
                  <div>
                    <label className="label">Tipo de modificación</label>
                    <select
                      className="input"
                      value={form.codigoModificacion}
                      onChange={(event) =>
                        cambiarModificacion(event.target.value)
                      }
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

                  <div>
                    <label className="label">Razón de modificación</label>
                    <textarea
                      className="input min-h-20 resize-y"
                      maxLength={90}
                      placeholder="Explique el motivo de la nota de crédito..."
                      value={form.razonModificacion}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          razonModificacion: event.target.value,
                        }))
                      }
                    />
                    <p
                      className="text-xs text-right mt-1"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {form.razonModificacion.length}/90
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="label mb-0">
                        Detalles de la factura
                      </label>
                      <span
                        className="text-xs"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {form.detalles.length} líneas
                      </span>
                    </div>

                    {!form.detallesInicializados ? (
                      <div className="py-4 text-sm text-center">
                        Preparando detalles...
                      </div>
                    ) : form.detalles.length === 0 ? (
                      <div
                        className="p-3 rounded-lg text-sm"
                        style={{
                          backgroundColor: "var(--bg-tertiary)",
                          color: "var(--text-muted)",
                        }}
                      >
                        Esta factura no tiene cantidades disponibles para
                        acreditar.
                      </div>
                    ) : (
                      <div className="space-y-2">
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
                                  Disponible: {detalle.cantidadDisponible}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => quitarDetalle(index)}
                                className="btn-ghost btn-icon btn-sm text-red-500"
                                title="Quitar línea"
                                disabled={Number(form.codigoModificacion) === 1}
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
                                disabled={Number(form.codigoModificacion) === 1}
                                onChange={(event) =>
                                  cambiarCantidad(index, event.target.value)
                                }
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {Number(form.codigoModificacion) === 1 && (
                    <div
                      className="p-3 rounded-lg flex gap-2 text-xs"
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

                  <div
                    className="p-3 rounded-lg border"
                    style={{
                      borderColor: "var(--border)",
                      backgroundColor: "var(--bg-tertiary)",
                    }}
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">
                        Monto estimado de la nota
                      </span>
                      <span className="text-lg font-bold">
                        {fmt(montoEstimado)}
                      </span>
                    </div>
                    <p
                      className="text-xs mt-1"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Es una estimación proporcional. El servidor calcula los
                      importes definitivos.
                    </p>
                  </div>
                </>
              )}
            </>
          )}

          {createNC.isError && (
            <div
              className="p-3 rounded-lg flex gap-2 text-sm border border-red-500/40"
              style={{
                backgroundColor: "rgba(239,68,68,0.1)",
                color: "#ef4444",
              }}
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{obtenerMensajeError(createNC.error)}</span>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={handleSubmit}
              className="btn-primary flex-1"
              disabled={
                createNC.isPending ||
                !form.facturaId ||
                loadingFactura ||
                !form.detallesInicializados
              }
            >
              {createNC.isPending ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Creando...
                </>
              ) : (
                "Crear Nota de Crédito"
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="btn-secondary"
              disabled={createNC.isPending}
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
