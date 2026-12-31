// ======================================================
// TIPOS DE COMPROBANTES ELECTRÓNICOS (e-CF)
// ======================================================

export const TIPO_COMPROBANTE_API = {
  E31: 1,
  E32: 2,
  E44: 3,
  E45: 4,
  E34: 5,
};

export const TIPO_COMPROBANTE = [
  {
    codigo: "E31",
    nombre: "Crédito Fiscal",
    value: "E31",
    valor: 1,
    label: "Crédito Fiscal",
    requiereRNC: true,
    requiereNcfModificado: false,
  },
  {
    codigo: "E32",
    nombre: "Consumidor Final",
    value: "E32",
    valor: 2,
    label: "Consumidor Final",
    requiereRNC: false,
    requiereNcfModificado: false,
  },
  {
    codigo: "E44",
    nombre: "Régimen Especial",
    value: "E44",
    valor: 3,
    label: "Régimen Especial",
    requiereRNC: true,
    requiereNcfModificado: false,
  },
  {
    codigo: "E45",
    nombre: "Gubernamental",
    value: "E45",
    valor: 4,
    label: "Gubernamental",
    requiereRNC: true,
    requiereNcfModificado: false,
  },
  {
    codigo: "E34",
    nombre: "Nota de Crédito",
    value: "E34",
    valor: 5,
    label: "Nota de Crédito",
    requiereRNC: true,
    requiereNcfModificado: true,
  },
];
// ======================================================
// CÓDIGOS DE MODIFICACIÓN — Nota de Crédito (E34)
// ======================================================

export const CODIGOS_MODIFICACION = [
  { value: "1", label: "Anula" },
  { value: "2", label: "Corrige texto" },
  { value: "3", label: "Corrige monto" },
  { value: "4", label: "Reemplazo en NCF" },
  { value: "5", label: "Reemplazo en e-CF" },
  { value: "6", label: "Devolución de productos" },
  { value: "7", label: "Ajuste de precio" },
  { value: "9", label: "Otros" },
];

// ======================================================
// ESTADOS DEL COMPROBANTE ELECTRÓNICO (DGII)
// ======================================================

export const ESTADO_COMPROBANTE = {
  0: "Pendiente",
  1: "Aceptado",
  2: "Rechazado",
  3: "En proceso",
};

// ======================================================
// MÉTODOS DE PAGO
// ======================================================

export const METODO_PAGO_API = {
  Efectivo: 1,
  Cheque: 2,
  Tarjeta: 3,
  Transferencia: 4,
};

export const METODO_PAGO_UI = {
  1: "Efectivo",
  2: "Cheque",
  3: "Tarjeta",
  4: "Transferencia",
};

export const METODOS_PAGO = ["Efectivo", "Tarjeta", "Transferencia", "Cheque"];

// ======================================================
// ESTADOS DE FACTURA
// ======================================================

export const ESTADO_FACTURA = {
  0: "Cancelada",
  1: "Activa",
  2: "Saldada",
  3: "Cuenta abierta",
};

// ======================================================
// TIPOS DE FACTURA
// ======================================================

export const TIPO_FACTURA = [
  { value: 0, label: "Contado" },
  { value: 1, label: "Crédito" },
];
