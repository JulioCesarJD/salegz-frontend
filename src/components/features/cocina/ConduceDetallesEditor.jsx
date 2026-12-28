import { Trash2 } from "lucide-react";

const round2 = (v) => Math.round((Number(v) || 0) * 100) / 100;

const soloNumero = (v) => {
  const s = String(v ?? "").replace(",", ".");
  if (s === "") return "";
  if (!/^\d*\.?\d*$/.test(s)) return null;
  return s;
};

const toNumber = (v) => {
  const s = String(v ?? "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
};

// Descripción para la tabla de "Receta del conduce"
const recetaDescripcion = (r) => r?.descripcion ?? r?.nombre ?? "";

export function ConduceDetallesEditor({
  detalles,
  setDetalles,
  recetas = [],
  puedeEditar = true,
  modoMenu = false,
}) {
  const update = (index, patch) =>
    setDetalles((prev) =>
      prev.map((d, i) => (i === index ? { ...d, ...patch } : d)),
    );

  const remove = (index) =>
    setDetalles((prev) => prev.filter((_, i) => i !== index));

  const onNumericChange = (index, field, e) => {
    const limpio = soloNumero(e.target.value);
    if (limpio === null) return;
    update(index, { [field]: limpio });
  };

  const puedeQuitar = puedeEditar && !modoMenu;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="label mb-0">Receta del conduce</label>
      </div>

      <div
        className="overflow-x-auto rounded-lg border"
        style={{ borderColor: "var(--border)" }}
      >
        <table className="tbl">
          <thead>
            <tr>
              <th>Receta</th>
              <th className="w-24 text-right">Porciones</th>
              <th className="w-28 text-right">Precio</th>
              <th className="w-28 text-right">Subtotal</th>
              {puedeQuitar && <th className="w-10"></th>}
            </tr>
          </thead>
          <tbody>
            {detalles.length === 0 ? (
              <tr>
                <td
                  colSpan={puedeQuitar ? 5 : 4}
                  className="text-center text-sm py-4"
                  style={{ color: "var(--text-muted)" }}
                >
                  {modoMenu
                    ? "Selecciona un menú para cargar la receta."
                    : "Sin recetas en el conduce."}
                </td>
              </tr>
            ) : (
              detalles.map((d, i) => {
                const receta = recetas.find(
                  (r) => Number(r.recetaId) === Number(d.recetaId),
                );
                const subtotal = round2(
                  (Number(d.porciones) || 0) * (Number(d.precioUnitario) || 0),
                );
                return (
                  <tr key={i}>
                    <td>
                      <div
                        className="input bg-gray-100"
                        style={{
                          whiteSpace: "pre-wrap",
                          overflowWrap: "anywhere",
                          height: "auto",
                          minHeight: "2.25rem",
                          display: "flex",
                          alignItems: "center",
                        }}
                      >
                        {receta ? recetaDescripcion(receta) : ""}
                      </div>
                    </td>
                    <td>
                      <input
                        type="text"
                        inputMode="decimal"
                        className="input text-right"
                        value={d.porciones ?? ""}
                        disabled={!puedeEditar}
                        onChange={(e) => onNumericChange(i, "porciones", e)}
                        onBlur={(e) =>
                          update(i, { porciones: toNumber(e.target.value) })
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        inputMode="decimal"
                        className="input text-right"
                        value={d.precioUnitario ?? ""}
                        disabled={!puedeEditar}
                        onChange={(e) =>
                          onNumericChange(i, "precioUnitario", e)
                        }
                        onBlur={(e) =>
                          update(i, {
                            precioUnitario: toNumber(e.target.value),
                          })
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="input text-right bg-gray-100"
                        value={subtotal}
                        disabled
                        readOnly
                      />
                    </td>
                    {puedeQuitar && (
                      <td>
                        <button
                          type="button"
                          onClick={() => remove(i)}
                          className="btn-ghost btn-icon btn-sm text-red-500"
                          title="Quitar"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
