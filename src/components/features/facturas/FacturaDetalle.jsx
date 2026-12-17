import React, { useEffect, useState } from "react";
import { Printer, Pencil, AlertTriangle } from "lucide-react";
import { useFactura, useEmpresaInfo } from "../../../hooks/useFacturas";
import {
  ESTADO_FACTURA,
  ESTADO_COMPROBANTE,
  TIPO_COMPROBANTE,
  METODO_PAGO_UI,
  CODIGOS_MODIFICACION,
} from "../../../constants/facturacion";
import { fmt } from "../../../utils/format";
import { EditarFacturaModal } from "./EditarFacturaModal";
import { printFactura } from "../../../utils/print/printFactura";

import { useQuery } from "@tanstack/react-query";
import * as commonService from "../../../services/commonService";

import * as clientesService from "../../../services/clientesService";

// --- Helpers ---

const estadoKey = (estado) => {
  if (estado == null) return null;
  if (typeof estado === "string") return estado;
  return ESTADO_FACTURA[estado] ?? null;
};

const tipoPagoLabel = (f) =>
  f?.tipo ? "Crédito" : METODO_PAGO_UI[f?.metodoPago] || "—";

const getComprobanteInfo = (f) => {
  const tc = f?.tipoComprobante;
  if (tc == null) return null;

  if (typeof tc === "string") {
    const found = TIPO_COMPROBANTE.find((c) => c.codigo === tc);
    if (found) return found;
    const legacy = { B01: "E31", B02: "E32", B14: "E44", B15: "E45" };
    const mapped = legacy[tc];
    return mapped ? TIPO_COMPROBANTE.find((c) => c.codigo === mapped) : null;
  }

  return TIPO_COMPROBANTE.find((c) => c.valor === tc) ?? null;
};

const estadoComprobanteLabel = (estado) =>
  estado == null ? "—" : (ESTADO_COMPROBANTE[estado] ?? String(estado));

const codigoModificacionLabel = (codigo) => {
  if (!codigo) return null;
  const found = CODIGOS_MODIFICACION.find(
    (c) => String(c.value) === String(codigo),
  );
  return found?.label ?? codigo;
};

