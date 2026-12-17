
import QRCode from "qrcode";

// ============================================================
// HELPERS
// ============================================================

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const firstValue = (...values) =>
  values.find((value) => value !== undefined && value !== null && value !== "");

const money = (value) =>
  new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return escapeHtml(value);

  return date.toLocaleDateString("es-DO", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
};

const formatDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return escapeHtml(value);

  return date.toLocaleString("es-DO", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function obtenerDatosECF(factura) {
  return {
    comprobante: firstValue(
      factura?.comprobante,
      factura?.eNcf,
      factura?.ncf
    ),

    estado: firstValue(
      factura?.estadoComprobante,
      factura?.estadoDgii
    ),

    codigoSeguridad: firstValue(
      factura?.codigoSeguridad,
      factura?.codigoSeguridadDgii
    ),

    fechaFirma: firstValue(
      factura?.fechaFirma,
      factura?.fechaFirmaDgii
    ),

    urlDgii: firstValue(
      factura?.urlDgii,
      factura?.url
    ),
  };
}

function tieneDatosECF(ecf) {
  return Boolean(
    ecf.comprobante ||
    ecf.urlDgii ||
    ecf.codigoSeguridad ||
    ecf.fechaFirma
  );
}

async function generarQRFactura(urlDgii) {
  if (!urlDgii) return "";

  try {
    return await QRCode.toDataURL(urlDgii, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: "M",
    });
  } catch (error) {
    console.error("Error generando QR del e-CF:", error);
    return "";
  }
}

async function loadLogo(empresa) {
  const logo = firstValue(
    empresa?.logo,
    empresa?.logoUrl,
    empresa?.imagen,
    empresa?.imagenUrl
  );

  if (!logo) return "";

  if (String(logo).startsWith("data:image/")) {
    return logo;
  }

  if (String(logo).startsWith("http")) {
    try {
      const response = await fetch(logo);
      if (!response.ok) return "";

      const blob = await response.blob();

      return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => resolve("");
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.warn("No se pudo cargar el logo:", error);
      return "";
    }
  }

  return "";
}

function obtenerNombreEmpresa(empresa) {
  return firstValue(
    empresa?.nombre,
    empresa?.nombreEmpresa,
    empresa?.razonSocial,
    empresa?.empresa,
    "Empresa"
  );
}

function obtenerRncEmpresa(empresa) {
  return firstValue(
    empresa?.rnc,
    empresa?.Rnc,
    empresa?.cedula,
    ""
  );
}

function obtenerDireccionEmpresa(empresa) {
  return firstValue(
    empresa?.direccion,
    empresa?.direccionEmpresa,
    empresa?.ubicacion,
    ""
  );
}

function obtenerTelefonoEmpresa(empresa) {
  return firstValue(
    empresa?.telefono,
    empresa?.telefonoEmpresa,
    ""
  );
}

function obtenerCliente(factura) {
  return firstValue(
    factura?.nombreCliente,
    factura?.cliente?.nombre,
    "Consumidor final"
  );
}

function obtenerDetalles(factura) {
  return Array.isArray(factura?.detalles)
    ? factura.detalles
    : [];
}

function obtenerDescripcionDetalle(detalle) {
  return firstValue(
    detalle?.productoDescripcion,
    detalle?.descripcion,
    detalle?.producto?.descripcion,
    `Producto #${detalle?.productoId ?? ""}`
  );
}

function obtenerTipoComprobante(factura) {
  const tipos = {
    1: "Factura de Crédito Fiscal",
    2: "Factura de Consumo",
    3: "Nota de Débito",
    4: "Nota de Crédito",
    5: "Comprobante Gubernamental",
  };

  return tipos[Number(factura?.tipoComprobante)] ||
    "Comprobante de venta";
}

function obtenerMetodoPago(factura) {
  const metodos = {
    1: "Efectivo",
    2: "Tarjeta",
    3: "Cheque",
    4: "Transferencia",
    5: "Nota de Crédito",
  };

  return metodos[Number(factura?.metodoPago)] || "No especificado";
}

