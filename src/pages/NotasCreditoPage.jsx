import { useState } from "react";
import {
  XCircle,
  Loader2,
  Eye,
  Printer,
  AlertTriangle,
  Pencil,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useNotasCredito, useNotaCredito } from "../hooks/useNotasCredito";
// import NuevaNotaCreditoModal from "../components/features/notaCredito/NuevaNotaCreditoModal";

const fmt = (value) =>
  new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
  }).format(Number(value) || 0);

const estadosConfig = {
  ACEPTADO: {
    className: "bg-green-500/10 text-green-600 border-green-500/20",
    dot: "bg-green-500",
  },
  RECHAZADO: {
    className: "bg-red-500/10 text-red-600 border-red-500/20",
    dot: "bg-red-500",
  },
  FALLIDO: {
    className: "bg-red-500/10 text-red-600 border-red-500/20",
    dot: "bg-red-500",
  },
  PENDIENTE: {
    className: "bg-amber-500/10 text-amber-600 border-amber-500/20",
    dot: "bg-amber-500",
  },
  "EN PROCESO": {
    className: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    dot: "bg-blue-500",
  },
  "ACEPTADO CONDICIONAL": {
    className: "bg-lime-400/10 text-lime-600 border-lime-500/20",
    dot: "bg-lime-500",
  },
};

const normalizarEstado = (estado) =>
  String(estado ?? "")
    .trim()
    .toUpperCase();

