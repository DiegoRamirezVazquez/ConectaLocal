
const supabaseAdmin = require('../config/supabaseAdmin');

// =====================================================
// CONEXIONES DEL FORO
// =====================================================

const clientesConectados = new Set();

let canalForo = null;
let suscripcionIniciada = false;

/**
 * Envía notificaciones a todos los clientes conectados
 * al foro.
 */
function notificarCambiosForo(payload) {
  const evento = {
    tipo: 'foro_actualizado',
    tabla: payload.table,
    operacion: payload.eventType,
    fecha: new Date().toISOString()
  };

  const mensaje = `data: ${JSON.stringify(evento)}\n\n`;

  for (const cliente of clientesConectados) {
    try {
      if (!cliente.writableEnded) {
        cliente.write(mensaje);
      } else {
        clientesConectados.delete(cliente);
      }
    } catch (error) {
      clientesConectados.delete(cliente);
    }
  }
}

/**
 * Inicia una única suscripción de Supabase Realtime
 * para las tablas utilizadas por el foro.
 */
function iniciarSuscripcionForo() {
  if (suscripcionIniciada) {
    return;
  }

  suscripcionIniciada = true;

  canalForo = supabaseAdmin
    .channel('foro-tiempo-real')

    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'publicaciones'
      },
      notificarCambiosForo
    )

    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'comentarios'
      },
      notificarCambiosForo
    )

    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'reacciones_publicacion'
      },
      notificarCambiosForo
    )

    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'fotos_publicacion'
      },
      notificarCambiosForo
    )

    .subscribe((estado, error) => {
      if (estado === 'SUBSCRIBED') {
        console.log(
          'Supabase Realtime: foro conectado correctamente.'
        );
      }

      if (estado === 'CHANNEL_ERROR') {
        console.error(
          'Error en Supabase Realtime:',
          error
        );
      }

      if (estado === 'TIMED_OUT') {
        console.error(
          'Supabase Realtime: tiempo de conexión agotado.'
        );
      }

      if (estado === 'CLOSED') {
        console.warn(
          'Supabase Realtime: canal cerrado.'
        );
      }
    });
}

// =====================================================
// CLIENTES SSE DEL FORO
// =====================================================

/**
 * Registra un cliente conectado al foro.
 */
function agregarCliente(res) {
  clientesConectados.add(res);

  console.log(
    `Cliente conectado al foro. Total: ${clientesConectados.size}`
  );
}

/**
 * Desconecta un cliente del foro.
 */
function eliminarCliente(res) {
  clientesConectados.delete(res);

  console.log(
    `Cliente desconectado del foro. Total: ${clientesConectados.size}`
  );
}

// =====================================================
// CLIENTES SSE DE MENSAJERÍA PRIVADA
// =====================================================

// Cada usuario tendrá su propio conjunto de conexiones.
const clientesMensajes = new Map();

/**
 * Registra una conexión SSE para un usuario específico.
 */
function agregarClienteMensajes(usuarioId, res) {
  const id = String(usuarioId);

  if (!clientesMensajes.has(id)) {
    clientesMensajes.set(id, new Set());
  }

  clientesMensajes.get(id).add(res);

  console.log(
    `Usuario conectado a mensajería: ${id}`
  );
}

/**
 * Elimina una conexión SSE de un usuario.
 */
function eliminarClienteMensajes(usuarioId, res) {
  const id = String(usuarioId);
  const conexiones = clientesMensajes.get(id);

  if (!conexiones) {
    return;
  }

  conexiones.delete(res);

  if (conexiones.size === 0) {
    clientesMensajes.delete(id);
  }

  console.log(
    `Usuario desconectado de mensajería: ${id}`
  );
}

/**
 * Envía una notificación exclusivamente al destinatario.
 */
function notificarUsuarioMensajes(usuarioId, evento) {
  const id = String(usuarioId);
  const conexiones = clientesMensajes.get(id);

  if (!conexiones || conexiones.size === 0) {
    return;
  }

  const mensaje = `data: ${JSON.stringify(evento)}\n\n`;

  for (const cliente of conexiones) {
    try {
      if (!cliente.writableEnded) {
        cliente.write(mensaje);
      } else {
        conexiones.delete(cliente);
      }
    } catch (error) {
      conexiones.delete(cliente);
    }
  }

  if (conexiones.size === 0) {
    clientesMensajes.delete(id);
  }
}

// =====================================================
// NOTIFICACIÓN DE MENSAJES NUEVOS
// =====================================================

/**
 * Identifica al destinatario de una conversación
 * y le envía una notificación de mensaje nuevo.
 *
 * Si el remitente es el usuario, notifica al trabajador.
 * Si el remitente es el trabajador, notifica al usuario.
 */
async function notificarNuevoMensaje(conversacionId, remitenteId) {
  try {
    // Consultar la conversación.
    const { data: conversacion, error } = await supabaseAdmin
      .from('conversaciones')
      .select('id, usuario_id, negocio_id')
      .eq('id', conversacionId)
      .single();

    if (error || !conversacion) {
      console.error(
        'No se pudo localizar la conversación:',
        error?.message
      );
      return;
    }

    // Consultar al propietario del negocio.
    const { data: negocio, error: errorNegocio } = await supabaseAdmin
      .from('negocios')
      .select('propietario_id')
      .eq('id', conversacion.negocio_id)
      .single();

    if (errorNegocio || !negocio) {
      console.error(
        'No se pudo localizar al propietario del negocio:',
        errorNegocio?.message
      );
      return;
    }

    // Determinar quién debe recibir la notificación.
    const destinatarioId =
      String(remitenteId) === String(conversacion.usuario_id)
        ? negocio.propietario_id
        : conversacion.usuario_id;

    if (!destinatarioId) {
      return;
    }

    // Enviar evento privado.
    notificarUsuarioMensajes(destinatarioId, {
      tipo: 'mensaje_nuevo',
      conversacionId: conversacion.id,
      remitenteId,
      fecha: new Date().toISOString()
    });

  } catch (error) {
    console.error(
      'Error al notificar mensaje nuevo:',
      error.message
    );
  }
}

// =====================================================
// EXPORTACIONES
// =====================================================

module.exports = {
  iniciarSuscripcionForo,
  agregarCliente,
  eliminarCliente,
  agregarClienteMensajes,
  eliminarClienteMensajes,
  notificarNuevoMensaje
};
