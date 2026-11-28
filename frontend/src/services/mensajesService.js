import { enviarSolicitud } from './authService';

// Consultar conversaciones del usuario o trabajador.
export const obtenerConversaciones = async () => {
    return await enviarSolicitud('/mensajes/conversaciones');
};

// Crear o recuperar una conversación desde un negocio.
export const iniciarConversacion = async (negocioId) => {
    return await enviarSolicitud(`/mensajes/negocios/${negocioId}/conversacion`, {
        method: 'POST'
    });
};

// Consultar el historial de una conversación.
export const obtenerMensajes = async (conversacionId, antesDe = null) => {
    const parametros = antesDe
        ? `?antesDe=${encodeURIComponent(antesDe)}`
        : '';

    return await enviarSolicitud(
        `/mensajes/conversaciones/${conversacionId}${parametros}`
    );
};

// Enviar un mensaje.
export const enviarMensaje = async (conversacionId, contenido) => {
    return await enviarSolicitud(`/mensajes/conversaciones/${conversacionId}`, {
        method: 'POST',
        body: JSON.stringify({ contenido })
    });
};

// Marcar mensajes recibidos como leídos.
export const marcarMensajesLeidos = async (conversacionId) => {
    return await enviarSolicitud(`/mensajes/conversaciones/${conversacionId}/leidos`, {
        method: 'PATCH'
    });
};