// ============================================================
// BLOQUE DE FACTURACIÓN ELECTRÓNICA
// ============================================================

function buildECFHTML(ecf, qrDataUrl, esTicket = false) {
  if (!tieneDatosECF(ecf)) return "";

  const qr = qrDataUrl
    ? `
      <div class="ecf-qr">
        <img src="${qrDataUrl}" alt="Código QR de verificación DGII" />
        <span>Escanee para verificar el comprobante</span>
      </div>
    `
    : "";

  const enlace = ecf.urlDgii
    ? `
      <div class="ecf-link">
        <a href="${escapeHtml(ecf.urlDgii)}" target="_blank">
          Verificar comprobante electrónico
        </a>
      </div>
    `
    : "";

  return `
    <section class="ecf-section ${esTicket ? "ticket-ecf" : ""}">
      <div class="ecf-heading">
        FACTURACIÓN ELECTRÓNICA
      </div>

      ${
        ecf.comprobante
          ? `
            <div class="ecf-row">
              <strong>e-NCF:</strong>
              <span>${escapeHtml(ecf.comprobante)}</span>
            </div>
          `
          : ""
      }

      ${
        ecf.estado
          ? `
            <div class="ecf-row">
              <strong>Estado DGII:</strong>
              <span>${escapeHtml(ecf.estado)}</span>
            </div>
          `
          : ""
      }

      ${
        ecf.codigoSeguridad
          ? `
            <div class="ecf-row">
              <strong>Código de seguridad:</strong>
              <span class="security-code">
                ${escapeHtml(ecf.codigoSeguridad)}
              </span>
            </div>
          `
          : ""
      }

      ${
        ecf.fechaFirma
          ? `
            <div class="ecf-row">
              <strong>Fecha de firma:</strong>
              <span>${formatDateTime(ecf.fechaFirma)}</span>
            </div>
          `
          : ""
      }

      ${qr}
      ${enlace}
    </section>
  `;
}

// ============================================================
// DETALLES DE FACTURA
// ============================================================

function buildTicketDetails(factura) {
  return obtenerDetalles(factura)
    .map((detalle) => {
      const cantidad = Number(detalle.cantidad) || 0;
      const subtotal = Number(detalle.subTotal) || 0;
      const itbis = Number(detalle.itbis) || 0;

      return `
        <div class="ticket-product">
          <div class="product-name">
            ${escapeHtml(obtenerDescripcionDetalle(detalle))}
          </div>

          <div class="product-values">
            <span>${cantidad} x ${money(subtotal / (cantidad || 1))}</span>
            <strong>${money(subtotal)}</strong>
          </div>

          ${
            itbis > 0
              ? `<div class="product-itbis">ITBIS: ${money(itbis)}</div>`
              : ""
          }
        </div>
      `;
    })
    .join("");
}

function buildPDFDetails(factura) {
  return obtenerDetalles(factura)
    .map((detalle) => {
      const cantidad = Number(detalle.cantidad) || 0;
      const subtotal = Number(detalle.subTotal) || 0;
      const itbis = Number(detalle.itbis) || 0;

      return `
        <tr>
          <td>${escapeHtml(obtenerDescripcionDetalle(detalle))}</td>
          <td class="center">${cantidad}</td>
          <td class="right">${money(subtotal / (cantidad || 1))}</td>
          <td class="right">${money(itbis)}</td>
          <td class="right">${money(subtotal + itbis)}</td>
        </tr>
      `;
    })
    .join("");
}

// ============================================================
// TICKET 80 MM
// ============================================================