const EstadoBadge = ({ estado }) => {
  const estadoNormalizado = normalizarEstado(estado);
  const config = estadosConfig[estadoNormalizado] ?? {
    className: "bg-gray-500/10 text-gray-600 border-gray-500/20",
    dot: "bg-gray-500",
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium ${config.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {estado || "Sin estado"}
    </span>
  );
};

// Extrae el código de seguridad desde logDgii (ej: "pendiente|hbJ1B6|...")
const obtenerCodigoSeguridad = (logDgii) => {
  if (!logDgii) return "—";
  const partes = String(logDgii).split("|");
  return partes[1]?.trim() || "—";
};

const capitalizar = (texto) => {
  if (!texto) return "—";
  const str = String(texto).trim();
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

const puedeEditarNota = (nota) => {
  const estado = normalizarEstado(nota.estadoComprobante);

  return ["BORRADOR", "RECHAZADO"].includes(estado);
};

export function NotasCreditoPage() {
  // const [mostrarModalNueva, setMostrarModalNueva] = useState(false);
  const navigate = useNavigate();
  const [notaSeleccionadaId, setNotaSeleccionadaId] = useState(null);

  const {
    data: notaDetalle,
    isLoading: loadingNotaDetalle,
    isError: errorNotaDetalle,
  } = useNotaCredito(notaSeleccionadaId);

  const {
    data: notasPaged,
    isLoading,
    isError,
  } = useNotasCredito({
    page: 1,
    pageSize: 50,
  });

  const notas = notasPaged?.items ?? [];

  const montoTotalNC = notas.reduce(
    (total, nota) => total + (Number(nota.total) || 0),
    0,
  );

  const cerrarDetalle = () => setNotaSeleccionadaId(null);

  const handleImprimir = () => {
    if (notaDetalle?.urlDgii) {
      window.open(notaDetalle.urlDgii, "_blank", "noopener,noreferrer");
      return;
    }
    window.print();
  };

  return (
    <div className="space-y-4 sm:space-y-5 px-4 sm:px-0 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="page-title">Notas de Crédito</h1>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            {notas.length} registros
          </p>
        </div>

        {/* <button
          type="button"
          onClick={() => setMostrarModalNueva(true)}
          className="btn-primary w-full sm:w-auto"
        >
          <span className="mr-2">+</span>
          Nueva Nota de Crédito
        </button> */}

        <button
          type="button"
          onClick={() => navigate("/notas-credito/nueva")}
          className="btn-primary w-full sm:w-auto"
        >
          <span className="mr-2">+</span>
          Nueva Nota de Crédito
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          ["Total", notas.length, "var(--text-primary)"],
          [
            "Aceptadas",
            notas.filter((nota) =>
              String(nota.estadoComprobante ?? "")
                .toLowerCase()
                .includes("acept"),
            ).length,
            "#22c55e",
          ],
          ["Monto NC", fmt(montoTotalNC), "#f59e0b"],
        ].map(([label, value, color]) => (
          <div key={label} className="card text-center py-3">
            <p className="text-lg sm:text-xl font-extrabold" style={{ color }}>
              {value}
            </p>
            <p
              className="text-[10px] sm:text-xs mt-0.5"
              style={{ color: "var(--text-muted)" }}
            >
              {label}
            </p>
          </div>
        ))}
      </div>

      <div className="tbl-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>#</th>
              <th>Comprobante</th>
              <th>Factura</th>
              <th>Total</th>
              <th>ITBIS</th>
              <th>Razón</th>
              <th>Estado</th>
              <th>Fecha</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan="9" className="text-center py-8">
                  Cargando notas de crédito...
                </td>
              </tr>
            ) : isError ? (
              <tr>
                <td colSpan="9" className="text-center py-8 text-red-500">
                  No se pudieron cargar las notas de crédito.
                </td>
              </tr>
            ) : notas.length === 0 ? (
              <tr>
                <td
                  colSpan="9"
                  className="text-center py-8"
                  style={{ color: "var(--text-muted)" }}
                >
                  Sin notas de crédito
                </td>
              </tr>
            ) : (
              notas.map((nota) => (
                <tr key={nota.notaCreditoId}>
                  <td className="font-medium">#{nota.notaCreditoId}</td>
                  <td className="text-sm">{nota.comprobante || "—"}</td>
                  <td>#{nota.facturaId}</td>
                  <td className="font-semibold">{fmt(nota.total)}</td>
                  <td className="text-sm">{fmt(nota.itbis)}</td>
                  <td
                    className="text-xs"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {nota.razonModificacion || "—"}
                  </td>
                  <td>
                    <EstadoBadge estado={nota.estadoComprobante} />
                  </td>
                  <td>
                    {nota.fecha
                      ? new Date(nota.fecha).toLocaleDateString("es-DO")
                      : "—"}
                  </td>
                  {/* <td>
                    <button
                      type="button"
                      className="btn-icon"
                      title="Ver nota de crédito"
                      onClick={() => setNotaSeleccionadaId(nota.notaCreditoId)}
                    >
                      <Eye size={16} />
                    </button>
                  </td> */}
                  <td>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        className="btn-icon"
                        title="Ver nota de crédito"
                        onClick={() =>
                          setNotaSeleccionadaId(nota.notaCreditoId)
                        }
                      >
                        <Eye size={16} />
                      </button>

                      {puedeEditarNota(nota) && (
                        <button
                          type="button"
                          className="btn-icon"
                          title="Editar nota de crédito"
                          onClick={() =>
                            navigate(
                              `/notas-credito/editar/${nota.notaCreditoId}`,
                            )
                          }
                        >
                          <Pencil size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* {mostrarModalNueva && (
        <NuevaNotaCreditoModal onClose={() => setMostrarModalNueva(false)} />
      )} */}

      {notaSeleccionadaId !== null && (
        <div className="modal-overlay" onClick={cerrarDetalle}>
          <div
            className="modal-box max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-lg font-bold">
                  Detalle de Nota de Crédito
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Nota #{notaSeleccionadaId}
                </p>
              </div>

              <button
                type="button"
                className="btn-icon"
                onClick={cerrarDetalle}
              >
                <XCircle size={18} />
              </button>
            </div>

            {loadingNotaDetalle ? (
              <div className="py-8 flex justify-center items-center gap-2">
                <Loader2 size={18} className="animate-spin" />
                Cargando nota...
              </div>
            ) : errorNotaDetalle || !notaDetalle ? (
              <p className="text-sm text-red-500 py-4">
                No se pudo cargar la nota de crédito.
              </p>
            ) : (
              <div className="space-y-4">
                {/* Tarjeta superior: Comprobante (e-CF) / Estado DGII */}
                <div
                  className="rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4"
                  style={{ backgroundColor: "var(--bg-tertiary)" }}
                >
                  <div>
                    <p
                      className="text-xs"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Comprobante (e-CF)
                    </p>
                    <p className="font-semibold text-sm mt-0.5">
                      E34 · Nota de Crédito
                    </p>
                    <p
                      className="text-xs mt-2"
                      style={{ color: "var(--text-muted)" }}
                    >
                      NCF
                    </p>
                    <p className="font-medium text-sm break-all">
                      {notaDetalle.comprobante || "Pendiente"}
                    </p>
                  </div>

                  <div>
                    <p
                      className="text-xs"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Estado DGII
                    </p>
                    <p className="font-semibold text-sm mt-0.5">
                      {capitalizar(notaDetalle.estadoComprobante)}
                    </p>
                    <p
                      className="text-xs mt-2"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Código de seguridad
                    </p>
                    <p className="font-medium text-sm">
                      {obtenerCodigoSeguridad(notaDetalle.logDgii)}
                    </p>
                  </div>
                </div>

                {/* Mensaje DGII */}
                {notaDetalle.mensajeDgii && (
                  <div
                    className="rounded-xl p-3 border flex gap-2 items-start"
                    style={{
                      backgroundColor: "rgba(245, 158, 11, 0.08)",
                      borderColor: "rgba(245, 158, 11, 0.35)",
                      color: "#b45309",
                    }}
                  >
                    <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                    <div className="text-xs sm:text-sm">
                      <p className="font-semibold mb-0.5">Mensaje DGII</p>
                      <p className="whitespace-pre-wrap break-words">
                        {notaDetalle.mensajeDgii}
                      </p>
                    </div>
                  </div>
                )}

                {/* Información de modificación */}
                <div className="card p-3 space-y-2">
                  <p className="text-sm font-semibold">
                    Información de modificación
                  </p>

                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-[var(--text-muted)]">Código</span>
                    <span>#{notaDetalle.codigoModificacion}</span>
                  </div>

                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-[var(--text-muted)]">Fecha</span>
                    <span>
                      {notaDetalle.fecha
                        ? new Date(notaDetalle.fecha).toLocaleString("es-DO")
                        : "—"}
                    </span>
                  </div>

                  <div className="text-sm">
                    <p className="text-[var(--text-muted)]">Razón</p>
                    <p>{notaDetalle.razonModificacion || "—"}</p>
                  </div>
                </div>

                {/* Productos acreditados */}
                <div>
                  <h3 className="font-semibold text-sm mb-2">
                    Productos acreditados
                  </h3>

                  <div className="tbl-wrap">
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>PRODUCTO</th>
                          <th>CANTIDAD</th>
                          <th>SUBTOTAL</th>
                          <th>ITBIS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(notaDetalle.detalles ?? []).map((detalle) => (
                          <tr key={detalle.notaCreditoDetalleId}>
                            <td>
                              {detalle.productoDescripcion ||
                                `Producto #${detalle.productoId}`}
                            </td>
                            <td>{detalle.cantidad}</td>
                            <td>{fmt(detalle.subTotal)}</td>
                            <td>{fmt(detalle.itbis)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Resumen inferior */}
                <div
                  className="rounded-xl p-3 space-y-2"
                  style={{ backgroundColor: "var(--bg-tertiary)" }}
                >
                  <div className="flex justify-between text-sm">
                    <span>ITBIS acreditado</span>
                    <strong>{fmt(notaDetalle.itbis)}</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">Total de la nota</span>
                    <strong className="text-xl">
                      {fmt(notaDetalle.total)}
                    </strong>
                  </div>
                </div>

                {/* Botones inferiores */}
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={cerrarDetalle}
                    className="btn-secondary flex-1"
                  >
                    Cerrar
                  </button>

                  <button
                    type="button"
                    onClick={handleImprimir}
                    className="btn-primary flex-1 flex items-center justify-center gap-2"
                  >
                    <Printer size={16} />
                    Imprimir
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
