const {
    obtenerSolicitudesAdmin,
    obtenerDetalleSolicitudAdmin,
    aprobarSolicitudAdmin,
    rechazarSolicitudAdmin,
    obtenerUsuariosAdmin,
    eliminarUsuarioAdmin,
    obtenerNegociosAdmin,
    cambiarVisibilidadNegocioAdmin,
    eliminarNegocioAdmin,
    obtenerResenasAdmin,
    obtenerReportesResenasAdmin,
    resolverReporteResenaAdmin,
    obtenerCategoriasAdmin,
    obtenerPublicacionesComunidadAdmin,
    obtenerReportesPublicacionesAdmin,
    resolverReportePublicacionAdmin,
    crearCategoriaAdmin,
    actualizarCategoriaAdmin,
    eliminarCategoriaAdmin
} = require('../services/administradorService');


// ============================================
// CONTROLADORES DE SOLICITUDES
// ============================================

// Consultar solicitudes para el panel administrativo.
const consultarSolicitudesAdmin = async (req, res) => {
    try {
        const estado = req.query.estado || null;

        const resultado = await obtenerSolicitudesAdmin(estado);

        return res.status(200).json({
            success: true,
            mensaje: 'Solicitudes administrativas consultadas correctamente.',
            ...resultado
        });

    } catch (error) {
        console.error('Error al consultar solicitudes:', error.message);

        const estadoInvalido =
            error.message === 'El estado solicitado no es válido.';

        return res.status(estadoInvalido ? 400 : 500).json({
            success: false,
            codigo: estadoInvalido
                ? 'ESTADO_INVALIDO'
                : 'ERROR_CONSULTAR_SOLICITUDES',
            mensaje: estadoInvalido
                ? error.message
                : 'No fue posible consultar las solicitudes.'
        });
    }
};


// Consultar detalle de una solicitud.
const consultarDetalleSolicitudAdmin = async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await obtenerDetalleSolicitudAdmin(id);

        return res.status(200).json({
            success: true,
            mensaje: 'Detalle de solicitud consultado correctamente.',
            ...resultado
        });

    } catch (error) {
        console.error('Error al consultar detalle:', error.message);

        const noEncontrada =
            error.message === 'La solicitud no existe.';

        const idInvalido =
            error.message === 'El identificador de la solicitud no es válido.';

        return res.status(
            noEncontrada ? 404 : idInvalido ? 400 : 500
        ).json({
            success: false,
            codigo: noEncontrada
                ? 'SOLICITUD_NO_ENCONTRADA'
                : idInvalido
                    ? 'ID_INVALIDO'
                    : 'ERROR_CONSULTAR_DETALLE',
            mensaje: noEncontrada || idInvalido
                ? error.message
                : 'No fue posible consultar el detalle.'
        });
    }
};


// Aprobar una solicitud y crear su negocio.
const aprobarSolicitudAdminController = async (req, res) => {
    try {
        const { id } = req.params;
        const adminId = req.usuario.id;

        const resultado = await aprobarSolicitudAdmin(id, adminId);

        return res.status(200).json({
            success: true,
            mensaje: 'Solicitud aprobada correctamente.',
            data: resultado
        });

    } catch (error) {
        console.error('Error al aprobar solicitud:', error.message);

        const noEncontrada =
            error.message === 'La solicitud no existe';

        const noPendiente =
            error.message === 'La solicitud ya fue revisada';

        const datosInvalidos = [
            'La solicitud no está completa o no fue enviada',
            'Faltan datos obligatorios para crear el negocio',
            'El negocio requiere al menos un medio de contacto'
        ].includes(error.message);

        const noAutorizado =
            error.code === '42501' ||
            error.message === 'Administrador no autorizado';

        const codigo = noEncontrada
            ? 'SOLICITUD_NO_ENCONTRADA'
            : noPendiente
                ? 'SOLICITUD_YA_REVISADA'
                : datosInvalidos
                    ? 'DATOS_SOLICITUD_INVALIDOS'
                    : noAutorizado
                        ? 'ADMINISTRADOR_NO_AUTORIZADO'
                        : 'ERROR_APROBAR_SOLICITUD';

        const status = noEncontrada
            ? 404
            : noPendiente
                ? 409
                : datosInvalidos
                    ? 400
                    : noAutorizado
                        ? 403
                        : 500;

        return res.status(status).json({
            success: false,
            codigo,
            mensaje: status === 500
                ? 'No fue posible aprobar la solicitud.'
                : error.message
        });
    }
};


