
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { RefreshCw, MessageCircle } from 'lucide-react';
import { obtenerConversaciones } from '../../services/mensajesService';
import { conectarEventosMensajes } from '../../services/tiempoRealService';
import ListaConversacionesUsuario from '../../components/mensajeria/ListaConversacionesUsuario';
import Chat from '../../components/mensajeria/Chat';
import './MensajesUsuario.css';
import '../trabajador/MensajesTrabajador.css';

const MensajesUsuario = () => {
    const location = useLocation();

    const [conversaciones, setConversaciones] = useState([]);
    const [conversacionSeleccionada, setConversacionSeleccionada] = useState(null);
    const [actualizacionChat, setActualizacionChat] = useState(0);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    const conversacionRef = useRef(null);

    useEffect(() => {
        conversacionRef.current = conversacionSeleccionada;
    }, [conversacionSeleccionada]);

    const cargarConversaciones = useCallback(async ({ silencioso = false } = {}) => {
        try {
            if (!silencioso) setCargando(true);
            setError('');

            const respuesta = await obtenerConversaciones();
            const lista = respuesta.conversaciones || [];

            setConversaciones(lista);

            setConversacionSeleccionada(actual => {
                if (!actual) return null;

                return lista.find(
                    conversacion => String(conversacion.id) === String(actual.id)
                ) || null;
            });
        } catch (err) {
            setError(err.message || 'No se pudieron cargar tus conversaciones.');
        } finally {
            if (!silencioso) setCargando(false);
        }
    }, []);

    useEffect(() => {
        cargarConversaciones();
    }, [cargarConversaciones]);

    useEffect(() => {
        const conversacionId = location.state?.conversacionId;

        if (!conversacionId || conversaciones.length === 0) return;

        const conversacion = conversaciones.find(
            item => String(item.id) === String(conversacionId)
        );

        if (conversacion) {
            setConversacionSeleccionada(conversacion);
        }
    }, [location.state, conversaciones]);

    // Escuchar mensajes nuevos en tiempo real.
    useEffect(() => {
        const desconectar = conectarEventosMensajes(evento => {
            cargarConversaciones({ silencioso: true });

            if (
                String(evento.conversacionId) ===
                String(conversacionRef.current?.id)
            ) {
                setActualizacionChat(actual => actual + 1);
            }
        });

        return () => desconectar();
    }, [cargarConversaciones]);

    const manejarLeidos = useCallback(() => {
        cargarConversaciones({ silencioso: true });
    }, [cargarConversaciones]);

    return (
        <main className="mensajes-usuario">
            <header className="mensajes-usuario-cabecera">
                <div>
                    <span>CONECTALOCAL</span>
                    <h1>Mis mensajes</h1>
                </div>

                <button
                    type="button"
                    onClick={cargarConversaciones}
                    disabled={cargando}
                >
                    <RefreshCw size={17} />
                    Actualizar
                </button>
            </header>

            {error && (
                <div className="mensajes-usuario-error" role="alert">
                    {error}
                    <button type="button" onClick={cargarConversaciones}>
                        Reintentar
                    </button>
                </div>
            )}

            {cargando ? (
                <div className="mensajes-usuario-cargando">
                    <RefreshCw size={25} />
                    <p>Cargando tus conversaciones...</p>
                </div>
            ) : (
                <section className="mensajes-usuario-contenedor">
                    <ListaConversacionesUsuario
                        conversaciones={conversaciones}
                        conversacionSeleccionada={conversacionSeleccionada?.id}
                        onSeleccionarConversacion={setConversacionSeleccionada}
                    />

                    <Chat
                        conversacion={conversacionSeleccionada}
                        rol="usuario"
                        actualizacion={actualizacionChat}
                        onLeidos={manejarLeidos}
                    />
                </section>
            )}

            {!cargando && conversaciones.length === 0 && !error && (
                <div className="mensajes-usuario-sin-conversaciones">
                    <MessageCircle size={32} />
                    <h2>¡Todavía no has contactado ningún negocio!</h2>
                    <p>
                        Explora los negocios de ConectaLocal y envíales
                        un mensaje para comenzar.
                    </p>
                </div>
            )}
        </main>
    );
};

export default MensajesUsuario;
