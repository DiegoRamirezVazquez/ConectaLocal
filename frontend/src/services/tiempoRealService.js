
const API_URL = import.meta.env.VITE_API_URL;

/**
 * Conexión SSE para recibir actualizaciones del foro.
 */
export function conectarEventosForo(onActualizacion, onEstado) {
  if (!API_URL) {
    console.error('No está configurada VITE_API_URL.');
    onEstado?.('error');
    return () => {};
  }

  const eventos = new EventSource(`${API_URL}/eventos/foro`, {
    withCredentials: true
  });

  eventos.onopen = () => {
    console.log('Conexión en tiempo real del foro establecida.');
    onEstado?.('conectado');
  };

  eventos.onmessage = (event) => {
    try {
      const datos = JSON.parse(event.data);

      if (datos.tipo === 'foro_actualizado') {
        onActualizacion?.(datos);
      }
    } catch (error) {
      console.error('No se pudo procesar el evento del foro:', error);
    }
  };

  eventos.onerror = () => {
    onEstado?.('reconectando');
  };

  return () => {
    eventos.close();
    console.log('Conexión en tiempo real del foro cerrada.');
  };
}

/**
 * Conexión SSE para recibir notificaciones privadas.
 */
export function conectarEventosMensajes(onNuevoMensaje, onEstado) {
  if (!API_URL) {
    console.error('No está configurada VITE_API_URL.');
    onEstado?.('error');
    return () => {};
  }

  const eventos = new EventSource(`${API_URL}/eventos/mensajes`, {
    withCredentials: true
  });

  eventos.onopen = () => {
    console.log('Conexión en tiempo real de mensajería establecida.');
    onEstado?.('conectado');
  };

  eventos.onmessage = (event) => {
    try {
      const datos = JSON.parse(event.data);

      if (datos.tipo === 'mensaje_nuevo') {
        onNuevoMensaje?.(datos);
      }
    } catch (error) {
      console.error('No se pudo procesar la notificación:', error);
    }
  };

  eventos.onerror = () => {
    onEstado?.('reconectando');
  };

  return () => {
    eventos.close();
    console.log('Conexión de mensajería cerrada.');
  };
}
