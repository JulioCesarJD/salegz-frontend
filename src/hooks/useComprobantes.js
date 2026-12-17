
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  getComprobantesControles,
  actualizarComprobante,
} from '../services/comprobanteService';

export const useComprobantesControles = (empresaId) => {
  const id = empresaId != null ? Number(empresaId) : undefined;
  return useQuery({
    queryKey: ['comprobantes-controles', id],
    queryFn: () => getComprobantesControles(id),
    enabled: !!id,
  });
};

export const useActualizarComprobante = (onSuccess) => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: actualizarComprobante,

    onSuccess: (_, variables) => {
      const id = variables.empresaId != null
        ? Number(variables.empresaId)
        : undefined;
      qc.invalidateQueries({ queryKey: ['comprobantes-controles', id] });
      toast.success('NCF actualizado correctamente');
      onSuccess?.();
    },

    onError: (error) => {
      toast.error(
        error.response?.data?.message || 'Error al actualizar el NCF'
      );
    },
  });
};
