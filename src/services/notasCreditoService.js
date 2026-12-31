import api from "../lib/api";
import { cleanParams, unwrapPaged } from "./_helpers";

const BASE = "/api/notas-credito";

/**
 * GET /api/notas-credito
 */
export const getNotasCredito = async (params = {}) => {
  const { data } = await api.get(BASE, {
    params: cleanParams(params),
  });
 
  // Admite tanto respuesta directa como respuesta envuelta.
  const result = data?.data ?? data?.result ?? data;

  const items =
    result?.items ??
    result?.Items ??
    (Array.isArray(result) ? result : []);

  return {
    ...result,
    items,
    totalCount:
      result?.totalCount ??
      result?.TotalCount ??
      items.length,
  };
};

/**
 * GET /api/notas-credito/{id}
 */
export const getNotaCreditoById = async (notaCreditoId) => {
  const { data } = await api.get(`${BASE}/${notaCreditoId}`);

  return data;
};

/**
 * POST /api/notas-credito
 */
export const createNotaCredito = async (request) => {
  const payload = {
    facturaId: Number(request.facturaId),
    codigoModificacion: Number(request.codigoModificacion),
    razonModificacion: String(
      request.razonModificacion ?? "",
    ).trim(),
    detalles: (request.detalles ?? []).map((detalle) => ({
      facturaDetalleId: Number(detalle.facturaDetalleId),
      cantidad: Number(detalle.cantidad),
    })),
  };

  // No agregar try/catch aquí.
  // Axios debe propagar el error hasta useMutation.
  const { data } = await api.post(BASE, payload);

  return data;
};


/**
 * PUT /api/notas-credito/{id}
 */
export const actualizarNotaCredito = async (notaCreditoId, request) => {
  const payload = {
    codigoModificacion: Number(request.codigoModificacion),
    razonModificacion: String(
      request.razonModificacion ?? "",
    ).trim(),
    detalles: (request.detalles ?? []).map((detalle) => ({
      facturaDetalleId: Number(detalle.facturaDetalleId),
      cantidad: Number(detalle.cantidad),
    })),
  };

  const { data } = await api.put(
    `${BASE}/${notaCreditoId}`,
    payload,
  );

  return data;
};



export { BASE as NOTA_CREDITO_ENDPOINTS_BASE };