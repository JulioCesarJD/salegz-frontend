import { useEffect, useState } from "react";
import { Save, RefreshCw, FileText } from "lucide-react";
import {
  useComprobantesControles,
  useActualizarComprobante,
} from "../hooks/useComprobantes";

import { useAuthStore } from "../store/authStore";

const TIPOS_COMPROBANTES = [
  {
    id: "consumo",
    key: "consumo",
    titulo: "NCF CONSUMO",
  },
  {
    id: "fiscal",
    key: "fiscal",
    titulo: "NCF FISCAL",
  },
  {
    id: "gubernamental",
    key: "gubernamental",
    titulo: "NCF GUBERNAMENTAL",
  },
  {
    id: "regimenespecial",
    key: "regimenEspecial",
    titulo: "NCF RÉGIMEN ESPECIAL",
  },
  {
    id: "notacredito",
    key: "notaCredito",
    titulo: "NOTA DE CRÉDITO",
  },
];

function fechaInput(fecha) {
  if (!fecha) return "";
  return fecha.split("T")[0];
}

function ComprobanteCard({
  comprobante,
  datos,
  empresaId,
  onGuardar,
  guardando,
}) {
  const ultimoGenerado = datos?.ultimoGenerado ?? 0;

  const [form, setForm] = useState({
    desde: ultimoGenerado,
    limite: datos?.limite ?? "",
    fechaLimite: fechaInput(datos?.fechaLimite),
  });

  useEffect(() => {
    setForm({
      desde: ultimoGenerado,
      limite: datos?.limite ?? "",
      fechaLimite: fechaInput(datos?.fechaLimite),
    });
  }, [ultimoGenerado, datos?.limite, datos?.fechaLimite]);

  const cambiar = (campo, valor) => {
    setForm((prev) => ({
      ...prev,
      [campo]: valor,
    }));
  };

  const guardar = () => {
    const desde = Number(form.desde);
    const limite = Number(form.limite);

    if (form.desde === "" || desde < 0) return;
    if (form.limite === "" || limite < desde) return;
    if (!form.fechaLimite) return;
    if (desde < ultimoGenerado) return; // no retroceder

    onGuardar({
      empresaId,
      tipo: comprobante.id,
      desde,
      limite,
      fechaLimite: form.fechaLimite,
    });
  };

  const excedido =
    form.limite !== "" && Number(form.desde) > Number(form.limite);

  const retrocede = form.desde !== "" && Number(form.desde) < ultimoGenerado;

  const proximoNcf = form.desde === "" ? null : Number(form.desde) + 1;

  return (
    <div
      className="rounded-xl border overflow-hidden transition-all duration-200 hover:shadow-md"
      style={{
        backgroundColor: "var(--bg-card)",
        borderColor: "var(--border)",
      }}
    >
      {/* Encabezado */}
      <div
        className="px-5 py-4 flex items-center justify-between"
        style={{
          backgroundColor: "var(--bg-tertiary)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{
              backgroundColor: "var(--brand)",
            }}
          >
            <FileText size={16} className="text-white" />
          </div>

          <h2
            className="font-bold text-xs tracking-wide"
            style={{ color: "var(--text-primary)" }}
          >
            {comprobante.titulo}
          </h2>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Último NCF (solo lectura, informativo) */}
        <div
          className="flex flex-col gap-1 px-4 py-3 rounded-lg border"
          style={{
            backgroundColor: "var(--bg-secondary)",
            borderColor: "var(--border)",
            borderLeft: "4px solid var(--brand)",
          }}
        >
          <span
            className="text-xs font-semibold"
            style={{ color: "var(--text-secondary)" }}
          >
            Último NCF generado
          </span>

          <span
            className="text-xl font-extrabold"
            style={{
              color: "var(--brand)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {ultimoGenerado}
          </span>
        </div>

        {/* Desde y Hasta */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">ÚLTIMO NCF GENERADO (CONTEO)</label>

            <input
              type="number"
              min="0"
              value={form.desde}
              onChange={(e) => cambiar("desde", e.target.value)}
              className="input h-10"
              placeholder="Ej: 0"
            />

            {proximoNcf !== null && !excedido && !retrocede && (
              <p
                className="text-[11px] mt-1"
                style={{ color: "var(--text-secondary)" }}
              >
                El próximo NCF que generes será <strong>{proximoNcf}</strong>.
              </p>
            )}

            {excedido && (
              <div className="flex items-center gap-2 text-xs text-red-500 mt-1">
                <FileText size={14} />
                El conteo inicial no puede superar el límite.
              </div>
            )}

            {retrocede && (
              <div className="flex items-center gap-2 text-xs text-red-500 mt-1">
                <FileText size={14} />
                El conteo no puede ser menor al último generado (
                {ultimoGenerado}).
              </div>
            )}
          </div>

          <div>
            <label className="label">HASTA (LÍMITE)</label>

            <input
              type="number"
              min="1"
              value={form.limite}
              onChange={(e) => cambiar("limite", e.target.value)}
              className="input h-10"
              placeholder="Ej: 100"
            />
          </div>
        </div>

        {/* Fecha */}
        <div>
          <label className="label">FECHA LÍMITE</label>

          <input
            type="date"
            value={form.fechaLimite}
            onChange={(e) => cambiar("fechaLimite", e.target.value)}
            className="input h-10"
          />
        </div>

        {/* Guardar */}
        <button
          type="button"
          onClick={guardar}
          disabled={
            guardando ||
            form.desde === "" ||
            form.limite === "" ||
            !form.fechaLimite ||
            excedido ||
            retrocede
          }
          className="btn btn-primary w-full h-11 text-xs font-bold uppercase tracking-wide"
        >
          {guardando ? (
            <>
              <RefreshCw size={15} className="animate-spin" />
              GUARDANDO...
            </>
          ) : (
            <>
              <Save size={15} />
              GUARDAR CAMBIOS
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default function ComprobantesPage() {
  const { user } = useAuthStore();

  const empresaId = user?.empresaId;

  const { data, isLoading, isError, error, refetch } =
    useComprobantesControles(empresaId);

  const actualizar = useActualizarComprobante();

  if (!empresaId) {
    return (
      <div
        className="p-6 text-center rounded-xl border"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border)",
          color: "var(--text-secondary)",
        }}
      >
        No se pudo identificar la empresa del usuario.
      </div>
    );
  }

  if (isLoading) {
    return (
      <div
        className="p-8 flex justify-center items-center gap-2"
        style={{ color: "var(--text-secondary)" }}
      >
        <RefreshCw className="animate-spin" size={20} />
        Cargando gestión de NCF...
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className="p-6 rounded-xl border"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "#ef4444",
        }}
      >
        <p className="font-semibold text-red-500">
          Error al cargar los comprobantes.
        </p>

        <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
          {error?.response?.data?.message || error?.message}
        </p>

        <button
          onClick={() => refetch()}
          className="mt-3 text-sm text-red-500 underline"
        >
          Intentar nuevamente
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-0 space-y-6 animate-fade-in">
      {/* Título */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="page-title">Gestión de NCF</h1>

          <p className="page-sub">
            Administra los conteos, límites y fechas de vencimiento de tus
            comprobantes fiscales.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          className="btn-secondary flex items-center justify-center gap-2"
        >
          <RefreshCw size={15} />
          Actualizar
        </button>
      </div>

      {/* Tarjetas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {TIPOS_COMPROBANTES.map((comprobante) => (
          <ComprobanteCard
            key={comprobante.id}
            comprobante={comprobante}
            datos={data?.[comprobante.key]}
            empresaId={empresaId}
            onGuardar={(payload) => actualizar.mutate(payload)}
            guardando={
              actualizar.isPending &&
              actualizar.variables?.tipo === comprobante.id
            }
          />
        ))}
      </div>
    </div>
  );
}
