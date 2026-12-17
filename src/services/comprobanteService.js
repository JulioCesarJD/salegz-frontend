
import api from '../lib/api';

export const getComprobantesControles = async () => {
    const { data } = await api.get('/api/comprobantes/controles');
    return data;
};

export const actualizarComprobante = async ({
    tipo,
    desde,
    limite,
    fechaLimite
}) => {
    const { data } = await api.put(
        `/api/comprobantes/controles/${tipo}`,
        {
            desde: Number(desde),
            limite: Number(limite),
            fechaLimite
        }
    );

    return data;
};
