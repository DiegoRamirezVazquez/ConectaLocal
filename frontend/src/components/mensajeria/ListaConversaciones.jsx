import { MessageCircle, UserRound } from 'lucide-react';

const ListaConversaciones = ({
    conversaciones = [],
    conversacionSeleccionada,
    onSeleccionarConversacion
}) => {
    const formatearFecha = (fecha) => {
        if (!fecha) return '';
        const fechaMensaje = new Date(fecha);
        return fechaMensaje.toLocaleDateString('es-MX', {
            day: '2-digit',
            month: 'short'
        });
    };
    return (
        <div className="mensajes-conversaciones">
            <div className="mensajes-panel-titulo">
                <h2>Conversaciones</h2>
                <span>{conversaciones.length}</span>
            </div>
            <div className="mensajes-conversaciones-lista">
                {conversaciones.length === 0 ? (
                    <div className="mensajes-vacio">
                        <MessageCircle size={28} />
                        <p>Este negocio aún no tiene conversaciones.</p>
                    </div>
                ) : (
                    conversaciones.map((conversacion) => {
                        const usuario = conversacion.usuario;
                        const ultimoMensaje = conversacion.ultimo_mensaje;
                        return (
                            <button
                                key={conversacion.id}
                                type="button"
                                className={`mensajes-conversacion-item ${
                                    conversacionSeleccionada === conversacion.id ? 'seleccionado' : ''
                                }`}
                                onClick={() => onSeleccionarConversacion(conversacion)}
                            >
                                <div className="mensajes-avatar">
                                    {usuario?.avatar_url ? (
                                        <img src={usuario.avatar_url} alt={usuario.nombre || 'Cliente'} />
                                    ) : (
                                        <UserRound size={23} />
                                    )}
                                </div>
                                <div className="mensajes-conversacion-info">
                                    <div className="mensajes-conversacion-superior">
                                        <strong>{usuario?.nombre || 'Usuario'}</strong>
                                        <span>{formatearFecha(ultimoMensaje?.creado_en || conversacion.actualizado_en)}</span>
                                    </div>
                                    <div className="mensajes-conversacion-inferior">
                                        <p>{ultimoMensaje?.contenido || 'Inicia una conversación'}</p>
                                        {conversacion.mensajes_no_leidos > 0 && (
                                            <span className="mensajes-no-leidos">
                                                {conversacion.mensajes_no_leidos}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </button>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default ListaConversaciones;
