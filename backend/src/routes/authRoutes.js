
const express = require('express');
const router = express.Router();

const {
    register,
    login,
    me,
    logout,
    obtenerTokenCSRF,
    actualizarPerfil,
    cambiarPassword
} = require('../controllers/authController');

const {
    verificarToken
} = require('../middlewares/authMiddleware');

const {
    protegerSesion
} = require('../middlewares/protegerSesion');

// Registro e inicio de sesión.
router.post('/register', register);
router.post('/login', login);

// Sesión actual.
router.get('/me', verificarToken, me);
router.get('/csrf-token', verificarToken, obtenerTokenCSRF);
router.post('/logout', protegerSesion, logout);

// Perfil y seguridad.
router.put('/perfil', protegerSesion, actualizarPerfil);
router.put('/password', protegerSesion, cambiarPassword);

module.exports = router;
