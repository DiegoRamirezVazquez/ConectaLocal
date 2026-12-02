
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Search,
    Star,
    MessageSquare,
    Flag,
    RefreshCw,
    Eye,
    X,
    CalendarDays,
    Store,
    UserRound,
    CheckCircle2,
    XCircle,
    Clock3,
    ChevronLeft,
    ChevronRight,
    ShieldCheck
} from 'lucide-react';

import {
    obtenerResenasAdmin,
    obtenerReportesResenasAdmin,
    resolverReporteResenaAdmin
} from '../../services/administradorService';

import './ResenasAdmin.css';

const LIMITE = 10;

const ResenasAdmin = () => {
    const [seccion, setSeccion] = useState('resenas');

    const [resenas, setResenas] = useState([]);
    const [reportes, setReportes] = useState([]);

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [actualizando, setActualizando] = useState(false);

    const [busqueda, setBusqueda] = useState('');
    const [filtroEstrellas, setFiltroEstrellas] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');

    const [paginaResenas, setPaginaResenas] = useState(1);
    const [paginaReportes, setPaginaReportes] = useState(1);

    const [resenaSeleccionada, setResenaSeleccionada] = useState(null);
    const [reporteSeleccionado, setReporteSeleccionado] = useState(null);

    const [estadoResolucion, setEstadoResolucion] = useState('');
    const [observaciones, setObservaciones] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [errorAccion, setErrorAccion] = useState('');
    const [mensajeAccion, setMensajeAccion] = useState('');

    // Normalizar respuestas del servicio.
    const extraerLista = (respuesta, posiblesClaves) => {
        if (Array.isArray(respuesta)) return respuesta;

        for (const clave of posiblesClaves) {
            if (Array.isArray(respuesta?.[clave])) {
                return respuesta[clave];
            }
        }

        return [];
    };

    // CARGAR RESEÑAS.
    const cargarResenas = useCallback(async () => {
        const respuesta = await obtenerResenasAdmin();

        if (!respuesta?.success) {
            throw new Error(
                respuesta?.mensaje || 'No fue posible cargar las reseñas.'
            );
        }

        setResenas(
            extraerLista(respuesta, ['resenas', 'resultados', 'data'])
        );
    }, []);

    // CARGAR REPORTES.
    const cargarReportes = useCallback(async () => {
        const respuesta = await obtenerReportesResenasAdmin();

        if (!respuesta?.success) {
            throw new Error(
                respuesta?.mensaje || 'No fue posible cargar los reportes.'
            );
        }

        setReportes(
            extraerLista(respuesta, ['reportes', 'resultados', 'data'])
        );
    }, []);

    // CARGAR INFORMACIÓN.
    const cargarInformacion = useCallback(async () => {
        try {
            setCargando(true);
            setError('');

            await Promise.all([
                cargarResenas(),
                cargarReportes()
            ]);
        } catch (err) {
            setError(
                err.message || 'Ocurrió un error al consultar la información.'
            );
        } finally {
            setCargando(false);
        }
    }, [cargarResenas, cargarReportes]);

    useEffect(() => {
        cargarInformacion();
    }, [cargarInformacion]);

    // FECHAS.
    const formatoFecha = (fecha) => {
        if (!fecha) return 'Sin fecha';

        const valor = new Date(fecha);

        if (Number.isNaN(valor.getTime())) return 'Fecha no disponible';

        return valor.toLocaleDateString('es-MX', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    const formatoFechaHora = (fecha) => {
        if (!fecha) return 'Sin fecha';

        const valor = new Date(fecha);

        if (Number.isNaN(valor.getTime())) return 'Fecha no disponible';

        return valor.toLocaleString('es-MX', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const nombreAutor = (resena) =>
        resena?.autor?.nombre ||
        resena?.autor_nombre ||
        resena?.autor?.email ||
        'Usuario no disponible';

    const nombreReportante = (reporte) =>
        reporte?.reportante?.nombre ||
        reporte?.reportante_nombre ||
        reporte?.reportante?.email ||
        'Usuario no disponible';

    const nombreAdministrador = (reporte) =>
        reporte?.administrador?.nombre ||
        reporte?.administrador?.email ||
        'Administrador';

    const nombreNegocio = (resena) =>
        resena?.negocio?.nombre ||
        resena?.negocio_nombre ||
        'Negocio no disponible';

    const estrellas = (cantidad) => {
        const valor = Math.max(0, Math.min(5, Number(cantidad) || 0));

        return (
            <span className="resenas-estrellas" aria-label={`${valor} de 5 estrellas`}>
                {[1, 2, 3, 4, 5].map(numero => (
                    <Star
                        key={numero}
                        size={16}
                        fill={numero <= valor ? 'currentColor' : 'none'}
                    />
                ))}
                <strong>{valor.toFixed(1)}</strong>
            </span>
        );
    };

    // FILTRAR RESEÑAS.
    const resenasFiltradas = useMemo(() => {
        const texto = busqueda.trim().toLowerCase();

        return resenas.filter(resena => {
            const coincideTexto = !texto || [
                nombreAutor(resena),
                nombreNegocio(resena),
                resena.comentario
            ].some(valor => String(valor || '').toLowerCase().includes(texto));

            const coincideEstrellas = !filtroEstrellas ||
                String(resena.estrellas) === filtroEstrellas;

            return coincideTexto && coincideEstrellas;
        });
    }, [resenas, busqueda, filtroEstrellas]);

    // FILTRAR REPORTES.
    const reportesFiltrados = useMemo(() => {
        const texto = busqueda.trim().toLowerCase();

        return reportes.filter(reporte => {
            const resena = reporte.resena || {};

            const coincideTexto = !texto || [
                nombreReportante(reporte),
                nombreAutor(resena),
                nombreNegocio(resena),
                reporte.motivo,
                reporte.descripcion
            ].some(valor => String(valor || '').toLowerCase().includes(texto));

            const coincideEstado = !filtroEstado ||
                reporte.estado === filtroEstado;

            return coincideTexto && coincideEstado;
        });
    }, [reportes, busqueda, filtroEstado]);

    const totalPendientes = reportes.filter(
        reporte => reporte.estado === 'pendiente'
    ).length;

    const totalAceptados = reportes.filter(
        reporte => reporte.estado === 'aceptado'
    ).length;

    const totalRechazados = reportes.filter(
        reporte => reporte.estado === 'rechazado'
    ).length;

    const elementosActuales = seccion === 'resenas'
        ? resenasFiltradas
        : reportesFiltrados;

    const pagina = seccion === 'resenas'
        ? paginaResenas
        : paginaReportes;

    const totalPaginas = Math.max(
        1,
        Math.ceil(elementosActuales.length / LIMITE)
    );

    const elementosPagina = elementosActuales.slice(
        (pagina - 1) * LIMITE,
        pagina * LIMITE
    );

    const cambiarPagina = (nuevaPagina) => {
        if (seccion === 'resenas') {
            setPaginaResenas(nuevaPagina);
        } else {
            setPaginaReportes(nuevaPagina);
        }
    };

    // CAMBIAR DE APARTADO.
    const cambiarSeccion = (nuevaSeccion) => {
        setSeccion(nuevaSeccion);
        setBusqueda('');
        setFiltroEstrellas('');
        setFiltroEstado('');
        setPaginaResenas(1);
        setPaginaReportes(1);
        setMensajeAccion('');
        setError('');
    };

    // ABRIR REPORTE.
    const abrirReporte = (reporte) => {
        setReporteSeleccionado(reporte);
        setEstadoResolucion('');
        setObservaciones('');
        setErrorAccion('');
    };

    // RESOLVER REPORTE.
    const confirmarResolucion = async () => {
        if (!reporteSeleccionado || guardando) return;

        if (!['aceptado', 'rechazado'].includes(estadoResolucion)) {
            setErrorAccion('Selecciona si deseas aceptar o rechazar el reporte.');
            return;
        }

        if (!observaciones.trim()) {
            setErrorAccion('Escribe las observaciones de la resolución.');
            return;
        }

        try {
            setGuardando(true);
            setErrorAccion('');
            setMensajeAccion('');

            const respuesta = await resolverReporteResenaAdmin(
                reporteSeleccionado.id,
                {
                    estado: estadoResolucion,
                    observaciones: observaciones.trim()
                }
            );

            if (!respuesta?.success) {
                throw new Error(
                    respuesta?.mensaje || 'No fue posible resolver el reporte.'
                );
            }

            setReporteSeleccionado(null);
            setEstadoResolucion('');
            setObservaciones('');

            setMensajeAccion(
                estadoResolucion === 'aceptado'
                    ? 'El reporte fue aceptado correctamente.'
                    : 'El reporte fue rechazado correctamente.'
            );

            await cargarReportes();

        } catch (err) {
            setErrorAccion(
                err.message || 'Ocurrió un error al resolver el reporte.'
            );
        } finally {
            setGuardando(false);
        }
    };

    const limpiarFiltros = () => {
        setBusqueda('');
        setFiltroEstrellas('');
        setFiltroEstado('');
        setPaginaResenas(1);
        setPaginaReportes(1);
    };

    return (
        <main className="admin-contenido resenas-admin">

            {/* ENCABEZADO */}
            <header className="admin-header">
                <div>
                    <span className="admin-header-subtitulo">
                        ADMINISTRACIÓN GENERAL
                    </span>

                    <h1>Gestión de reseñas</h1>

                    <p>
                        Supervisa las opiniones de los usuarios y administra
                        los reportes recibidos en ConectaLocal.
                    </p>
                </div>

                <div className="admin-header-acciones">
                    <span className="admin-rol">
                        <ShieldCheck size={15} />
                        Administrador
                    </span>
                </div>
            </header>

            {/* INDICADORES */}
            <section className="resenas-resumen">

                <article className="resenas-resumen-card">
                    <span className="resenas-resumen-icono">
                        <MessageSquare size={20} />
                    </span>
                    <div>
                        <small>Total de reseñas</small>
                        <strong>{resenas.length}</strong>
                    </div>
                </article>

                <article className="resenas-resumen-card pendiente">
                    <span className="resenas-resumen-icono">
                        <Clock3 size={20} />
                    </span>
                    <div>
                        <small>Reportes pendientes</small>
                        <strong>{totalPendientes}</strong>
                    </div>
                </article>

                <article className="resenas-resumen-card aceptado">
                    <span className="resenas-resumen-icono">
                        <CheckCircle2 size={20} />
                    </span>
                    <div>
                        <small>Reportes aceptados</small>
                        <strong>{totalAceptados}</strong>
                    </div>
                </article>

                <article className="resenas-resumen-card rechazado">
                    <span className="resenas-resumen-icono">
                        <XCircle size={20} />
                    </span>
                    <div>
                        <small>Reportes rechazados</small>
                        <strong>{totalRechazados}</strong>
                    </div>
                </article>

            </section>

            {/* PESTAÑAS */}
            <section className="resenas-panel">

                <div className="resenas-pestanas">
                    <button
                        type="button"
                        className={seccion === 'resenas' ? 'activo' : ''}
                        onClick={() => cambiarSeccion('resenas')}
                    >
                        <MessageSquare size={18} />
                        Todas las reseñas
                        <span>{resenas.length}</span>
                    </button>

                    <button
                        type="button"
                        className={seccion === 'reportes' ? 'activo' : ''}
                        onClick={() => cambiarSeccion('reportes')}
                    >
                        <Flag size={18} />
                        Reportes
                        <span>{reportes.length}</span>
                        {totalPendientes > 0 && (
                            <b>{totalPendientes}</b>
                        )}
                    </button>
                </div>

                {/* HERRAMIENTAS */}
                <div className="resenas-herramientas">

                    <div className="resenas-busqueda">
                        <Search size={18} />
                        <input
                            type="search"
                            value={busqueda}
                            onChange={e => {
                                setBusqueda(e.target.value);
                                setPaginaResenas(1);
                                setPaginaReportes(1);
                            }}
                            placeholder={
                                seccion === 'resenas'
                                    ? 'Buscar por usuario, negocio o comentario...'
                                    : 'Buscar por usuario, negocio o motivo...'
                            }
                        />

                        {busqueda && (
                            <button
                                type="button"
                                onClick={() => setBusqueda('')}
                                aria-label="Limpiar búsqueda"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    {seccion === 'resenas' ? (
                        <select
                            value={filtroEstrellas}
                            onChange={e => {
                                setFiltroEstrellas(e.target.value);
                                setPaginaResenas(1);
                            }}
                        >
                            <option value="">Todas las calificaciones</option>
                            {[5, 4, 3, 2, 1].map(numero => (
                                <option key={numero} value={String(numero)}>
                                    {numero} estrellas
                                </option>
                            ))}
                        </select>
                    ) : (
                        <select
                            value={filtroEstado}
                            onChange={e => {
                                setFiltroEstado(e.target.value);
                                setPaginaReportes(1);
                            }}
                        >
                            <option value="">Todos los estados</option>
                            <option value="pendiente">Pendientes</option>
                            <option value="aceptado">Aceptados</option>
                            <option value="rechazado">Rechazados</option>
                        </select>
                    )}

                    <button
                        type="button"
                        className="resenas-actualizar"
                        onClick={cargarInformacion}
                        disabled={cargando || actualizando}
                    >
                        <RefreshCw size={16} />
                        Actualizar
                    </button>

                </div>

                {/* MENSAJES */}
                {mensajeAccion && (
                    <div className="resenas-mensaje-exito">
                        <CheckCircle2 size={18} />
                        {mensajeAccion}
                        <button
                            type="button"
                            onClick={() => setMensajeAccion('')}
                            aria-label="Cerrar mensaje"
                        >
                            <X size={16} />
                        </button>
                    </div>
                )}

                {error && (
                    <div className="admin-error">
                        <strong>No se pudo cargar la información</strong>
                        <p>{error}</p>
                        <button type="button" onClick={cargarInformacion}>
                            Intentar nuevamente
                        </button>
                    </div>
                )}

                {/* CONTENIDO */}
                {cargando ? (
                    <div className="admin-mensaje">
                        <span className="admin-spinner" />
                        <p>Cargando información de reseñas...</p>
                    </div>
                ) : !error && elementosActuales.length === 0 ? (
                    <div className="admin-tabla-vacia">
                        {seccion === 'resenas' ? (
                            <MessageSquare size={36} />
                        ) : (
                            <Flag size={36} />
                        )}

                        <h3>
                            {seccion === 'resenas'
                                ? 'No se encontraron reseñas'
                                : 'No se encontraron reportes'}
                        </h3>

                        <p>
                            No hay registros que coincidan con los filtros actuales.
                        </p>

                        {(busqueda || filtroEstrellas || filtroEstado) && (
                            <button type="button" onClick={limpiarFiltros}>
                                Limpiar filtros
                            </button>
                        )}
                    </div>
                ) : !error && (
                    <>
                        {/* TABLA DE RESEÑAS */}
                        {seccion === 'resenas' ? (
                            <div className="admin-tabla-contenedor">
                                <table className="admin-tabla resenas-tabla">
                                    <thead>
                                        <tr>
                                            <th>USUARIO</th>
                                            <th>NEGOCIO</th>
                                            <th>CALIFICACIÓN</th>
                                            <th>COMENTARIO</th>
                                            <th>FECHA</th>
                                            <th>DETALLE</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {elementosPagina.map(resena => (
                                            <tr key={resena.id}>
                                                <td>
                                                    <div className="resenas-usuario">
                                                        <span className="resenas-avatar">
                                                            <UserRound size={17} />
                                                        </span>
                                                        <strong>{nombreAutor(resena)}</strong>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="resenas-negocio">
                                                        <Store size={16} />
                                                        {nombreNegocio(resena)}
                                                    </div>
                                                </td>

                                                <td>{estrellas(resena.estrellas)}</td>

                                                <td>
                                                    <p className="resenas-comentario-corto">
                                                        {resena.comentario || 'Sin comentario'}
                                                    </p>
                                                </td>

                                                <td>
                                                    <span className="resenas-fecha">
                                                        <CalendarDays size={14} />
                                                        {formatoFecha(resena.creado_en)}
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        className="resenas-ver"
                                                        onClick={() => setResenaSeleccionada(resena)}
                                                        aria-label="Ver detalle de reseña"
                                                    >
                                                        <Eye size={17} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            /* TABLA DE REPORTES */
                            <div className="admin-tabla-contenedor">
                                <table className="admin-tabla resenas-tabla">
                                    <thead>
                                        <tr>
                                            <th>REPORTANTE</th>
                                            <th>NEGOCIO</th>
                                            <th>MOTIVO</th>
                                            <th>FECHA</th>
                                            <th>ESTADO</th>
                                            <th>DETALLE</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {elementosPagina.map(reporte => (
                                            <tr key={reporte.id}>
                                                <td>
                                                    <div className="resenas-usuario">
                                                        <span className="resenas-avatar reportante">
                                                            <Flag size={16} />
                                                        </span>
                                                        <strong>{nombreReportante(reporte)}</strong>
                                                    </div>
                                                </td>

                                                <td>
                                                    {nombreNegocio(reporte.resena || {})}
                                                </td>

                                                <td>
                                                    <span className="resenas-motivo">
                                                        {reporte.motivo || 'Sin motivo'}
                                                    </span>
                                                </td>

                                                <td>
                                                    {formatoFecha(reporte.fecha_reporte)}
                                                </td>

                                                <td>
                                                    <span className={`resenas-estado ${reporte.estado}`}>
                                                        {reporte.estado || 'Sin estado'}
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        className="resenas-ver"
                                                        onClick={() => abrirReporte(reporte)}
                                                        aria-label="Consultar reporte"
                                                    >
                                                        <Eye size={17} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* PAGINACIÓN */}
                        <div className="resenas-paginacion">
                            <span>
                                Mostrando {elementosPagina.length} de{' '}
                                {elementosActuales.length} registros
                            </span>

                            <div>
                                <button
                                    type="button"
                                    disabled={pagina <= 1}
                                    onClick={() => cambiarPagina(pagina - 1)}
                                    aria-label="Página anterior"
                                >
                                    <ChevronLeft size={18} />
                                </button>

                                <strong>
                                    {pagina} / {totalPaginas}
                                </strong>

                                <button
                                    type="button"
                                    disabled={pagina >= totalPaginas}
                                    onClick={() => cambiarPagina(pagina + 1)}
                                    aria-label="Página siguiente"
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </section>

            {/* MODAL: DETALLE DE RESEÑA */}
            {resenaSeleccionada && (
                <div
                    className="resenas-modal-fondo"
                    onMouseDown={e => {
                        if (e.target === e.currentTarget) {
                            setResenaSeleccionada(null);
                        }
                    }}
                >
                    <section
                        className="resenas-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="resena-detalle-titulo"
                    >
                        <header>
                            <div>
                                <span className="admin-eyebrow">
                                    MODERACIÓN DE CONTENIDO
                                </span>
                                <h2 id="resena-detalle-titulo">
                                    Detalle de la reseña
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => setResenaSeleccionada(null)}
                                aria-label="Cerrar"
                            >
                                <X />
                            </button>
                        </header>

                        <div className="resenas-detalle-perfil">
                            <span className="resenas-avatar grande">
                                <UserRound size={25} />
                            </span>
                            <div>
                                <strong>{nombreAutor(resenaSeleccionada)}</strong>
                                <span>Autor de la reseña</span>
                            </div>
                        </div>

                        <div className="resenas-detalle-grid">
                            <div>
                                <span>Negocio</span>
                                <strong>{nombreNegocio(resenaSeleccionada)}</strong>
                            </div>

                            <div>
                                <span>Calificación</span>
                                {estrellas(resenaSeleccionada.estrellas)}
                            </div>

                            <div>
                                <span>Fecha de publicación</span>
                                <strong>{formatoFechaHora(resenaSeleccionada.creado_en)}</strong>
                            </div>

                            <div>
                                <span>Última actualización</span>
                                <strong>{formatoFechaHora(resenaSeleccionada.actualizado_en)}</strong>
                            </div>
                        </div>

                        <div className="resenas-detalle-comentario">
                            <span>Comentario</span>
                            <p>{resenaSeleccionada.comentario || 'Sin comentario'}</p>
                        </div>

                        <button
                            type="button"
                            className="resenas-boton-cerrar"
                            onClick={() => setResenaSeleccionada(null)}
                        >
                            Cerrar
                        </button>
                    </section>
                </div>
            )}

            {/* MODAL: DETALLE Y RESOLUCIÓN DEL REPORTE */}
            {reporteSeleccionado && (
                <div
                    className="resenas-modal-fondo"
                    onMouseDown={e => {
                        if (e.target === e.currentTarget && !guardando) {
                            setReporteSeleccionado(null);
                        }
                    }}
                >
                    <section
                        className="resenas-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="reporte-detalle-titulo"
                    >
                        <header>
                            <div>
                                <span className="admin-eyebrow">
                                    REVISIÓN ADMINISTRATIVA
                                </span>
                                <h2 id="reporte-detalle-titulo">
                                    Detalle del reporte
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    if (!guardando) setReporteSeleccionado(null);
                                }}
                                disabled={guardando}
                                aria-label="Cerrar"
                            >
                                <X />
                            </button>
                        </header>

                        <div className="resenas-reporte-cabecera">
                            <span className="resenas-reporte-icono">
                                <Flag size={21} />
                            </span>
                            <div>
                                <strong>{reporteSeleccionado.motivo || 'Motivo no especificado'}</strong>
                                <span>
                                    Reportado el {formatoFechaHora(reporteSeleccionado.fecha_reporte)}
                                </span>
                            </div>
                            <span className={`resenas-estado ${reporteSeleccionado.estado}`}>
                                {reporteSeleccionado.estado}
                            </span>
                        </div>

                        <div className="resenas-detalle-grid">
                            <div>
                                <span>Usuario reportante</span>
                                <strong>{nombreReportante(reporteSeleccionado)}</strong>
                            </div>

                            <div>
                                <span>Negocio</span>
                                <strong>{nombreNegocio(reporteSeleccionado.resena || {})}</strong>
                            </div>

                            <div>
                                <span>Autor de la reseña</span>
                                <strong>{nombreAutor(reporteSeleccionado.resena || {})}</strong>
                            </div>

                            <div>
                                <span>Estado actual</span>
                                <strong>{reporteSeleccionado.estado}</strong>
                            </div>
                        </div>

                        <div className="resenas-detalle-comentario">
                            <span>Descripción del reporte</span>
                            <p>{reporteSeleccionado.descripcion || 'Sin descripción adicional.'}</p>
                        </div>

                        {reporteSeleccionado.resena && (
                            <div className="resenas-reporte-resena">
                                <span>Reseña reportada</span>
                                {estrellas(reporteSeleccionado.resena.estrellas)}
                                <p>
                                    {reporteSeleccionado.resena.comentario || 'Sin comentario'}
                                </p>
                            </div>
                        )}

                        {reporteSeleccionado.estado !== 'pendiente' ? (
                            <div className="resenas-resolucion-previa">
                                <strong>Resolución registrada</strong>
                                <p>
                                    {reporteSeleccionado.observaciones_admin ||
                                        'Sin observaciones registradas.'}
                                </p>
                                <span>
                                    Resuelto por {nombreAdministrador(reporteSeleccionado)}
                                </span>
                                <span>
                                    {formatoFechaHora(reporteSeleccionado.fecha_resolucion)}
                                </span>
                            </div>
                        ) : (
                            <div className="resenas-resolver">
                                <label htmlFor="estado-resolucion">
                                    Resolución del reporte
                                </label>

                                <select
                                    id="estado-resolucion"
                                    value={estadoResolucion}
                                    onChange={e => setEstadoResolucion(e.target.value)}
                                    disabled={guardando}
                                >
                                    <option value="">Selecciona una acción</option>
                                    <option value="aceptado">Aceptar reporte</option>
                                    <option value="rechazado">Rechazar reporte</option>
                                </select>

                                <label htmlFor="observaciones-admin">
                                    Observaciones administrativas
                                </label>

                                <textarea
                                    id="observaciones-admin"
                                    rows="4"
                                    maxLength={1000}
                                    value={observaciones}
                                    onChange={e => setObservaciones(e.target.value)}
                                    placeholder="Explica la decisión tomada..."
                                    disabled={guardando}
                                />

                                <small>{observaciones.length}/1000 caracteres</small>

                                {errorAccion && (
                                    <div className="admin-error">
                                        <p>{errorAccion}</p>
                                    </div>
                                )}

                                <div className="resenas-modal-acciones">
                                    <button
                                        type="button"
                                        className="resenas-boton-cancelar"
                                        onClick={() => setReporteSeleccionado(null)}
                                        disabled={guardando}
                                    >
                                        Cancelar
                                    </button>

                                    <button
                                        type="button"
                                        className="resenas-boton-resolver"
                                        onClick={confirmarResolucion}
                                        disabled={guardando}
                                    >
                                        {guardando
                                            ? 'Guardando...'
                                            : 'Guardar resolución'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {reporteSeleccionado.estado !== 'pendiente' && (
                            <button
                                type="button"
                                className="resenas-boton-cerrar"
                                onClick={() => setReporteSeleccionado(null)}
                            >
                                Cerrar
                            </button>
                        )}
                    </section>
                </div>
            )}

        </main>
    );
};

export default ResenasAdmin;
