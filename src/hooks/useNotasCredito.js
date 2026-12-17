import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";

import Swal from "sweetalert2";
import toast from "react-hot-toast";
import * as notasCreditoService from "../services/notasCreditoService";

export const obtenerMensajeError = (error) => {
  const data = error?.response?.data;

  if (typeof data === "string" && data.trim()) return data;

  return (
    data?.detail ||
    data?.message ||
    data?.mensaje ||
    data?.error ||
    data?.title ||
    error?.message ||
    "Ocurrió un error inesperado."
  );
};

export const useNotasCredito = (params = {}) =>
  useQuery({
    queryKey: ["notas-credito", params],
    queryFn: () => notasCreditoService.getNotasCredito(params),
    placeholderData: keepPreviousData,
  });

export const useNotaCredito = (notaCreditoId) =>
  useQuery({
    queryKey: ["nota-credito", notaCreditoId],
    queryFn: () => notasCreditoService.getNotaCreditoById(notaCreditoId),
    enabled: !!notaCreditoId,
  });

export const useCreateNotaCredito = (onSuccessCallback) => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: notasCreditoService.createNotaCredito,

    onSuccess: async (data) => {
      await qc.invalidateQueries({
        queryKey: ["notas-credito"],
      });

      toast.success("Nota de crédito creada correctamente.");
      onSuccessCallback?.(data);
    },

    onError: async (error) => {
      await Swal.fire({
        icon: "error",
        title: "No se pudo crear la nota de crédito",
        text: obtenerMensajeError(error),
        confirmButtonText: "Entendido",
        confirmButtonColor: "#16a34a",
        allowOutsideClick: false,
      });
    },
  });
};