export function FacturaDetalle({ facturaId, onClose }) {
  const { data: f, isLoading: loadingF } = useFactura(facturaId);
  const { empresa, control, isLoading: loadingE } = useEmpresaInfo();
  const [editando, setEditando] = useState(false);

  // const { data: cliente } = useQuery({
  //   queryKey: ["cliente", f?.clienteId],
  //   queryFn: () => commonService.getClienteById(f.clienteId),
  //   enabled: !!f?.clienteId,
  // });

  const { data: cliente } = useQuery({
    queryKey: ["cliente", f?.clienteId],
    queryFn: () => clientesService.getClienteById(f.clienteId), // <-- Usamos clientesService
    enabled: !!f?.clienteId,
  });

  useEffect(() => {
    if (cliente) console.log("Datos del cliente:", cliente);
  }, [cliente]);

  // ======================================================
  // LOG DE DEPURACIÓN: mensajeDgii
  // ======================================================
  // useEffect(() => {
  //   if (!f) return;
  //   console.log("[FacturaDetalle] Factura #%s", f.facturaId);
  //   console.log("  estadoComprobante:", f.estadoComprobante);
  //   console.log("  urlDgii:", f.urlDgii);
  //   console.log("  codigoSeguridad:", f.codigoSeguridad);
  //   console.log("  fechaFirma:", f.fechaFirma);
  //   console.log("  mensajeDgii:", f.mensajeDgii); // 👈 NUEVO
  // }, [f]);

  const handlePrint = () => {
    if (f && empresa && control) printFactura(f, empresa, control);
  };

  if (loadingF || loadingE)
    return (
      <div className="modal-overlay">
        <div className="modal-box max-w-2xl flex items-center justify-center py-12">
          <p style={{ color: "var(--text-muted)" }}>Cargando...</p>
        </div>
      </div>
    );

  const estadoLabel = estadoKey(f?.estado);
  const esCuentaAbierta = f?.estado === 3;
  const comprobanteInfo = getComprobanteInfo(f);
  const esNotaCredito = comprobanteInfo?.codigo === "E34";

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-box max-w-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2
              className="text-lg font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Factura #{f?.facturaId}
            </h2>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {f?.fecha
                ? new Date(f.fecha).toLocaleDateString("es-DO", {
                    dateStyle: "full",
                  })
                : "—"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="text-xs px-2 py-1 rounded-md font-semibold"
              style={{
                backgroundColor: "var(--bg-tertiary)",
                color: "var(--text-primary)",
              }}
            >
              {estadoLabel ?? "—"}
            </span>
            <button
              onClick={onClose}
              className="btn-ghost btn-icon text-lg leading-none rounded-lg"
            >
              ×
            </button>
          </div>
        </div>

        {/* Bloque e-CF */}
        {comprobanteInfo && (
          <div
            className="p-3 rounded-lg mb-5 grid grid-cols-2 gap-3"
            style={{ backgroundColor: "var(--bg-tertiary)" }}
          >
            <div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Comprobante (e-CF)
              </p>
              <p
                className="font-semibold text-sm mt-0.5"
                style={{ color: "var(--text-primary)" }}
              >
                {comprobanteInfo.codigo} · {comprobanteInfo.label}
              </p>
            </div>
            <div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Estado DGII
              </p>
              <p
                className="font-semibold text-sm mt-0.5"
                style={{ color: "var(--text-primary)" }}
              >
                {f?.estadoComprobante ??
                  estadoComprobanteLabel(f?.estadoComprobante)}
              </p>
            </div>
            {f?.ncf && (
              <div>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  NCF
                </p>
                <p
                  className="font-mono text-sm mt-0.5"
                  style={{ color: "var(--text-primary)" }}
                >
                  {f.ncf}
                </p>
              </div>
            )}
            {f?.codigoSeguridad && (
              <div>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Código de seguridad
                </p>
                <p
                  className="font-mono text-sm mt-0.5"
                  style={{ color: "var(--text-primary)" }}
                >
                  {f.codigoSeguridad}
                </p>
              </div>
            )}
            {f?.ncfModificado && (
              <div>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  NCF modificado
                </p>
                <p
                  className="font-mono text-sm mt-0.5"
                  style={{ color: "var(--text-primary)" }}
                >
                  {f.ncfModificado}
                </p>
              </div>
            )}
            {esNotaCredito &&
              codigoModificacionLabel(f?.codigoModificacion) && (
                <div className="col-span-2">
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    Código de modificación
                  </p>
                  <p
                    className="font-semibold text-sm mt-0.5"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {f.codigoModificacion} ·{" "}
                    {codigoModificacionLabel(f.codigoModificacion)}
                  </p>
                </div>
              )}
            {/* {f?.urlDgii && (
              <div className="col-span-2">
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Verificar en DGII
                </p>
                <a
                  href={f.urlDgii}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-blue-500 hover:underline break-all"
                >
                  {f.urlDgii}
                </a>
              </div>
            )} */}
          </div>
        )}

        {/* Mensaje DGII (Aceptado Condicional / Rechazado) */}
        {f?.mensajeDgii && (
          <div
            className="p-3 rounded-lg mb-5 flex gap-2 items-start"
            style={{
              backgroundColor:
                f.estadoComprobante === "Rechazado"
                  ? "rgba(239,68,68,0.10)"
                  : "rgba(245,158,11,0.10)",
              border: `1px solid ${
                f.estadoComprobante === "Rechazado"
                  ? "rgba(239,68,68,0.25)"
                  : "rgba(245,158,11,0.25)"
              }`,
            }}
          >
            <AlertTriangle
              size={16}
              className="mt-0.5 flex-shrink-0"
              style={{
                color:
                  f.estadoComprobante === "Rechazado" ? "#ef4444" : "#f59e0b",
              }}
            />
            <div className="min-w-0">
              <p
                className="text-xs font-semibold"
                style={{
                  color:
                    f.estadoComprobante === "Rechazado" ? "#ef4444" : "#f59e0b",
                }}
              >
                Mensaje DGII
              </p>
              <pre
                className="text-xs mt-0.5 whitespace-pre-wrap break-words font-sans"
                style={{ color: "var(--text-secondary)" }}
              >
                {f.mensajeDgii}
              </pre>
            </div>
          </div>
        )}

        {/* Datos generales */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          {[
            ["Cliente", f?.nombreCliente],
            ["RNC / Cédula", cliente?.cedula || f?.cliente?.cedula || "—"],
            ["Tipo pago", tipoPagoLabel(f)],
            [
              "Vence",
              f?.fechaVencimiento
                ? new Date(f.fechaVencimiento).toLocaleDateString("es-DO")
                : "—",
            ],
          ].map(([l, v]) => (
            <div
              key={l}
              className="p-3 rounded-lg"
              style={{ backgroundColor: "var(--bg-tertiary)" }}
            >
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                {l}
              </p>
              <p
                className="font-semibold text-sm mt-0.5"
                style={{ color: "var(--text-primary)" }}
              >
                {v || "—"}
              </p>
            </div>
          ))}
        </div>

        {/* Detalles */}
        <div className="tbl-wrap mb-4">
          <table className="tbl">
            <thead>
              <tr>
                <th>Producto</th>
                <th className="text-right">Cant.</th>
                <th className="text-right">ITBIS</th>
                <th className="text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {f?.detalles?.map((d, i) => (
                <tr key={i}>
                  <td className="font-medium">
                    {d.productoDescripcion || "—"}
                  </td>
                  <td className="text-right">{d.cantidad}</td>
                  <td className="text-right">{fmt(d.itbis)}</td>
                  <td className="text-right font-semibold">
                    {fmt(d.subTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totales */}
        <div
          className="space-y-2 border-t pt-4"
          style={{ borderColor: "var(--border)" }}
        >
          {[
            ["Exento", fmt(f?.exento), false],
            ["Gravado", fmt(f?.gravado), false],
            ["ITBIS", fmt(f?.itbis), false],
            ["Total", fmt(f?.total), true],
            ["Pagado", fmt(f?.montoPagado), false],
            [
              "Pendiente",
              fmt(f?.saldoPendiente ?? (f?.total || 0) - (f?.montoPagado || 0)),
              false,
            ],
          ].map(([l, v, bold]) => (
            <div key={l} className="flex justify-between">
              <span className="text-sm" style={{ color: "var(--text-muted)" }}>
                {l}
              </span>
              <span
                className={`text-sm ${bold ? "text-lg font-extrabold" : "font-medium"}`}
                style={{
                  color: bold ? "var(--text-primary)" : "var(--text-secondary)",
                }}
              >
                {v}
              </span>
            </div>
          ))}
        </div>

        {/* Acciones */}
        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="btn-secondary flex-1">
            Cerrar
          </button>
          {esCuentaAbierta && (
            <button
              onClick={() => setEditando(true)}
              className="btn-secondary flex-1"
            >
              <Pencil size={15} /> Editar
            </button>
          )}
          <button onClick={handlePrint} className="btn-primary flex-1">
            <Printer size={15} /> Imprimir
          </button>
        </div>

        {editando && (
          <EditarFacturaModal
            factura={f}
            onClose={() => setEditando(false)}
            onSaveSuccess={() => {
              setEditando(false);
              onClose();
            }}
          />
        )}
      </div>
    </div>
  );
}
