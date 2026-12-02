
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import TarjetasEstadisticas from '../../components/administrador/TarjetasEstadisticas';
import TablaSolicitudes from '../../components/administrador/TablaSolicitudes';
import { obtenerSolicitudesAdmin } from '../../services/administradorService';

import './AdministradorDashboard.css';

const AdministradorDashboard = () => {
    const [solicitudes, setSolicitudes] = useState([]);
    const [resumen, setResumen] = useState({
        pendientes: 0,
        aprobadas: 0,
        rechazadas: 0,
        total: 0
    });

    const [filtro, setFiltro] = useState('todas');
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    const navigate = useNavigate();

    const cargarSolicitudes = useCallback(async () => {
        try {
            setCargando(true);
            setError('');

            const resultado = await obtenerSolicitudesAdmin();

            setSolicitudes(resultado.solicitudes || []);
            setResumen(resultado.resumen || {
                pendientes: 0,
                aprobadas: 0,
                rechazadas: 0,
                total: 0
            });
        } catch (err) {
            console.error('Error al cargar solicitudes:', err);
            setError(err.message || 'No fue posible cargar las solicitudes.');
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        cargarSolicitudes();
    }, [cargarSolicitudes]);

    const solicitudesFiltradas = filtro === 'todas'
        ? solicitudes
        : solicitudes.filter(
            (solicitud) => solicitud.estado === filtro
        );

    return (
        <main className="admin-contenido">
            <header className="admin-header">
                <div className="admin-header-texto">
                    <span className="admin-header-subtitulo">
                        CONECTALOCAL / ADMINISTRACIÓN
                    </span>

                    <h1>Panel de administración</h1>

                    <p>
                        Gestiona las solicitudes de registro de negocios.
                    </p>
                </div>

                <div className="admin-header-acciones">
                    <span className="admin-rol">Administrador</span>
                </div>
            </header>

            <section className="admin-bienvenida">
                <div>
                    <span className="admin-eyebrow">VISTA GENERAL</span>

                    <h2>Resumen general</h2>

                    <p>
                        Consulta el estado de las solicitudes recibidas
                        en la plataforma.
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-boton-actualizar"
                    onClick={cargarSolicitudes}
                    disabled={cargando}
                >
                    <span aria-hidden="true">↻</span>
                    {cargando ? 'Actualizando...' : 'Actualizar'}
                </button>
            </section>

            <TarjetasEstadisticas resumen={resumen} />

            <section className="admin-seccion-solicitudes">
                <div className="admin-seccion-encabezado">
                    <div>
                        <span className="admin-eyebrow">
                            GESTIÓN DE REGISTROS
                        </span>

                        <h2>Solicitudes recibidas</h2>

                        <p>
                            Revisa la información enviada y el estado
                            de cada solicitud.
                        </p>
                    </div>

                    <span className="admin-total-listado">
                        {solicitudesFiltradas.length}{' '}
                        {solicitudesFiltradas.length === 1
                            ? 'registro'
                            : 'registros'}
                    </span>
                </div>

                <div
                    className="admin-filtros"
                    role="group"
                    aria-label="Filtrar solicitudes"
                >
                    {[
                        { valor: 'todas', texto: 'Todas' },
                        { valor: 'pendiente', texto: 'Pendientes' },
                        { valor: 'aprobada', texto: 'Aprobadas' },
                        { valor: 'rechazada', texto: 'Rechazadas' }
                    ].map((opcion) => (
                        <button
                            key={opcion.valor}
                            type="button"
                            className={
                                filtro === opcion.valor
                                    ? 'admin-filtro activo'
                                    : 'admin-filtro'
                            }
                            onClick={() => setFiltro(opcion.valor)}
                            aria-pressed={filtro === opcion.valor}
                        >
                            {opcion.texto}
                        </button>
                    ))}
                </div>

                {cargando ? (
                    <div className="admin-mensaje">
                        <span className="admin-spinner" />
                        <p>Cargando solicitudes...</p>
                    </div>
                ) : error ? (
                    <div className="admin-error" role="alert">
                        <strong>
                            No fue posible cargar las solicitudes
                        </strong>

                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={cargarSolicitudes}
                        >
                            Intentar nuevamente
                        </button>
                    </div>
                ) : (
                    <TablaSolicitudes
                        solicitudes={solicitudesFiltradas}
                        onVerDetalle={(solicitud) =>
                            navigate(
                                `/administrador/solicitudes/${solicitud.id}`
                            )
                        }
                    />
                )}
            </section>
        </main>
    );
};

export default AdministradorDashboard;
