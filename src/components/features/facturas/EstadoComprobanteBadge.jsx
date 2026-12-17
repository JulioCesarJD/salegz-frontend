// components/features/facturas/EstadoComprobanteBadge.jsx
import { FileCheck2, FileX2, FileClock, FileMinus2 } from "lucide-react";

const CONFIG = 
{
  Aceptado: {
    className: "bg-green-500/10 text-green-600 border-green-500/20",
    dot: "bg-green-500",
    Icon: FileCheck2,
  },
  Rechazado: {
    className: "bg-red-500/10 text-red-600 border-red-500/20",
    dot: "bg-red-500",
    Icon: FileX2,
  },
  Pendiente: {
    className: "bg-amber-500/10 text-amber-600 border-amber-500/20",
    dot: "bg-amber-500",
    Icon: FileClock,
  },
  "En proceso": {
    className: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    dot: "bg-blue-500",
    Icon: FileClock,
  },
  "Aceptado Condicional": {
    className: "bg-lime-400/10 text-lime-600 border-lime-500/20",
    dot: "bg-lime-500",
    Icon: FileClock,
  },
};

export function EstadoComprobanteBadge({ estado, ncf }) {
  if (!estado && !ncf) {
    return (
      <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] bg-gray-500/10 text-gray-500">
        Sin e-CF
      </span>
    );
  }

  const cfg = CONFIG[estado] ?? {
    className: "bg-gray-500/10 text-gray-500 border-gray-500/20",
    dot: "bg-gray-400",
    Icon: FileMinus2,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${cfg.className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {estado || "—"}
    </span>
  );
}
