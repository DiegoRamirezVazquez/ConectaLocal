const express = require('express');
const router = express.Router();

const {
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

    // NUEVO: MODERACIÓN DE COMUNIDAD
    consultarPublicacionesComunidadAdmin,
    consultarReportesPublicacionesAdmin,
    resolverReportePublicacionAdminController
} = require('../controllers/administradorController');

const {
    verificarToken
} = require('../middlewares/authMiddleware');

const {
    verificarAdministrador
} = require('../middlewares/verificarAdministrador');

const {
    protegerSesion
} = require('../middlewares/protegerSesion');


// ============================================
// GESTIÓN DE SOLICITUDES
// ============================================

// Consultar todas las solicitudes.
router.get(
    '/solicitudes',
    verificarToken,
    verificarAdministrador,
    consultarSolicitudesAdmin
);

// Consultar el detalle de una solicitud.
router.get(
    '/solicitudes/:id',
    verificarToken,
    verificarAdministrador,
    consultarDetalleSolicitudAdmin
);

// Aprobar una solicitud.
router.post(
    '/solicitudes/:id/aprobar',
    protegerSesion,
    verificarAdministrador,
    aprobarSolicitudAdminController
);

// Rechazar una solicitud.
router.post(
    '/solicitudes/:id/rechazar',
    protegerSesion,
    verificarAdministrador,
    rechazarSolicitudAdminController
);


// ============================================
// GESTIÓN DE USUARIOS
// ============================================

// Consultar perfiles.
router.get(
    '/usuarios',
    verificarToken,
    verificarAdministrador,
    consultarUsuariosAdmin
);

// Eliminar usuario.
router.delete(
    '/usuarios/:id',
    protegerSesion,
    verificarAdministrador,
    eliminarUsuarioAdminController
);


// ============================================
// GESTIÓN DE NEGOCIOS
// ============================================

// Consultar negocios.
router.get(
    '/negocios',
    verificarToken,
    verificarAdministrador,
    consultarNegociosAdmin
);

// Cambiar visibilidad de un negocio.
router.patch(
    '/negocios/:id/visibilidad',
    protegerSesion,
    verificarAdministrador,
    cambiarVisibilidadNegocioAdminController
);

// Eliminar negocio.
router.delete(
    '/negocios/:id',
    protegerSesion,
    verificarAdministrador,
    eliminarNegocioAdminController
);


// ============================================
// GESTIÓN DE CATEGORÍAS
// ============================================

// Consultar categorías.
router.get(
    '/categorias',
    verificarToken,
    verificarAdministrador,
    consultarCategoriasAdmin
);

// Crear categoría.
router.post(
    '/categorias',
    verificarToken,
    verificarAdministrador,
    crearCategoriaAdminController
);

// Editar categoría.
router.patch(
    '/categorias/:id',
    verificarToken,
    verificarAdministrador,
    actualizarCategoriaAdminController
);

// Eliminar categoría.
router.delete(
    '/categorias/:id',
    verificarToken,
    verificarAdministrador,
    eliminarCategoriaAdminController
);


// ============================================
// MODERACIÓN DE RESEÑAS Y REPORTES
// ============================================

// Consultar todas las reseñas.
router.get(
    '/resenas',
    verificarToken,
    verificarAdministrador,
    consultarResenasAdmin
);

// Consultar reportes de reseñas.
router.get(
    '/reportes-resenas',
    verificarToken,
    verificarAdministrador,
    consultarReportesResenasAdmin
);

// Resolver reporte de reseña.
router.patch(
    '/reportes-resenas/:id',
    verificarToken,
    verificarAdministrador,
    resolverReporteResenaAdminController
);


// ============================================
// MODERACIÓN DE COMUNIDAD
// ============================================

// Consultar todas las publicaciones de la comunidad.
router.get(
    '/comunidad/publicaciones',
    verificarToken,
    verificarAdministrador,
    consultarPublicacionesComunidadAdmin
);

// Consultar reportes de publicaciones.
// Puede recibir ?estado=pendiente, revisado o descartado.
router.get(
    '/comunidad/reportes',
    verificarToken,
    verificarAdministrador,
    consultarReportesPublicacionesAdmin
);

// Resolver un reporte de publicación.
router.patch(
    '/comunidad/reportes/:id',
    verificarToken,
    verificarAdministrador,
    resolverReportePublicacionAdminController
);


module.exports = router;