// Rechazar una solicitud con motivo obligatorio.
const rechazarSolicitudAdminController = async (req, res) => {
    try {
        const { id } = req.params;
        const { motivo } = req.body || {};

        const adminId = req.usuario.id;

        if (
            typeof motivo !== 'string' ||
            motivo.trim().length === 0
        ) {
            return res.status(400).json({
                success: false,
                codigo: 'MOTIVO_RECHAZO_REQUERIDO',
                mensaje: 'Debes proporcionar un motivo de rechazo.'
            });
        }

        if (motivo.trim().length > 1000) {
            return res.status(400).json({
                success: false,
                codigo: 'MOTIVO_RECHAZO_LARGO',
                mensaje: 'El motivo no puede superar los 1000 caracteres.'
            });
        }

        const resultado = await rechazarSolicitudAdmin(
            id,
            adminId,
            motivo.trim()
        );

        return res.status(200).json({
            success: true,
            mensaje: 'Solicitud rechazada correctamente.',
            data: resultado
        });

    } catch (error) {
        console.error('Error al rechazar solicitud:', error.message);

        const noEncontrada =
            error.message === 'La solicitud no existe';

        const noPendiente =
            error.message === 'La solicitud ya fue revisada';

        const noAutorizado =
            error.code === '42501' ||
            error.message === 'Administrador no autorizado';

        const codigo = noEncontrada
            ? 'SOLICITUD_NO_ENCONTRADA'
            : noPendiente
                ? 'SOLICITUD_YA_REVISADA'
                : noAutorizado
                    ? 'ADMINISTRADOR_NO_AUTORIZADO'
                    : 'ERROR_RECHAZAR_SOLICITUD';

        const status = noEncontrada
            ? 404
            : noPendiente
                ? 409
                : noAutorizado
                    ? 403
                    : 500;

        return res.status(status).json({
            success: false,
            codigo,
            mensaje: status === 500
                ? 'No fue posible rechazar la solicitud.'
                : error.message
        });
    }
};


// ============================================
// CONTROLADORES DE USUARIOS
// ============================================

// Consultar usuarios desde el panel administrativo.
const consultarUsuariosAdmin = async (req, res) => {
    try {
        const busqueda = req.query.busqueda || '';
        const rol = req.query.rol || '';

        const pagina = Math.max(
            1,
            parseInt(req.query.pagina, 10) || 1
        );

        const limite = Math.min(
            50,
            Math.max(1, parseInt(req.query.limite, 10) || 10)
        );

        const resultado = await obtenerUsuariosAdmin({
            busqueda,
            rol,
            pagina,
            limite
        });

        return res.status(200).json({
            success: true,
            mensaje: 'Usuarios consultados correctamente.',
            ...resultado
        });

    } catch (error) {
        console.error('Error al consultar usuarios:', error.message);

        const rolInvalido =
            error.message === 'El rol solicitado no es válido.';

        return res.status(rolInvalido ? 400 : 500).json({
            success: false,
            codigo: rolInvalido
                ? 'ROL_INVALIDO'
                : 'ERROR_CONSULTAR_USUARIOS',
            mensaje: rolInvalido
                ? error.message
                : 'No fue posible consultar los usuarios.'
        });
    }
};


