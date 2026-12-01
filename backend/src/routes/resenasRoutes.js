
const express = require('express');
const router = express.Router();

const {
    consultarResenasNegocio,
    consultarMuroResenas,
    consultarResenasDestacadas,
    consultarResenaPropia,
    publicarResena,
    modificarResena,
    quitarResena,
    reportarResena,
    consultarResumenResenasTrabajador
} = require('../controllers/resenasController');

const {
    verificarToken
} = require('../middlewares/authMiddleware');

// RESUMEN DE RESEÑAS DE LOS NEGOCIOS DEL TRABAJADOR.
router.get(
    '/trabajador/mis-negocios',
    verificarToken,
    consultarResumenResenasTrabajador
);

// RESEÑAS DESTACADAS DE UN NEGOCIO.
router.get(
    '/negocio/:negocioId/destacadas',
    consultarResenasDestacadas
);

// TODAS LAS RESEÑAS DE UN NEGOCIO.
router.get(
    '/negocio/:negocioId',
    consultarResenasNegocio
);

// RESEÑA DEL USUARIO AUTENTICADO.
router.get(
    '/negocio/:negocioId/propia',
    verificarToken,
    consultarResenaPropia
);

// MURO GENERAL.
router.get('/muro', consultarMuroResenas);

// PUBLICAR RESEÑA.
router.post(
    '/negocio/:negocioId',
    verificarToken,
    publicarResena
);

// REPORTAR RESEÑA.
router.post(
    '/:resenaId/reportar',
    verificarToken,
    reportarResena
);

// MODIFICAR RESEÑA.
router.put(
    '/:resenaId',
    verificarToken,
    modificarResena
);

// ELIMINAR RESEÑA.
router.delete(
    '/:resenaId',
    verificarToken,
    quitarResena
);

module.exports = router;