function buildTicketHTML(factura, empresa, logoBase64, qrDataUrl) {
  const ecf = obtenerDatosECF(factura);

  const nombreEmpresa = obtenerNombreEmpresa(empresa);
  const rnc = obtenerRncEmpresa(empresa);
  const direccion = obtenerDireccionEmpresa(empresa);
  const telefono = obtenerTelefonoEmpresa(empresa);

  const detalles = buildTicketDetails(factura);

  const logo = logoBase64
    ? `<img class="logo" src="${logoBase64}" alt="Logo" />`
    : "";

  const tipo = obtenerTipoComprobante(factura);

  return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8" />
      <title>Factura #${escapeHtml(factura.facturaId)}</title>

      <style>
        @page {
          size: 80mm auto;
          margin: 3mm;
        }

        * {
          box-sizing: border-box;
        }

        body {
          width: 100%;
          max-width: 74mm;
          margin: 0 auto;
          padding: 0;
          color: #111;
          font-family: Arial, sans-serif;
          font-size: 11px;
        }

        .header {
          text-align: center;
          border-bottom: 1px dashed #555;
          padding-bottom: 10px;
          margin-bottom: 10px;
        }

        .logo {
          max-width: 65px;
          max-height: 65px;
          object-fit: contain;
          margin-bottom: 6px;
        }

        .company-name {
          font-size: 16px;
          font-weight: bold;
          margin-bottom: 4px;
        }

        .company-info {
          font-size: 10px;
          line-height: 1.5;
        }

        .document-title {
          text-align: center;
          font-weight: bold;
          font-size: 13px;
          margin: 10px 0 4px;
        }

        .info {
          border-bottom: 1px dashed #555;
          padding-bottom: 8px;
          margin-bottom: 8px;
          line-height: 1.7;
        }

        .info-row {
          display: flex;
          justify-content: space-between;
          gap: 5px;
        }

        .section-title {
          font-weight: bold;
          border-bottom: 1px solid #333;
          padding-bottom: 4px;
          margin: 10px 0 6px;
        }

        .ticket-product {
          margin-bottom: 9px;
          line-height: 1.4;
        }

        .product-name {
          font-weight: bold;
          overflow-wrap: anywhere;
        }

        .product-values {
          display: flex;
          justify-content: space-between;
          gap: 5px;
        }

        .product-itbis {
          text-align: right;
          font-size: 10px;
        }

        .totals {
          border-top: 1px dashed #555;
          padding-top: 8px;
          margin-top: 10px;
          line-height: 1.8;
        }

        .total-row {
          display: flex;
          justify-content: space-between;
        }

        .grand-total {
          font-size: 15px;
          font-weight: bold;
          border-top: 1px solid #333;
          margin-top: 5px;
          padding-top: 5px;
        }

        .ecf-section {
          border-top: 1px dashed #555;
          margin-top: 12px;
          padding-top: 10px;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .ecf-heading {
          font-size: 11px;
          font-weight: bold;
          text-align: center;
          margin-bottom: 8px;
        }

        .ecf-row {
          display: flex;
          flex-direction: column;
          margin-bottom: 5px;
          gap: 2px;
        }

        .security-code {
          font-weight: bold;
          letter-spacing: 1px;
        }

        .ecf-qr {
          text-align: center;
          margin: 10px auto;
        }

        .ecf-qr img {
          width: 125px;
          height: 125px;
          object-fit: contain;
        }

        .ecf-qr span {
          display: block;
          font-size: 9px;
        }

        .ecf-link {
          text-align: center;
          margin-top: 8px;
        }

        .ecf-link a {
          color: #111;
          text-decoration: underline;
          overflow-wrap: anywhere;
        }

        .footer {
          border-top: 1px dashed #555;
          text-align: center;
          padding-top: 10px;
          margin-top: 12px;
          font-size: 10px;
          line-height: 1.5;
        }

        @media print {
          body {
            width: 100%;
          }
        }
      </style>
    </head>

    <body>
      <header class="header">
        ${logo}

        <div class="company-name">${escapeHtml(nombreEmpresa)}</div>

        <div class="company-info">
          ${rnc ? `RNC: ${escapeHtml(rnc)}<br />` : ""}
          ${direccion ? `${escapeHtml(direccion)}<br />` : ""}
          ${telefono ? `Tel: ${escapeHtml(telefono)}` : ""}
        </div>
      </header>

      <div class="document-title">${escapeHtml(tipo)}</div>

      <section class="info">
        <div class="info-row">
          <strong>Factura:</strong>
          <span>#${escapeHtml(factura.facturaId)}</span>
        </div>

        <div class="info-row">
          <strong>Fecha:</strong>
          <span>${formatDate(factura.fecha)}</span>
        </div>

        <div class="info-row">
          <strong>Cliente:</strong>
          <span>${escapeHtml(obtenerCliente(factura))}</span>
        </div>

        ${
          factura.rncCliente
            ? `
              <div class="info-row">
                <strong>RNC/Cédula:</strong>
                <span>${escapeHtml(factura.rncCliente)}</span>
              </div>
            `
            : ""
        }

        <div class="info-row">
          <strong>Pago:</strong>
          <span>${escapeHtml(obtenerMetodoPago(factura))}</span>
        </div>

        ${
          ecf.comprobante
            ? `
              <div class="info-row">
                <strong>e-NCF:</strong>
                <span>${escapeHtml(ecf.comprobante)}</span>
              </div>
            `
            : ""
        }
      </section>

      <div class="section-title">DETALLE</div>

      ${detalles || "<p>Sin detalles registrados</p>"}

      <section class="totals">
        <div class="total-row">
          <span>Exento:</span>
          <strong>${money(factura.exento)}</strong>
        </div>

        <div class="total-row">
          <span>Gravado:</span>
          <strong>${money(factura.gravado)}</strong>
        </div>

        <div class="total-row">
          <span>ITBIS:</span>
          <strong>${money(factura.itbis)}</strong>
        </div>

        <div class="total-row grand-total">
          <span>TOTAL:</span>
          <span>${money(factura.total)}</span>
        </div>

        <div class="total-row">
          <span>Pagado:</span>
          <strong>${money(factura.montoPagado)}</strong>
        </div>

        <div class="total-row">
          <span>Pendiente:</span>
          <strong>${money(Math.max(0, (factura.total || 0) - (factura.montoPagado || 0)))}</strong>
        </div>
      </section>

      ${buildECFHTML(ecf, qrDataUrl, true)}

      <footer class="footer">
        Gracias por su compra.<br />
        ¡Vuelva pronto!
      </footer>
    </body>
    </html>
  `;
}

// ============================================================
// DOCUMENTO CARTA / PDF
// ============================================================


function buildPDFHTML(factura, empresa, logoBase64, qrDataUrl) {
  const ecf = obtenerDatosECF(factura);

  const nombreEmpresa = obtenerNombreEmpresa(empresa);
  const rnc = obtenerRncEmpresa(empresa);
  const direccion = obtenerDireccionEmpresa(empresa);
  const telefono = obtenerTelefonoEmpresa(empresa);

  const tipo = obtenerTipoComprobante(factura);

  // Formateo de valores para que coincidan con la imagen (Ej: 4,24 en lugar de $4.24)
  const formatoNumero = (val) => Number(val || 0).toFixed(2).replace(".", ",");

  // Cálculos para los totales
  const subtotalGravado = Number(factura.gravado) || 0;
  const montoItbis = Number(factura.itbis) || 0;
  const montoExento = Number(factura.exento) || 0;
  const montoTotal = Number(factura.total) || 0;

  // Generar filas de la tabla
  const filasDetalle = obtenerDetalles(factura).map((detalle) => {
    const cantidad = Number(detalle.cantidad) || 0;
    const subtotal = Number(detalle.subTotal) || 0;
    const itbis = Number(detalle.itbis) || 0;
    const precioUnitario = subtotal / (cantidad || 1);

    return `
      <tr>
        <td style="font-weight: bold;">${escapeHtml(obtenerDescripcionDetalle(detalle))}</td>
        <td class="center">${formatoNumero(cantidad)}</td>
        <td class="right">${formatoNumero(precioUnitario)}</td>
        <td class="right">${formatoNumero(itbis)}</td>
        <td class="right">${formatoNumero(subtotal + itbis)}</td>
      </tr>
    `;
  }).join("");

  // Logo (si existe)
  const logoHTML = logoBase64
    ? `<img class="logo" src="${logoBase64}" alt="Logo" />`
    : "";

  // QR
  const qrHTML = qrDataUrl
    ? `<img src="${qrDataUrl}" alt="QR DGII" style="width: 100px; height: 100px; object-fit: contain;" />`
    : "";

  return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8" />
      <title>Factura #${escapeHtml(factura.facturaId)}</title>

      <style>
        @page {
          size: letter;
          margin: 20mm;
        }

        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          padding: 0;
          color: #000;
          font-family: Arial, sans-serif;
          font-size: 11px;
        }

        .header-top-line {
          border-top: 1.5px solid #000;
          margin-bottom: 20px;
        }

        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 30px;
        }

        .company-info-block {
          max-width: 60%;
        }

        .company-name {
          font-size: 20px;
          font-weight: bold;
          color: #1a4f8b; /* Azul corporativo de la imagen */
          margin: 0 0 10px 0;
          text-transform: uppercase;
        }

        .company-details {
          line-height: 1.5;
          font-size: 11px;
        }

        .company-details p {
          margin: 2px 0;
        }

        .invoice-info-block {
          text-align: right;
          margin-top: 40px;
        }

        .invoice-type {
          font-size: 12px;
          font-weight: bold;
          color: #1a4f8b;
          margin-bottom: 5px;
        }

        .invoice-ncf {
          font-weight: bold;
          font-size: 11px;
        }

        .divider {
          border-top: 1.5px solid #000;
          margin: 15px 0;
        }

        .client-info {
          margin-bottom: 15px;
          font-size: 11px;
          font-weight: bold;
        }

        .client-info p {
          margin: 4px 0;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }

        th {
          background-color: #1a4f8b; /* Azul de la cabecera de la tabla */
          color: #fff;
          text-align: left;
          padding: 6px 8px;
          font-size: 11px;
          font-weight: bold;
          border: 1px solid #1a4f8b;
        }

        td {
          padding: 6px 8px;
          border-bottom: 1px solid #ccc;
          border-left: 1px solid #ccc;
          border-right: 1px solid #ccc;
          font-size: 11px;
        }

        .center { text-align: center; }
        .right { text-align: right; }

        .payment-method {
          font-weight: bold;
          font-size: 11px;
          margin-bottom: 20px;
        }

        .payment-method ul {
          margin: 5px 0 0 15px;
          padding: 0;
          font-weight: normal;
        }

        .footer-section {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          margin-top: 20px;
          border-top: 1.5px solid #000;
          padding-top: 15px;
        }

        .qr-section {
          width: 50%;
        }

        .qr-text {
          font-size: 10px;
          margin-top: 5px;
        }

        .totals-section {
          width: 45%;
        }

        .totals-table {
          width: 100%;
          border-collapse: collapse;
        }

        .totals-table td {
          border: 1px solid #ccc;
          padding: 4px 8px;
        }

        .totals-table .label {
          text-align: left;
        }

        .totals-table .value {
          text-align: right;
        }

        .totals-table .total-row td {
          font-weight: bold;
          font-size: 12px;
        }

      </style>
    </head>

    <body>
      <!-- Línea superior -->
      <div class="header-top-line"></div>

      <!-- Encabezado: Empresa y Datos de Factura -->
      <div class="header-content">
        <div class="company-info-block">
          ${logoHTML}
          <h1 class="company-name">${escapeHtml(nombreEmpresa)}</h1>
          <div class="company-details">
            ${rnc ? `<p>RNC: ${escapeHtml(rnc)}</p>` : ""}
            ${direccion ? `<p>Dirección: ${escapeHtml(direccion)}</p>` : ""}
            ${telefono ? `<p>Teléfono: ${escapeHtml(telefono)}</p>` : ""}
            <p><strong>Fecha Emisión:</strong> ${formatDate(factura.fecha)}</p>
          </div>
        </div>

        <div class="invoice-info-block">
          <div class="invoice-type">${escapeHtml(tipo)}</div>
          <div class="invoice-ncf">e-NCF: ${escapeHtml(ecf.comprobante || "—")}</div>
        </div>
      </div>

      <!-- Línea divisoria -->
      <div class="divider"></div>

      <!-- Datos del Cliente -->
      <div class="client-info">
        <p>Razón Social Cliente: ${escapeHtml(obtenerCliente(factura))}</p>
        <p>RNC Cliente: ${escapeHtml(factura.rncCliente || "—")}</p>
      </div>

      <!-- Tabla de Detalles -->
      <table>
        <thead>
          <tr>
            <th>Descripción</th>
            <th class="center">Cantidad</th>
            <th class="right">Precio</th>
            <th class="right">ITBIS</th>
            <th class="right">Valor</th>
          </tr>
        </thead>
        <tbody>
          ${filasDetalle || '<tr><td colspan="5" class="center">Sin detalles</td></tr>'}
        </tbody>
      </table>

      <!-- Monto y Forma de Pago -->
      <div class="payment-method">
        Monto a Pagar: ${formatoNumero(montoTotal)}
        <br/>
        Formas de Pago:
        <ul>
          <li>${escapeHtml(obtenerMetodoPago(factura))}</li>
        </ul>
      </div>

      <!-- Pie de página: QR y Totales -->
      <div class="footer-section">
        <div class="qr-section">
          ${qrHTML}
          <div class="qr-text">
            Código de Seguridad: ${escapeHtml(ecf.codigoSeguridad || "—")}<br/>
            Fecha Firma: ${formatDateTime(ecf.fechaFirma)}
          </div>
        </div>

        <div class="totals-section">
          <table class="totals-table">
            <tr>
              <td class="label">Subtotal Gravado</td>
              <td class="value">${formatoNumero(subtotalGravado)}</td>
            </tr>
            <tr>
              <td class="label">Monto ITBIS</td>
              <td class="value">${formatoNumero(montoItbis)}</td>
            </tr>
            <tr>
              <td class="label">Monto Exento</td>
              <td class="value">${formatoNumero(montoExento)}</td>
            </tr>
            <tr class="total-row">
              <td class="label">Monto Total</td>
              <td class="value">${formatoNumero(montoTotal)}</td>
            </tr>
          </table>
        </div>
      </div>

    </body>
    </html>
  `;
}
// ============================================================
// VENTANA DE IMPRESIÓN
// ============================================================

function abrirVentanaImpresion(html, esTicket) {
  const ventana = window.open(
    "",
    "_blank",
    "width=900,height=750"
  );

  if (!ventana) {
    throw new Error(
      "El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes."
    );
  }

  ventana.document.open();
  ventana.document.write(html);
  ventana.document.close();

  const imprimir = () => {
    ventana.focus();
    ventana.print();
  };

  ventana.onload = () => {
    imprimir();
  };

  // Fallback para navegadores donde onload se dispara antes
  // de terminar de cargar las imágenes.
  setTimeout(() => {
    if (!ventana.closed) {
      imprimir();
    }
  }, 1000);
}

// ============================================================
// FUNCIÓN PRINCIPAL
// ============================================================

export async function printFactura(factura, empresa, control) {
  if (!factura) {
    throw new Error("No se recibió la información de la factura.");
  }

  const esTicket = Number(control?.tamanoFactura ?? 0) === 0;

  const ecf = obtenerDatosECF(factura);

  const [logoBase64, qrDataUrl] = await Promise.all([
    loadLogo(empresa),
    generarQRFactura(ecf.urlDgii),
  ]);

  const html = esTicket
    ? buildTicketHTML(factura, empresa, logoBase64, qrDataUrl)
    : buildPDFHTML(factura, empresa, logoBase64, qrDataUrl);

  abrirVentanaImpresion(html, esTicket);
}
