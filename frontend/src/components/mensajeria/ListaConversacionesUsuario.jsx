
import { MessageCircle, Store } from 'lucide-react';

const ListaConversacionesUsuario = ({
    conversaciones = [],
    conversacionSeleccionada,
    onSeleccionarConversacion
}) => {
    const formatearFecha = (fecha) => {
        if (!fecha) return '';
        return new Date(fecha).toLocaleDateString('es-MX', {
            day: '2-digit',
            month: 'short'
        });
    };

    return (
        <section className="mensajes-usuario-lista">
            <header className="mensajes-usuario-lista-header">
                <h2>Mis conversaciones</h2>
                <span>{conversaciones.length}</span>
            </header>
            <div className="mensajes-usuario-items">
                {conversaciones.length === 0 ? (
                    <div className="mensajes-usuario-vacio">
                        <MessageCircle size={34} />
                        <p>Aún no tienes conversaciones.</p>
                        <small>Cuando contactes un negocio, aparecerá aquí.</small>
                    </div>
                ) : (
                    conversaciones.map((conversacion) => (
                        <button
                            key={conversacion.id}
                            type="button"
                            className={`mensajes-usuario-item ${
                                conversacionSeleccionada === conversacion.id ? 'seleccionado' : ''
                            }`}
                            onClick={() => onSeleccionarConversacion(conversacion)}
                        >
                            <div className="mensajes-usuario-avatar">
                                <Store size={22} />
                            </div>
                            <div className="mensajes-usuario-info">
                                <div className="mensajes-usuario-superior">
                                    <strong>{conversacion.negocio?.nombre || 'Negocio'}</strong>
                                    <span>
                                        {formatearFecha(
                                            conversacion.ultimo_mensaje?.creado_en ||
                                            conversacion.actualizado_en
                                        )}
                                    </span>
                                </div>
                                <div className="mensajes-usuario-inferior">
                                    <p>{conversacion.ultimo_mensaje?.contenido || 'Inicia una conversación'}</p>
                                    {conversacion.mensajes_no_leidos > 0 && (
                                        <span className="mensajes-usuario-no-leidos">
                                            {conversacion.mensajes_no_leidos}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </button>
                    ))
                )}
            </div>
        </section>
    );
};

export default ListaConversacionesUsuario;
