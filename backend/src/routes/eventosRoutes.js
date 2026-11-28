const express = require('express');

const router = express.Router();

const { verificarToken } = require('../middlewares/authMiddleware');

const {
  iniciarSuscripcionForo,
  agregarCliente,
  eliminarCliente,
  agregarClienteMensajes,
  eliminarClienteMensajes
} = require('../services/tiempoRealService');

// Iniciar una única suscripción compartida a Supabase Realtime.
iniciarSuscripcionForo();

// Todas las conexiones requieren una sesión autenticada.
router.use(verificarToken);

/**
 * Configuración común para conexiones SSE.
 */
function configurarConexionSSE(res) {
  res.status(200);

  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });

  res.flushHeaders();

  res.write('retry: 5000\n\n');
  res.write(': conexión establecida\n\n');
}

/**
 * Conexión SSE para recibir notificaciones del foro.
 */
router.get('/foro', (req, res) => {
  configurarConexionSSE(res);

  agregarCliente(res);

  const heartbeat = setInterval(() => {
    if (!res.writableEnded && !res.destroyed) {
      res.write(': heartbeat\n\n');
    }
  }, 25000);

  // Limpiar la conexión cuando se cierre la respuesta.
  res.on('close', () => {
    clearInterval(heartbeat);
    eliminarCliente(res);
  });
});

/**
 * Conexión SSE privada para recibir mensajes nuevos.
 * Cada usuario recibe únicamente sus propias notificaciones.
 */
router.get('/mensajes', (req, res) => {
  configurarConexionSSE(res);

  const usuarioId = req.usuario.id;

  agregarClienteMensajes(usuarioId, res);

  const heartbeat = setInterval(() => {
    if (!res.writableEnded && !res.destroyed) {
      res.write(': heartbeat\n\n');
    }
  }, 25000);

  // Limpiar únicamente la conexión del usuario correspondiente.
  res.on('close', () => {
    clearInterval(heartbeat);
    eliminarClienteMensajes(usuarioId, res);
  });
});

module.exports = router;