// Eliminar cuenta desde el panel administrativo.
const eliminarUsuarioAdminController = async (req, res) => {
    try {
        const { id } = req.params;
        const adminId = req.usuario.id;

        const resultado = await eliminarUsuarioAdmin(id, adminId);

        return res.status(200).json({
            success: true,
            mensaje: resultado.mensaje,
            data: resultado
        });

    } catch (error) {
        console.error('Error al eliminar usuario:', error.message);

        const errores = {
            'El identificador del usuario no es válido.': 400,
            'No puedes eliminar tu propia cuenta.': 403,
            'No puedes eliminar al último administrador.': 403,
            'El usuario no existe.': 404
        };

        const negocio = error.message.startsWith(
            'No se puede eliminar esta cuenta porque tiene'
        );

        const status = errores[error.message]
            || (negocio ? 409 : 500);

        return res.status(status).json({
            success: false,
            codigo: negocio
                ? 'USUARIO_CON_NEGOCIOS'
                : status === 403
                    ? 'ACCION_NO_PERMITIDA'
                    : status === 404
                        ? 'USUARIO_NO_ENCONTRADO'
                        : status === 400
                            ? 'IDENTIFICADOR_INVALIDO'
                            : 'ERROR_ELIMINAR_USUARIO',
            mensaje: status === 500
                ? 'No fue posible completar la eliminación del usuario.'
                : error.message
        });
    }
};


// ============================================
// CONTROLADORES DE NEGOCIOS
// ============================================

// Consultar negocios desde el panel administrativo.
const consultarNegociosAdmin = async (req, res) => {
    try {
        const busqueda = req.query.busqueda || '';
        const visibilidad = req.query.visibilidad || '';

        const pagina = Math.max(
            1,
            parseInt(req.query.pagina, 10) || 1
        );

        const limite = Math.min(
            50,
            Math.max(1, parseInt(req.query.limite, 10) || 10)
        );

        const resultado = await obtenerNegociosAdmin({
            busqueda,
            visibilidad,
            pagina,
            limite
        });

        return res.status(200).json({
            success: true,
            mensaje: 'Negocios consultados correctamente.',
            ...resultado
        });

    } catch (error) {
        console.error('Error al consultar negocios:', error.message);

        const filtroInvalido =
            error.message === 'El filtro de visibilidad no es válido.';

        return res.status(filtroInvalido ? 400 : 500).json({
            success: false,
            codigo: filtroInvalido
                ? 'FILTRO_VISIBILIDAD_INVALIDO'
                : 'ERROR_CONSULTAR_NEGOCIOS',
            mensaje: filtroInvalido
                ? error.message
                : 'No fue posible consultar los negocios.'
        });
    }
};


// Mostrar u ocultar un negocio.
const cambiarVisibilidadNegocioAdminController = async (req, res) => {
    try {
        const { id } = req.params;
        const { visible } = req.body || {};

        if (typeof visible !== 'boolean') {
            return res.status(400).json({
                success: false,
                codigo: 'VISIBILIDAD_INVALIDA',
                mensaje: 'Debes indicar visible como true o false.'
            });
        }

        const negocio = await cambiarVisibilidadNegocioAdmin(
            id,
            visible
        );

        return res.status(200).json({
            success: true,
            mensaje: visible
                ? 'El negocio ahora está visible.'
                : 'El negocio ahora está oculto.',
            negocio
        });

    } catch (error) {
        console.error('Error al cambiar visibilidad:', error.message);

        const noEncontrado =
            error.message === 'El negocio no existe.';

        const idInvalido =
            error.message === 'El identificador del negocio no es válido.';

        return res.status(
            noEncontrado ? 404 : idInvalido ? 400 : 500
        ).json({
            success: false,
            codigo: noEncontrado
                ? 'NEGOCIO_NO_ENCONTRADO'
                : idInvalido
                    ? 'ID_INVALIDO'
                    : 'ERROR_CAMBIAR_VISIBILIDAD',
            mensaje: noEncontrado || idInvalido
                ? error.message
                : 'No fue posible cambiar la visibilidad del negocio.'
        });
    }
};


// Eliminar negocio permanentemente desde administración.
const eliminarNegocioAdminController = async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await eliminarNegocioAdmin(id);

        return res.status(200).json({
            success: true,
            mensaje: resultado.mensaje,
            data: resultado
        });

    } catch (error) {
        console.error(
            'Error al eliminar negocio desde administración:',
            error.message
        );

        const idInvalido =
            error.message === 'El identificador del negocio no es válido.';

        const noEncontrado =
            error.message === 'El negocio no existe.' ||
            error.message === 'No se pudo confirmar la eliminación del negocio.';

        const status = idInvalido
            ? 400
            : noEncontrado
                ? 404
                : 500;

        return res.status(status).json({
            success: false,
            codigo: idInvalido
                ? 'IDENTIFICADOR_INVALIDO'
                : noEncontrado
                    ? 'NEGOCIO_NO_ENCONTRADO'
                    : 'ERROR_ELIMINAR_NEGOCIO',
            mensaje: status === 500
                ? 'No fue posible eliminar permanentemente el negocio.'
                : error.message
        });
    }
};


