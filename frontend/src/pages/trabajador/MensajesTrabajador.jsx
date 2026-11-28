
import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, RefreshCw } from 'lucide-react';
import { obtenerConversaciones } from '../../services/mensajesService';
import { conectarEventosMensajes } from '../../services/tiempoRealService';
import TrabajadorSidebar from '../../components/trabajador/TrabajadorSidebar';
import ListaNegocios from '../../components/mensajeria/ListaNegocios';
import ListaConversaciones from '../../components/mensajeria/ListaConversaciones';
import Chat from '../../components/mensajeria/Chat';
import './TrabajadorDashboard.css';
import './MensajesTrabajador.css';

const MensajesTrabajador = () => {
    const [negocios, setNegocios] = useState([]);
    const [negocioSeleccionado, setNegocioSeleccionado] = useState(null);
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
            const lista = respuesta.negocios || [];

            setNegocios(lista);

            setNegocioSeleccionado(actual => {
                const existe = lista.find(negocio => negocio.id === actual);
                return existe ? existe.id : lista[0]?.id || null;
            });

            setConversacionSeleccionada(actual => {
                if (!actual) return null;

                for (const negocio of lista) {
                    const conversacion = negocio.conversaciones?.find(
                        item => String(item.id) === String(actual.id)
                    );

                    if (conversacion) return conversacion;
                }

                return null;
            });
        } catch (err) {
            setError(err.message || 'No se pudieron cargar las conversaciones.');
        } finally {
            if (!silencioso) setCargando(false);
        }
    }, []);

    useEffect(() => {
        cargarConversaciones();
    }, [cargarConversaciones]);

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

    const negocioActual = negocios.find(
        negocio => negocio.id === negocioSeleccionado
    );

    const seleccionarNegocio = (negocio) => {
        setNegocioSeleccionado(negocio.id);
        setConversacionSeleccionada(null);
    };

    const seleccionarConversacion = (conversacion) => {
        setConversacionSeleccionada(conversacion);
    };

    const manejarLeidos = useCallback(() => {
        cargarConversaciones({ silencioso: true });
    }, [cargarConversaciones]);

    return (
        <div className="td-layout mensajes-layout">
            <TrabajadorSidebar />

            <main className="td-main mensajes-main">
                <header className="td-cabecera mensajes-cabecera">
                    <div>
                        <span className="td-eyebrow">PANEL DE TRABAJADOR</span>
                        <h1>Mensajería</h1>
                    </div>

                    <button
                        type="button"
                        className="mensajes-recargar"
                        onClick={cargarConversaciones}
                        disabled={cargando}
                        title="Actualizar conversaciones"
                    >
                        <RefreshCw size={18} />
                        Actualizar
                    </button>
                </header>

                {error && (
                    <div className="mensajes-alerta">
                        {error}
                        <button type="button" onClick={cargarConversaciones}>
                            Reintentar
                        </button>
                    </div>
                )}

                {cargando ? (
                    <div className="mensajes-cargando">
                        <RefreshCw size={25} />
                        <p>Cargando conversaciones...</p>
                    </div>
                ) : (
                    <section className="mensajes-contenedor">
                        <ListaNegocios
                            negocios={negocios}
                            negocioSeleccionado={negocioSeleccionado}
                            onSeleccionarNegocio={seleccionarNegocio}
                        />

                        <ListaConversaciones
                            conversaciones={negocioActual?.conversaciones || []}
                            conversacionSeleccionada={conversacionSeleccionada?.id}
                            onSeleccionarConversacion={seleccionarConversacion}
                        />

                        <Chat
                            conversacion={conversacionSeleccionada}
                            rol="trabajador"
                            actualizacion={actualizacionChat}
                            onLeidos={manejarLeidos}
                        />
                    </section>
                )}

                {!cargando && negocios.length === 0 && !error && (
                    <div className="mensajes-sin-negocios">
                        <MessageCircle size={35} />
                        <h2>Aún no tienes conversaciones</h2>
                        <p>
                            Cuando un cliente contacte alguno de tus negocios,
                            su conversación aparecerá aquí.
                        </p>
                    </div>
                )}

                <footer className="td-pie">
                    <span>ConectaLocal © 2026</span>
                    <span>Conecta con lo mejor de tu comunidad.</span>
                </footer>
            </main>
        </div>
    );
};

export default MensajesTrabajador;
