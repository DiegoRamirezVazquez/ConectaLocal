
import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState
} from 'react';

import {
    Send,
    MessageCircle,
    UserRound,
    ChevronUp
} from 'lucide-react';

import {
    obtenerMensajes,
    enviarMensaje,
    marcarMensajesLeidos
} from '../../services/mensajesService';

// Combinar mensajes evitando duplicados y conservando
// el orden cronológico.
const combinarMensajes = (existentes, nuevos) => {
    const mapa = new Map();

    [...existentes, ...nuevos].forEach(mensaje => {
        if (mensaje?.id) {
            mapa.set(mensaje.id, mensaje);
        }
    });

    return Array.from(mapa.values()).sort((a, b) => {
        const fechaA = new Date(a.creado_en).getTime();
        const fechaB = new Date(b.creado_en).getTime();

        if (fechaA !== fechaB) {
            return fechaA - fechaB;
        }

        return String(a.id).localeCompare(String(b.id));
    });
};

const Chat = ({
    conversacion,
    rol = 'trabajador',
    actualizacion = 0,
    onLeidos
}) => {
    const [mensajes, setMensajes] = useState([]);
    const [contenido, setContenido] = useState('');
    const [cargando, setCargando] = useState(false);
    const [cargandoAnteriores, setCargandoAnteriores] = useState(false);
    const [hayMas, setHayMas] = useState(false);
    const [cursor, setCursor] = useState(null);
    const [enviando, setEnviando] = useState(false);
    const [error, setError] = useState('');

    const mensajesRef = useRef(null);
    const conversacionIdRef = useRef(null);

    // Referencias para controlar el desplazamiento.
    const restaurarScrollRef = useRef(null);
    const desplazarAlFinalRef = useRef(false);

    // Evitar consultas duplicadas por actualizaciones.
    const ultimaActualizacionRef = useRef(actualizacion);

    // Mantener la posición del historial después de modificar mensajes.
    useLayoutEffect(() => {
        const historial = mensajesRef.current;

        if (!historial) return;

        if (restaurarScrollRef.current !== null) {
            const posicion = restaurarScrollRef.current;

            const diferencia =
                historial.scrollHeight - posicion.altura;

            historial.scrollTop = posicion.scrollTop + diferencia;

            restaurarScrollRef.current = null;
            return;
        }

        if (desplazarAlFinalRef.current) {
            historial.scrollTop = historial.scrollHeight;
            desplazarAlFinalRef.current = false;
        }
    }, [mensajes]);

    // Cargar los últimos 50 mensajes al cambiar de conversación.
    useEffect(() => {
        if (!conversacion?.id) {
            conversacionIdRef.current = null;

            setMensajes([]);
            setHayMas(false);
            setCursor(null);
            setError('');
            setCargando(false);

            return;
        }

        const conversacionId = conversacion.id;
        let activo = true;

        conversacionIdRef.current = conversacionId;

        setMensajes([]);
        setHayMas(false);
        setCursor(null);
        setError('');
        setCargando(true);

        desplazarAlFinalRef.current = false;
        restaurarScrollRef.current = null;

        const cargarMensajes = async () => {
            try {
                const respuesta = await obtenerMensajes(conversacionId);

                if (
                    !activo ||
                    conversacionIdRef.current !== conversacionId
                ) return;

                setMensajes(respuesta.mensajes || []);
                setHayMas(Boolean(respuesta.hayMas));
                setCursor(respuesta.siguienteCursor || null);

                desplazarAlFinalRef.current = true;

                // Marcar los mensajes como leídos.
                marcarMensajesLeidos(conversacionId)
                    .then(() => {
                        if (
                            !activo ||
                            conversacionIdRef.current !== conversacionId
                        ) return;

                        onLeidos?.(conversacionId);

                        window.dispatchEvent(
                            new Event('mensajes:leidos')
                        );
                    })
                    .catch(err => {
                        console.error(
                            'Error al marcar mensajes como leídos:',
                            err
                        );
                    });

            } catch (err) {
                if (activo) {
                    setError(
                        err.message ||
                        'No se pudieron cargar los mensajes.'
                    );
                }
            } finally {
                if (activo) {
                    setCargando(false);
                }
            }
        };

        cargarMensajes();

        return () => {
            activo = false;
        };
    }, [conversacion?.id]);

    // Actualizar el historial cuando llega un evento de tiempo real.
    useEffect(() => {
        if (!conversacion?.id) return;

        if (ultimaActualizacionRef.current === actualizacion) {
            return;
        }

        ultimaActualizacionRef.current = actualizacion;

        const conversacionId = conversacion.id;
        let activo = true;

        const actualizarMensajes = async () => {
            const historial = mensajesRef.current;

            // Solo bajar automáticamente si el usuario ya estaba
            // cerca del final de la conversación.
            const estabaAlFinal = historial
                ? historial.scrollHeight -
                    historial.scrollTop -
                    historial.clientHeight < 120
                : true;

            try {
                const respuesta = await obtenerMensajes(conversacionId);

                if (
                    !activo ||
                    conversacionIdRef.current !== conversacionId
                ) return;

                const nuevosMensajes = respuesta.mensajes || [];

                setMensajes(actuales =>
                    combinarMensajes(actuales, nuevosMensajes)
                );

                if (estabaAlFinal) {
                    desplazarAlFinalRef.current = true;
                }

                // La conversación está abierta, por lo que los mensajes
                // recibidos deben marcarse como leídos.
                marcarMensajesLeidos(conversacionId)
                    .then(() => {
                        if (
                            !activo ||
                            conversacionIdRef.current !== conversacionId
                        ) return;

                        onLeidos?.(conversacionId);

                        window.dispatchEvent(
                            new Event('mensajes:leidos')
                        );
                    })
                    .catch(err => {
                        console.error(
                            'Error al actualizar mensajes leídos:',
                            err
                        );
                    });

            } catch (err) {
                if (activo) {
                    console.error(
                        'Error al actualizar el chat:',
                        err
                    );
                }
            }
        };

        actualizarMensajes();

        return () => {
            activo = false;
        };
    }, [actualizacion, conversacion?.id]);

    // Cargar mensajes anteriores sin perder la posición del scroll.
    const cargarAnteriores = async () => {
        if (
            !conversacion?.id ||
            !cursor ||
            cargandoAnteriores ||
            !hayMas
        ) return;

        const conversacionId = conversacion.id;
        const historial = mensajesRef.current;

        if (historial) {
            restaurarScrollRef.current = {
                altura: historial.scrollHeight,
                scrollTop: historial.scrollTop
            };
        }

        try {
            setCargandoAnteriores(true);
            setError('');

            const respuesta = await obtenerMensajes(
                conversacionId,
                cursor
            );

            if (
                conversacionIdRef.current !== conversacionId
            ) return;

            const anteriores = respuesta.mensajes || [];

            setMensajes(actuales =>
                combinarMensajes(actuales, anteriores)
            );

            setHayMas(Boolean(respuesta.hayMas));
            setCursor(respuesta.siguienteCursor || null);

        } catch (err) {
            restaurarScrollRef.current = null;

            setError(
                err.message ||
                'No se pudieron cargar los mensajes anteriores.'
            );
        } finally {
            setCargandoAnteriores(false);
        }
    };

    // Enviar mensaje.
    const manejarEnvio = async (e) => {
        e.preventDefault();

        const texto = contenido.trim();

        if (
            !texto ||
            enviando ||
            !conversacion?.id
        ) return;

        const conversacionId = conversacion.id;

        try {
            setEnviando(true);
            setError('');

            const respuesta = await enviarMensaje(
                conversacionId,
                texto
            );

            if (
                conversacionIdRef.current !== conversacionId
            ) return;

            if (respuesta?.data) {
                desplazarAlFinalRef.current = true;

                setMensajes(actuales =>
                    combinarMensajes(actuales, [respuesta.data])
                );
            }

            setContenido('');

        } catch (err) {
            setError(
                err.message ||
                'No se pudo enviar el mensaje.'
            );
        } finally {
            setEnviando(false);
        }
    };

    // Formatear hora del mensaje.
    const formatearHora = (fecha) => {
        if (!fecha) return '';

        return new Date(fecha).toLocaleTimeString('es-MX', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    if (!conversacion) {
        return (
            <div className="mensajes-chat-vacio">
                <MessageCircle size={48} />

                <h2>Selecciona una conversación</h2>

                <p>
                    Elige un cliente para comenzar a intercambiar mensajes.
                </p>
            </div>
        );
    }

    return (
        <div className="mensajes-chat">

            <div className="mensajes-chat-header">
                <div className="mensajes-avatar">
                    {conversacion.usuario?.avatar_url ? (
                        <img
                            src={conversacion.usuario.avatar_url}
                            alt="Cliente"
                        />
                    ) : (
                        <UserRound size={23} />
                    )}
                </div>

                <div>
                    <strong>
                        {conversacion.usuario?.nombre ||
                            conversacion.negocio?.nombre ||
                            'Conversación'}
                    </strong>

                    <span>
                        {rol === 'trabajador'
                            ? 'Cliente'
                            : conversacion.negocio?.nombre || 'Negocio'}
                    </span>
                </div>
            </div>

            <div
                className="mensajes-chat-historial"
                ref={mensajesRef}
            >
                {hayMas && (
                    <button
                        type="button"
                        className="mensajes-cargar-anteriores"
                        onClick={cargarAnteriores}
                        disabled={cargandoAnteriores}
                    >
                        <ChevronUp size={17} />

                        {cargandoAnteriores
                            ? 'Cargando anteriores...'
                            : 'Cargar mensajes anteriores'}
                    </button>
                )}

                {cargando && (
                    <p className="mensajes-estado">
                        Cargando mensajes...
                    </p>
                )}

                {!cargando && mensajes.length === 0 && (
                    <p className="mensajes-estado">
                        Todavía no hay mensajes. ¡Saluda!
                    </p>
                )}

                {mensajes.map(mensaje => (
                    <div
                        key={mensaje.id}
                        className={`mensaje-burbuja ${
                            mensaje.es_propio
                                ? 'mensaje-propio'
                                : 'mensaje-recibido'
                        }`}
                    >
                        <p>{mensaje.contenido}</p>

                        <span>
                            {formatearHora(mensaje.creado_en)}
                        </span>
                    </div>
                ))}
            </div>

            {error && (
                <p className="mensajes-error">
                    {error}
                </p>
            )}

            <form
                className="mensajes-chat-formulario"
                onSubmit={manejarEnvio}
            >
                <input
                    type="text"
                    value={contenido}
                    onChange={e => setContenido(e.target.value)}
                    placeholder="Escribe un mensaje..."
                    maxLength={2000}
                    disabled={enviando}
                />

                <button
                    type="submit"
                    disabled={!contenido.trim() || enviando}
                    aria-label="Enviar mensaje"
                >
                    <Send size={19} />
                </button>
            </form>

        </div>
    );
};

export default Chat;