// ============================================
// CONTROLADORES DE CATEGORÍAS
// ============================================

// Consultar categorías.
const consultarCategoriasAdmin = async (req, res) => {
    try {
        const resultado = await obtenerCategoriasAdmin();

        return res.status(200).json({
            success: true,
            mensaje: 'Categorías consultadas correctamente.',
            ...resultado
        });

    } catch (error) {
        console.error('Error al consultar categorías:', error.message);

        return res.status(500).json({
            success: false,
            mensaje: 'No fue posible consultar las categorías.'
        });
    }
};


// Crear categoría.
const crearCategoriaAdminController = async (req, res) => {
    try {
        const categoria = await crearCategoriaAdmin(req.body || {});

        return res.status(201).json({
            success: true,
            mensaje: 'Categoría creada correctamente.',
            categoria
        });

    } catch (error) {
        console.error('Error al crear categoría:', error.message);

        const conflicto = error.message ===
            'Ya existe una categoría con ese nombre.';

        const invalido = [
            'El nombre de la categoría es obligatorio.',
            'El nombre no puede superar los 80 caracteres.',
            'El icono de la categoría no es válido.',
            'El icono no puede superar los 100 caracteres.'
        ].includes(error.message);

        return res.status(conflicto ? 409 : invalido ? 400 : 500).json({
            success: false,
            mensaje: error.message
        });
    }
};


// Actualizar categoría.
const actualizarCategoriaAdminController = async (req, res) => {
    try {
        const categoria = await actualizarCategoriaAdmin(
            req.params.id,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            mensaje: 'Categoría actualizada correctamente.',
            categoria
        });

    } catch (error) {
        console.error('Error al actualizar categoría:', error.message);

        const noEncontrada =
            error.message === 'La categoría no existe.';

        const invalido = [
            'El identificador de la categoría no es válido.',
            'El nombre de la categoría es obligatorio.',
            'El nombre no puede superar los 80 caracteres.',
            'El icono de la categoría no es válido.',
            'El icono no puede superar los 100 caracteres.'
        ].includes(error.message);

        const duplicada =
            error.message === 'Ya existe otra categoría con ese nombre.';

        return res.status(
            noEncontrada ? 404 :
            duplicada ? 409 :
            invalido ? 400 : 500
        ).json({
            success: false,
            mensaje: error.message
        });
    }
};


// Eliminar categoría.
const eliminarCategoriaAdminController = async (req, res) => {
    try {
        const categoria = await eliminarCategoriaAdmin(req.params.id);

        return res.status(200).json({
            success: true,
            mensaje: 'Categoría eliminada correctamente.',
            categoria
        });

    } catch (error) {
        console.error('Error al eliminar categoría:', error.message);

        const noEncontrada =
            error.message === 'La categoría no existe.';

        const idInvalido =
            error.message === 'El identificador de la categoría no es válido.';

        const enUso = error.code === 'CATEGORIA_EN_USO';

        return res.status(
            noEncontrada ? 404 :
            idInvalido ? 400 :
            enUso ? 409 : 500
        ).json({
            success: false,
            codigo: enUso ? 'CATEGORIA_EN_USO' : undefined,
            mensaje: error.message,
            negocios: error.negocios || 0,
            solicitudes: error.solicitudes || 0
        });
    }
};


// ============================================
// CONTROLADORES DE MODERACIÓN DE RESEÑAS
// ============================================

// Consultar todas las reseñas.
const consultarResenasAdmin = async (req, res) => {
    try {
        const resultado = await obtenerResenasAdmin();

        return res.status(200).json({
            success: true,
            mensaje: 'Reseñas consultadas correctamente.',
            ...resultado
        });

    } catch (error) {
        console.error('Error al consultar reseñas:', error.message);

        return res.status(500).json({
            success: false,
            codigo: 'ERROR_CONSULTAR_RESENAS',
            mensaje: 'No fue posible consultar las reseñas.'
        });
    }
};


