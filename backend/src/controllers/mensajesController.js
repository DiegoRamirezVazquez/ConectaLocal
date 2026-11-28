
const {
    obtenerConversacionesTrabajador,
    obtenerMensajesConversacion,
    enviarMensajeTrabajador,
    marcarMensajesComoLeidos,
    obtenerConversacionesUsuario,
    obtenerOCrearConversacionUsuario,
    obtenerMensajesConversacionUsuario,
    enviarMensajeUsuario,
    marcarMensajesComoLeidosUsuario
} = require('../services/mensajesService');

const {
    notificarNuevoMensaje
} = require('../services/tiempoRealService');

const obtenerRol = (req) => req.usuario.rol;

// Consultar conversaciones según el rol.
const consultarConversaciones = async (req, res) => {
    try {
        const usuarioId = req.usuario.id;
        const rol = obtenerRol(req);

        if (rol === 'trabajador') {
            const negocios = await obtenerConversacionesTrabajador(usuarioId);
            return res.status(200).json({
                success: true,
                mensaje: 'Conversaciones consultadas correctamente.',
                negocios
            });
        }

        if (rol === 'usuario') {
            const conversaciones = await obtenerConversacionesUsuario(usuarioId);
            return res.status(200).json({
                success: true,
                mensaje: 'Conversaciones consultadas correctamente.',
                conversaciones
            });
        }

        return res.status(403).json({
            success: false,
            mensaje: 'No tienes permisos para acceder a la mensajería.'
        });

    } catch (error) {
        console.error('Error al consultar conversaciones:', error.message);

        return res.status(500).json({
            success: false,
            mensaje: error.message || 'Error al consultar las conversaciones.'
        });
    }
};

// Crear o recuperar una conversación desde el detalle de un negocio.
const iniciarConversacion = async (req, res) => {
    try {
        if (obtenerRol(req) !== 'usuario') {
            return res.status(403).json({
                success: false,
                mensaje: 'Solo los usuarios pueden iniciar conversaciones.'
            });
        }

        const resultado = await obtenerOCrearConversacionUsuario(
            req.params.negocioId,
            req.usuario.id
        );

        return res.status(resultado.creada ? 201 : 200).json({
            success: true,
            mensaje: resultado.creada
                ? 'Conversación creada correctamente.'
                : 'Conversación recuperada correctamente.',
            data: resultado
        });

    } catch (error) {
        console.error('Error al iniciar conversación:', error.message);

        const status = error.message.includes('no existe') ? 404
            : error.message.includes('No puedes') || error.message.includes('permisos') ? 403
            : 500;

        return res.status(status).json({
            success: false,
            mensaje: error.message
        });
    }
};

// Consultar mensajes de una conversación.
const consultarMensajes = async (req, res) => {
    const antesDe = req.query.antesDe || null;
    try {
        const usuarioId = req.usuario.id;
        const rol = obtenerRol(req);

        let resultado;

        if (rol === 'trabajador') {
            resultado = await obtenerMensajesConversacion(
                req.params.conversacionId,
                usuarioId,
                antesDe
            );
        } else if (rol === 'usuario') {
            resultado = await obtenerMensajesConversacionUsuario(
                req.params.conversacionId,
                usuarioId,
                antesDe
            );
        } else {
            return res.status(403).json({
                success: false,
                mensaje: 'No tienes permisos para acceder a esta conversación.'
            });
        }

        return res.status(200).json({
            success: true,
            mensaje: 'Mensajes consultados correctamente.',
            ...resultado
        });

    } catch (error) {
        console.error('Error al consultar mensajes:', error.message);

        const status = error.message.includes('No tienes acceso') || error.message.includes('no tienes acceso') ? 403
            : error.message.includes('no existe') ? 404
            : 500;

        return res.status(status).json({
            success: false,
            mensaje: error.message
        });
    }
};

// Enviar mensaje según el rol.
const enviarMensaje = async (req, res) => {
    try {
        const usuarioId = req.usuario.id;
        const rol = obtenerRol(req);

        let mensaje;

        if (rol === 'trabajador') {
            mensaje = await enviarMensajeTrabajador(
                req.params.conversacionId,
                usuarioId,
                req.body.contenido
            );

        } else if (rol === 'usuario') {
            mensaje = await enviarMensajeUsuario(
                req.params.conversacionId,
                usuarioId,
                req.body.contenido
            );

        } else {
            return res.status(403).json({
                success: false,
                mensaje: 'No tienes permisos para enviar mensajes.'
            });
        }

        // Notificar al destinatario después de guardar el mensaje.
        // Si falla la notificación, el mensaje sigue siendo válido.
        await notificarNuevoMensaje(
            req.params.conversacionId,
            usuarioId
        );

        return res.status(201).json({
            success: true,
            mensaje: 'Mensaje enviado correctamente.',
            data: mensaje
        });

    } catch (error) {
        console.error('Error al enviar mensaje:', error.message);

        const status = error.message.includes('No tienes acceso') || error.message.includes('no tienes acceso') ? 403
            : error.message.includes('no existe') ? 404
            : error.message.includes('vacío') || error.message.includes('2000 caracteres') ? 400
            : 500;

        return res.status(status).json({
            success: false,
            mensaje: error.message
        });
    }
};

// Marcar mensajes recibidos como leídos.
const marcarLeidos = async (req, res) => {
    try {
        const usuarioId = req.usuario.id;
        const rol = obtenerRol(req);

        let resultado;

        if (rol === 'trabajador') {
            resultado = await marcarMensajesComoLeidos(
                req.params.conversacionId,
                usuarioId
            );
        } else if (rol === 'usuario') {
            resultado = await marcarMensajesComoLeidosUsuario(
                req.params.conversacionId,
                usuarioId
            );
        } else {
            return res.status(403).json({
                success: false,
                mensaje: 'No tienes permisos para modificar mensajes.'
            });
        }

        return res.status(200).json({
            success: true,
            mensaje: 'Mensajes marcados como leídos.',
            data: resultado
        });

    } catch (error) {
        console.error('Error al marcar mensajes como leídos:', error.message);

        const status = error.message.includes('No tienes acceso') || error.message.includes('no tienes acceso') ? 403
            : error.message.includes('no existe') ? 404
            : 500;

        return res.status(status).json({
            success: false,
            mensaje: error.message
        });
    }
};

module.exports = {
    consultarConversaciones,
    iniciarConversacion,
    consultarMensajes,
    enviarMensaje,
    marcarLeidos
};
