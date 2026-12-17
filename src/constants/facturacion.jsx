// ======================================================
// TIPOS DE COMPROBANTES ELECTRÓNICOS (e-CF)
// ======================================================

export const TIPO_COMPROBANTE_API = {
  E31: 1, // Factura de Crédito Fiscal
  E32: 2, // Factura de Consumo
  E34: 3, // Nota de Crédito
  E44: 4, // Régimen Especial
  E45: 5, // Gubernamental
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
    codigo: "E34",
    nombre: "Nota de Crédito",
    value: "E34",
    valor: 3,
    label: "Nota de Crédito",
    requiereRNC: true,
    requiereNcfModificado: true,
  },
  {
    codigo: "E44",
    nombre: "Régimen Especial",
    value: "E44",
    valor: 4,
    label: "Régimen Especial",
    requiereRNC: true,
    requiereNcfModificado: false,
  },
  {
    codigo: "E45",
    nombre: "Gubernamental",
    value: "E45",
    valor: 5,
    label: "Gubernamental",
    requiereRNC: true,
    requiereNcfModificado: false,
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