// Consultar reportes de reseñas.
const consultarReportesResenasAdmin = async (req, res) => {
    try {
        const estado = req.query.estado || null;

        const resultado = await obtenerReportesResenasAdmin(estado);

        return res.status(200).json({
            success: true,
            mensaje: 'Reportes consultados correctamente.',
            ...resultado
        });

    } catch (error) {
        console.error('Error al consultar reportes:', error.message);

        const estadoInvalido =
            error.message === 'El estado del reporte no es válido.';

        return res.status(estadoInvalido ? 400 : 500).json({
            success: false,
            codigo: estadoInvalido
                ? 'ESTADO_INVALIDO'
                : 'ERROR_CONSULTAR_REPORTES',
            mensaje: estadoInvalido
                ? error.message
                : 'No fue posible consultar los reportes.'
        });
    }
};


// Resolver reporte de reseña.
const resolverReporteResenaAdminController = async (req, res) => {
    try {
        const { id } = req.params;
        const { estado, observaciones } = req.body || {};

        if (!['aceptado', 'rechazado'].includes(estado)) {
            return res.status(400).json({
                success: false,
                codigo: 'DECISION_INVALIDA',
                mensaje: 'La decisión debe ser aceptado o rechazado.'
            });
        }

        if (
            typeof observaciones !== 'string' ||
            !observaciones.trim()
        ) {
            return res.status(400).json({
                success: false,
                codigo: 'OBSERVACIONES_REQUERIDAS',
                mensaje: 'Debes escribir las observaciones administrativas.'
            });
        }

        const administradorId = req.usuario.id;

        const reporte = await resolverReporteResenaAdmin(
            id,
            administradorId,
            estado,
            observaciones
        );

        return res.status(200).json({
            success: true,
            mensaje: `Reporte ${estado} correctamente.`,
            reporte
        });

    } catch (error) {
        console.error('Error al resolver reporte:', error.message);

        const noEncontrado =
            error.message === 'El reporte no existe.';

        const yaAtendido =
            error.message === 'El reporte ya fue atendido.';

        const invalido = [
            'El identificador proporcionado no es válido.',
            'La decisión del reporte no es válida.',
            'Las observaciones administrativas son obligatorias.',
            'Las observaciones no pueden superar los 1000 caracteres.'
        ].includes(error.message);

        const status = noEncontrado
            ? 404
            : yaAtendido
                ? 409
                : invalido
                    ? 400
                    : 500;

        return res.status(status).json({
            success: false,
            codigo: noEncontrado
                ? 'REPORTE_NO_ENCONTRADO'
                : yaAtendido
                    ? 'REPORTE_YA_ATENDIDO'
                    : invalido
                        ? 'DATOS_INVALIDOS'
                        : 'ERROR_RESOLVER_REPORTE',
            mensaje: status === 500
                ? 'No fue posible resolver el reporte.'
                : error.message
        });
    }
};


// ============================================
// CONTROLADORES DE MODERACIÓN DE COMUNIDAD
// ============================================

// Consultar todas las publicaciones, incluidas las ocultas.
const consultarPublicacionesComunidadAdmin = async (req, res) => {
    try {
        const resultado = await obtenerPublicacionesComunidadAdmin();

        return res.status(200).json({
            success: true,
            mensaje: 'Publicaciones de la comunidad consultadas correctamente.',
            ...resultado
        });

    } catch (error) {
        console.error(
            'Error al consultar publicaciones de comunidad:',
            error.message
        );

        return res.status(500).json({
            success: false,
            codigo: 'ERROR_CONSULTAR_PUBLICACIONES_COMUNIDAD',
            mensaje: 'No fue posible consultar las publicaciones de la comunidad.'
        });
    }
};


