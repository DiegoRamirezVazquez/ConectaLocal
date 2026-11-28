const express = require('express');
const router = express.Router();
const { verificarToken } = require('../middlewares/authMiddleware');
const { protegerSesion } = require('../middlewares/protegerSesion');
const {
    consultarConversaciones,
    iniciarConversacion,
    consultarMensajes,
    enviarMensaje,
    marcarLeidos
} = require('../controllers/mensajesController');

// Consultas: requieren autenticación.
router.get('/conversaciones', verificarToken, consultarConversaciones);
router.get('/conversaciones/:conversacionId', verificarToken, consultarMensajes);

// Operaciones de escritura: requieren autenticación y protección CSRF.
router.post('/negocios/:negocioId/conversacion', protegerSesion, iniciarConversacion);
router.post('/conversaciones/:conversacionId', protegerSesion, enviarMensaje);
router.patch('/conversaciones/:conversacionId/leidos', protegerSesion, marcarLeidos);

module.exports = router;
