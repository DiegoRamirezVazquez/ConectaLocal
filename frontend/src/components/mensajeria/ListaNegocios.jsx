
import { Store, MessageCircle } from 'lucide-react';

const ListaNegocios = ({
    negocios = [],
    negocioSeleccionado,
    onSeleccionarNegocio
}) => {
    return (
        <div className="mensajes-negocios">
            <div className="mensajes-panel-titulo">
                <h2>Mis negocios</h2>
                <span>{negocios.length}</span>
            </div>

            <div className="mensajes-negocios-lista">
                {negocios.length === 0 ? (
                    <div className="mensajes-vacio">
                        <Store size={28} />
                        <p>Aún no tienes negocios registrados.</p>
                    </div>
                ) : (
                    negocios.map((negocio) => {
                        const mensajesNoLeidos = (
                            negocio.conversaciones || []
                        ).reduce(
                            (total, conversacion) =>
                                total + (conversacion.mensajes_no_leidos || 0),
                            0
                        );

                        const conversaciones = negocio.conversaciones?.length || 0;

                        return (
                            <button
                                key={negocio.id}
                                type="button"
                                className={`mensajes-negocio-item ${
                                    negocioSeleccionado === negocio.id
                                        ? 'seleccionado'
                                        : ''
                                }`}
                                onClick={() => onSeleccionarNegocio(negocio)}
                            >
                                <div className="mensajes-negocio-icono">
                                    <Store size={21} />
                                </div>

                                <div className="mensajes-negocio-info">
                                    <strong>{negocio.nombre}</strong>

                                    <span>
                                        {conversaciones}{' '}
                                        {conversaciones === 1
                                            ? 'conversación'
                                            : 'conversaciones'}
                                    </span>
                                </div>

                                {mensajesNoLeidos > 0 && (
                                    <span
                                        className="mensajes-negocio-no-leidos"
                                        title={`${mensajesNoLeidos} mensajes sin leer`}
                                    >
                                        <MessageCircle size={13} />
                                        {mensajesNoLeidos}
                                    </span>
                                )}
                            </button>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default ListaNegocios;