// Consultar reportes de publicaciones.
const consultarReportesPublicacionesAdmin = async (req, res) => {
    try {
        const estado = req.query.estado || null;

        const resultado = await obtenerReportesPublicacionesAdmin(estado);

        return res.status(200).json({
            success: true,
            mensaje: 'Reportes de publicaciones consultados correctamente.',
            ...resultado
        });

    } catch (error) {
        console.error(
            'Error al consultar reportes de publicaciones:',
            error.message
        );

        const estadoInvalido =
            error.message === 'El estado del reporte no es válido.';

        return res.status(estadoInvalido ? 400 : 500).json({
            success: false,
            codigo: estadoInvalido
                ? 'ESTADO_INVALIDO'
                : 'ERROR_CONSULTAR_REPORTES_PUBLICACIONES',
            mensaje: estadoInvalido
                ? error.message
                : 'No fue posible consultar los reportes de publicaciones.'
        });
    }
};


// Resolver un reporte pendiente de publicación.
const resolverReportePublicacionAdminController = async (req, res) => {
    try {
        const { id } = req.params;
        const { estado, observaciones } = req.body || {};

        if (!['revisado', 'descartado'].includes(estado)) {
            return res.status(400).json({
                success: false,
                codigo: 'DECISION_INVALIDA',
                mensaje: 'La decisión debe ser revisado o descartado.'
            });
        }

        if (
            typeof observaciones !== 'string' ||
            !observaciones.trim()
        ) {
            return res.status(400).json({
                success: false,
                codigo: 'OBSERVACIONES_REQUERIDAS',
                mensaje: 'Debes escribir las observaciones administrativas.'
            });
        }

        if (observaciones.trim().length > 1000) {
            return res.status(400).json({
                success: false,
                codigo: 'OBSERVACIONES_LARGAS',
                mensaje: 'Las observaciones no pueden superar los 1000 caracteres.'
            });
        }

        const administradorId = req.usuario.id;

        const reporte = await resolverReportePublicacionAdmin(
            id,
            administradorId,
            estado,
            observaciones.trim()
        );

        return res.status(200).json({
            success: true,
            mensaje: estado === 'revisado'
                ? 'Reporte aceptado. La publicación fue ocultada.'
                : 'Reporte descartado. La publicación permanece visible.',
            reporte
        });

    } catch (error) {
        console.error(
            'Error al resolver reporte de publicación:',
            error.message
        );

        const noEncontrado =
            error.message === 'El reporte no existe.';

        const yaAtendido =
            error.message === 'El reporte ya fue atendido.';

        const noAutorizado =
            error.message === 'Administrador no autorizado';

        const datosInvalidos = [
            'El identificador proporcionado no es válido.',
            'La decisión del reporte no es válida.',
            'Las observaciones administrativas son obligatorias.',
            'Las observaciones no pueden superar los 1000 caracteres.'
        ].includes(error.message);

        const status = noEncontrado
            ? 404
            : yaAtendido
                ? 409
                : noAutorizado
                    ? 403
                    : datosInvalidos
                        ? 400
                        : 500;

        return res.status(status).json({
            success: false,
            codigo: noEncontrado
                ? 'REPORTE_NO_ENCONTRADO'
                : yaAtendido
                    ? 'REPORTE_YA_ATENDIDO'
                    : noAutorizado
                        ? 'ADMINISTRADOR_NO_AUTORIZADO'
                        : datosInvalidos
                            ? 'DATOS_INVALIDOS'
                            : 'ERROR_RESOLVER_REPORTE_PUBLICACION',
            mensaje: status === 500
                ? 'No fue posible resolver el reporte de publicación.'
                : error.message
        });
    }
};


// ============================================
// EXPORTACIONES
// ============================================

module.exports = {
    consultarSolicitudesAdmin,
    consultarDetalleSolicitudAdmin,
    aprobarSolicitudAdminController,
    rechazarSolicitudAdminController,

    consultarUsuariosAdmin,
    eliminarUsuarioAdminController,

    consultarNegociosAdmin,
    cambiarVisibilidadNegocioAdminController,
    eliminarNegocioAdminController,

    consultarCategoriasAdmin,
    crearCategoriaAdminController,
    actualizarCategoriaAdminController,
    eliminarCategoriaAdminController,

    consultarResenasAdmin,
    consultarReportesResenasAdmin,
    resolverReporteResenaAdminController,

    consultarPublicacionesComunidadAdmin,
    consultarReportesPublicacionesAdmin,
    resolverReportePublicacionAdminController
};