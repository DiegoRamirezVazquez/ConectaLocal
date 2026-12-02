import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Search,
    MessagesSquare,
    Flag,
    RefreshCw,
    Eye,
    X,
    CalendarDays,
    UserRound,
    CheckCircle2,
    XCircle,
    Clock3,
    ChevronLeft,
    ChevronRight,
    ShieldCheck,
    Image as ImageIcon,
    MessageCircle,
    Heart,
    EyeOff,
    FileText
} from 'lucide-react';

import {
    obtenerPublicacionesComunidadAdmin,
    obtenerReportesPublicacionesAdmin,
    resolverReportePublicacionAdmin
} from '../../services/administradorService';

import './ComunidadAdmin.css';

const LIMITE = 10;

const ComunidadAdmin = () => {
    const [seccion, setSeccion] = useState('publicaciones');
    const [publicaciones, setPublicaciones] = useState([]);
    const [reportes, setReportes] = useState([]);

    const [resumenPublicaciones, setResumenPublicaciones] = useState({});
    const [resumenReportes, setResumenReportes] = useState({});

    const [cargando, setCargando] = useState(true);
    const [actualizando, setActualizando] = useState(false);
    const [error, setError] = useState('');
    const [mensajeAccion, setMensajeAccion] = useState('');

    const [busqueda, setBusqueda] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');
    const [filtroVisibilidad, setFiltroVisibilidad] = useState('');

    const [paginaPublicaciones, setPaginaPublicaciones] = useState(1);
    const [paginaReportes, setPaginaReportes] = useState(1);

    const [publicacionSeleccionada, setPublicacionSeleccionada] = useState(null);
    const [reporteSeleccionado, setReporteSeleccionado] = useState(null);

    const [estadoResolucion, setEstadoResolucion] = useState('');
    const [observaciones, setObservaciones] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [errorAccion, setErrorAccion] = useState('');

    const extraerLista = (respuesta, claves) => {
        if (Array.isArray(respuesta)) return respuesta;

        for (const clave of claves) {
            if (Array.isArray(respuesta?.[clave])) {
                return respuesta[clave];
            }
        }

        return [];
    };

    const cargarPublicaciones = useCallback(async () => {
        const respuesta = await obtenerPublicacionesComunidadAdmin();

        if (!respuesta?.success) {
            throw new Error(
                respuesta?.mensaje || 'No fue posible cargar las publicaciones.'
            );
        }

        setPublicaciones(
            extraerLista(respuesta, ['publicaciones', 'resultados', 'data'])
        );

        setResumenPublicaciones(respuesta?.resumen || {});
    }, []);

    const cargarReportes = useCallback(async () => {
        const respuesta = await obtenerReportesPublicacionesAdmin();

        if (!respuesta?.success) {
            throw new Error(
                respuesta?.mensaje || 'No fue posible cargar los reportes.'
            );
        }

        setReportes(
            extraerLista(respuesta, ['reportes', 'resultados', 'data'])
        );

        setResumenReportes(respuesta?.resumen || {});
    }, []);

    const cargarInformacion = useCallback(async () => {
        try {
            setCargando(true);
            setError('');

            await Promise.all([
                cargarPublicaciones(),
                cargarReportes()
            ]);
        } catch (err) {
            setError(
                err.message || 'Ocurrió un error al consultar la comunidad.'
            );
        } finally {
            setCargando(false);
            setActualizando(false);
        }
    }, [cargarPublicaciones, cargarReportes]);

    useEffect(() => {
        cargarInformacion();
    }, [cargarInformacion]);

    const actualizarInformacion = async () => {
        setActualizando(true);
        await cargarInformacion();
    };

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

    const nombreUsuario = (usuario) =>
        usuario?.nombre ||
        usuario?.email ||
        'Usuario no disponible';

    const nombreAutor = (publicacion) =>
        nombreUsuario(publicacion?.autor);

    const nombreReportante = (reporte) =>
        nombreUsuario(reporte?.reportante);

    const nombreAdministrador = (reporte) =>
        nombreUsuario(reporte?.administrador);

    const etiquetaMotivo = (motivo) => {
        const motivos = {
            contenido_inapropiado: 'Contenido inapropiado',
            spam: 'Spam',
            informacion_falsa: 'Información falsa',
            acoso: 'Acoso',
            otro: 'Otro'
        };

        return motivos[motivo] || motivo || 'Sin motivo';
    };

    const etiquetaEstado = (estado) => {
        const estados = {
            pendiente: 'Pendiente',
            revisado: 'Aceptado',
            descartado: 'Descartado'
        };

        return estados[estado] || estado || 'Sin estado';
    };

    const publicacionesFiltradas = useMemo(() => {
        const texto = busqueda.trim().toLowerCase();

        return publicaciones.filter(publicacion => {
            const coincideTexto = !texto || [
                nombreAutor(publicacion),
                publicacion.titulo,
                publicacion.contenido,
                publicacion.tipo,
                publicacion.categoria?.nombre
            ].some(valor =>
                String(valor || '').toLowerCase().includes(texto)
            );

            const coincideVisibilidad =
                !filtroVisibilidad ||
                (filtroVisibilidad === 'visible' && publicacion.visible === true) ||
                (filtroVisibilidad === 'oculta' && publicacion.visible === false);

            return coincideTexto && coincideVisibilidad;
        });
    }, [publicaciones, busqueda, filtroVisibilidad]);

    const reportesFiltrados = useMemo(() => {
        const texto = busqueda.trim().toLowerCase();

        return reportes.filter(reporte => {
            const publicacion = reporte.publicacion || {};

            const coincideTexto = !texto || [
                nombreReportante(reporte),
                nombreAutor(publicacion),
                publicacion.titulo,
                publicacion.contenido,
                reporte.motivo,
                reporte.descripcion
            ].some(valor =>
                String(valor || '').toLowerCase().includes(texto)
            );

            const coincideEstado =
                !filtroEstado || reporte.estado === filtroEstado;

            return coincideTexto && coincideEstado;
        });
    }, [reportes, busqueda, filtroEstado]);

    const totalPendientes = reportes.filter(
        reporte => reporte.estado === 'pendiente'
    ).length;

    const elementosActuales = seccion === 'publicaciones'
        ? publicacionesFiltradas
        : reportesFiltrados;

    const pagina = seccion === 'publicaciones'
        ? paginaPublicaciones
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
        if (seccion === 'publicaciones') {
            setPaginaPublicaciones(nuevaPagina);
        } else {
            setPaginaReportes(nuevaPagina);
        }
    };

    const cambiarSeccion = (nuevaSeccion) => {
        setSeccion(nuevaSeccion);
        setBusqueda('');
        setFiltroEstado('');
        setFiltroVisibilidad('');
        setPaginaPublicaciones(1);
        setPaginaReportes(1);
        setMensajeAccion('');
        setError('');
    };

    const abrirReporte = (reporte) => {
        setReporteSeleccionado(reporte);
        setEstadoResolucion('');
        setObservaciones('');
        setErrorAccion('');
    };

    const confirmarResolucion = async () => {
        if (!reporteSeleccionado || guardando) return;

        if (!['revisado', 'descartado'].includes(estadoResolucion)) {
            setErrorAccion('Selecciona si deseas aceptar o descartar el reporte.');
            return;
        }

        if (!observaciones.trim()) {
            setErrorAccion('Escribe las observaciones de la resolución.');
            return;
        }

        if (observaciones.trim().length > 1000) {
            setErrorAccion('Las observaciones no pueden superar los 1000 caracteres.');
            return;
        }

        try {
            setGuardando(true);
            setErrorAccion('');
            setMensajeAccion('');

            const respuesta = await resolverReportePublicacionAdmin(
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

            const decision = estadoResolucion;

            setReporteSeleccionado(null);
            setEstadoResolucion('');
            setObservaciones('');

            setMensajeAccion(
                decision === 'revisado'
                    ? 'Reporte aceptado. La publicación quedó oculta para la comunidad.'
                    : 'Reporte descartado. La publicación conserva su visibilidad.'
            );

            await Promise.all([
                cargarReportes(),
                cargarPublicaciones()
            ]);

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
        setFiltroEstado('');
        setFiltroVisibilidad('');
        setPaginaPublicaciones(1);
        setPaginaReportes(1);
    };

    return (
        <main className="admin-contenido comunidad-admin">

            <header className="admin-header">
                <div>
                    <span className="admin-header-subtitulo">
                        ADMINISTRACIÓN GENERAL
                    </span>

                    <h1>Gestión de comunidad</h1>

                    <p>
                        Supervisa las publicaciones, interacciones y reportes
                        de los usuarios de ConectaLocal.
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
            <section className="comunidad-resumen">

                <article className="comunidad-resumen-card">
                    <span className="comunidad-resumen-icono">
                        <MessagesSquare size={20} />
                    </span>
                    <div>
                        <small>Total de publicaciones</small>
                        <strong>{resumenPublicaciones.total ?? publicaciones.length}</strong>
                    </div>
                </article>

                <article className="comunidad-resumen-card visible">
                    <span className="comunidad-resumen-icono">
                        <Eye size={20} />
                    </span>
                    <div>
                        <small>Publicaciones visibles</small>
                        <strong>{resumenPublicaciones.visibles ?? publicaciones.filter(p => p.visible).length}</strong>
                    </div>
                </article>

                <article className="comunidad-resumen-card oculta">
                    <span className="comunidad-resumen-icono">
                        <EyeOff size={20} />
                    </span>
                    <div>
                        <small>Publicaciones ocultas</small>
                        <strong>{resumenPublicaciones.ocultas ?? publicaciones.filter(p => !p.visible).length}</strong>
                    </div>
                </article>

                <article className="comunidad-resumen-card pendiente">
                    <span className="comunidad-resumen-icono">
                        <Clock3 size={20} />
                    </span>
                    <div>
                        <small>Reportes pendientes</small>
                        <strong>{resumenReportes.pendientes ?? totalPendientes}</strong>
                    </div>
                </article>

            </section>

            {/* PANEL */}
            <section className="comunidad-panel">

                <div className="comunidad-pestanas">
                    <button
                        type="button"
                        className={seccion === 'publicaciones' ? 'activo' : ''}
                        onClick={() => cambiarSeccion('publicaciones')}
                    >
                        <MessagesSquare size={18} />
                        Publicaciones
                        <span>{publicaciones.length}</span>
                    </button>

                    <button
                        type="button"
                        className={seccion === 'reportes' ? 'activo' : ''}
                        onClick={() => cambiarSeccion('reportes')}
                    >
                        <Flag size={18} />
                        Reportes
                        <span>{reportes.length}</span>
                        {totalPendientes > 0 && <b>{totalPendientes}</b>}
                    </button>
                </div>

                {/* BÚSQUEDA Y FILTROS */}
                <div className="comunidad-herramientas">

                    <div className="comunidad-busqueda">
                        <Search size={18} />
                        <input
                            type="search"
                            value={busqueda}
                            onChange={e => {
                                setBusqueda(e.target.value);
                                setPaginaPublicaciones(1);
                                setPaginaReportes(1);
                            }}
                            placeholder={
                                seccion === 'publicaciones'
                                    ? 'Buscar por autor, contenido o categoría...'
                                    : 'Buscar por reportante, publicación o motivo...'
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

                    {seccion === 'publicaciones' ? (
                        <select
                            value={filtroVisibilidad}
                            onChange={e => {
                                setFiltroVisibilidad(e.target.value);
                                setPaginaPublicaciones(1);
                            }}
                        >
                            <option value="">Todas las publicaciones</option>
                            <option value="visible">Visibles</option>
                            <option value="oculta">Ocultas</option>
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
                            <option value="revisado">Aceptados</option>
                            <option value="descartado">Descartados</option>
                        </select>
                    )}

                    <button
                        type="button"
                        className="comunidad-actualizar"
                        onClick={actualizarInformacion}
                        disabled={cargando || actualizando}
                    >
                        <RefreshCw size={16} />
                        Actualizar
                    </button>

                    <button
                        type="button"
                        className="comunidad-limpiar"
                        onClick={limpiarFiltros}
                    >
                        Limpiar
                    </button>

                </div>

                {mensajeAccion && (
                    <div className="comunidad-mensaje-exito">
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

                {cargando ? (
                    <div className="admin-mensaje">
                        <span className="admin-spinner" />
                        <p>Cargando información de la comunidad...</p>
                    </div>
                ) : elementosActuales.length === 0 ? (
                    <div className="comunidad-vacio">
                        <MessagesSquare size={35} />
                        <strong>No se encontraron registros</strong>
                        <p>
                            No hay elementos que coincidan con la búsqueda o
                            los filtros seleccionados.
                        </p>
                    </div>
                ) : (
                    <>
                        {seccion === 'publicaciones' ? (
                            <div className="admin-tabla-contenedor">
                                <table className="admin-tabla comunidad-tabla">
                                    <thead>
                                        <tr>
                                            <th>AUTOR</th>
                                            <th>PUBLICACIÓN</th>
                                            <th>CATEGORÍA</th>
                                            <th>INTERACCIONES</th>
                                            <th>FECHA</th>
                                            <th>VISIBILIDAD</th>
                                            <th>DETALLE</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {elementosPagina.map(publicacion => (
                                            <tr key={publicacion.id}>
                                                <td>
                                                    <div className="comunidad-usuario">
                                                        <span className="comunidad-avatar">
                                                            <UserRound size={17} />
                                                        </span>
                                                        <strong>{nombreAutor(publicacion)}</strong>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="comunidad-contenido-corto">
                                                        <strong>
                                                            {publicacion.titulo || 'Publicación sin título'}
                                                        </strong>
                                                        <p>
                                                            {publicacion.contenido || 'Sin contenido'}
                                                        </p>
                                                    </div>
                                                </td>

                                                <td>
                                                    <span className="comunidad-categoria">
                                                        {publicacion.categoria?.nombre ||
                                                            publicacion.tipo ||
                                                            'General'}
                                                    </span>
                                                </td>

                                                <td>
                                                    <div className="comunidad-interacciones">
                                                        <span>
                                                            <MessageCircle size={14} />
                                                            {publicacion.total_comentarios ?? publicacion.comentarios?.length ?? 0}
                                                        </span>
                                                        <span>
                                                            <Heart size={14} />
                                                            {publicacion.total_reacciones ?? publicacion.reacciones?.length ?? 0}
                                                        </span>
                                                        <span>
                                                            <ImageIcon size={14} />
                                                            {publicacion.fotos?.length ?? 0}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td>
                                                    <span className="comunidad-fecha">
                                                        <CalendarDays size={14} />
                                                        {formatoFecha(publicacion.creado_en)}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span className={`comunidad-visibilidad ${publicacion.visible ? 'activa' : 'oculta'}`}>
                                                        {publicacion.visible ? (
                                                            <>
                                                                <Eye size={14} />
                                                                Visible
                                                            </>
                                                        ) : (
                                                            <>
                                                                <EyeOff size={14} />
                                                                Oculta
                                                            </>
                                                        )}
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        className="comunidad-ver"
                                                        onClick={() => setPublicacionSeleccionada(publicacion)}
                                                        aria-label="Ver publicación"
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
                            <div className="admin-tabla-contenedor">
                                <table className="admin-tabla comunidad-tabla">
                                    <thead>
                                        <tr>
                                            <th>REPORTANTE</th>
                                            <th>AUTOR</th>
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
                                                    <div className="comunidad-usuario">
                                                        <span className="comunidad-avatar reportante">
                                                            <Flag size={16} />
                                                        </span>
                                                        <strong>{nombreReportante(reporte)}</strong>
                                                    </div>
                                                </td>

                                                <td>
                                                    {nombreAutor(reporte.publicacion)}
                                                </td>

                                                <td>
                                                    <span className="comunidad-motivo">
                                                        {etiquetaMotivo(reporte.motivo)}
                                                    </span>
                                                </td>

                                                <td>
                                                    {formatoFecha(reporte.creado_en)}
                                                </td>

                                                <td>
                                                    <span className={`comunidad-estado ${reporte.estado}`}>
                                                        {etiquetaEstado(reporte.estado)}
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        className="comunidad-ver"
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
                        <div className="comunidad-paginacion">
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

                                <strong>{pagina} / {totalPaginas}</strong>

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

            {/* MODAL: DETALLE DE PUBLICACIÓN */}
            {publicacionSeleccionada && (
                <div
                    className="comunidad-modal-fondo"
                    onMouseDown={e => {
                        if (e.target === e.currentTarget) {
                            setPublicacionSeleccionada(null);
                        }
                    }}
                >
                    <section
                        className="comunidad-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="publicacion-detalle-titulo"
                    >
                        <header>
                            <div>
                                <span className="admin-eyebrow">
                                    MODERACIÓN DE CONTENIDO
                                </span>
                                <h2 id="publicacion-detalle-titulo">
                                    Detalle de publicación
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => setPublicacionSeleccionada(null)}
                                aria-label="Cerrar"
                            >
                                <X />
                            </button>
                        </header>

                        <div className="comunidad-detalle-perfil">
                            <span className="comunidad-avatar grande">
                                <UserRound size={24} />
                            </span>
                            <div>
                                <strong>{nombreAutor(publicacionSeleccionada)}</strong>
                                <span>Autor de la publicación</span>
                            </div>
                        </div>

                        <div className="comunidad-detalle-grid">
                            <div>
                                <span>Categoría</span>
                                <strong>
                                    {publicacionSeleccionada.categoria?.nombre ||
                                        publicacionSeleccionada.tipo ||
                                        'General'}
                                </strong>
                            </div>

                            <div>
                                <span>Fecha de publicación</span>
                                <strong>
                                    {formatoFechaHora(publicacionSeleccionada.creado_en)}
                                </strong>
                            </div>

                            <div>
                                <span>Visibilidad</span>
                                <strong>
                                    {publicacionSeleccionada.visible ? 'Visible' : 'Oculta'}
                                </strong>
                            </div>

                            <div>
                                <span>Última actualización</span>
                                <strong>
                                    {formatoFechaHora(publicacionSeleccionada.actualizado_en)}
                                </strong>
                            </div>
                        </div>

                        <div className="comunidad-detalle-contenido">
                            <span>Título</span>
                            <h3>
                                {publicacionSeleccionada.titulo || 'Publicación sin título'}
                            </h3>

                            <span>Contenido</span>
                            <p>
                                {publicacionSeleccionada.contenido || 'Sin contenido'}
                            </p>
                        </div>

                        {publicacionSeleccionada.fotos?.length > 0 && (
                            <div className="comunidad-detalle-fotos">
                                <span>
                                    <ImageIcon size={16} />
                                    Fotografías ({publicacionSeleccionada.fotos.length})
                                </span>

                                <div>
                                    {publicacionSeleccionada.fotos.map((foto, index) => (
                                        <a
                                            key={foto.id || index}
                                            href={foto.url}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            <img
                                                src={foto.url}
                                                alt={`Fotografía ${index + 1} de la publicación`}
                                            />
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="comunidad-detalle-interacciones">
                            <span>
                                <MessageCircle size={16} />
                                {publicacionSeleccionada.total_comentarios ?? 0} comentarios
                            </span>
                            <span>
                                <Heart size={16} />
                                {publicacionSeleccionada.total_reacciones ?? 0} reacciones
                            </span>
                        </div>

                        <div className="comunidad-comentarios">
                            <strong>Comentarios de la publicación</strong>

                            {publicacionSeleccionada.comentarios?.length ? (
                                publicacionSeleccionada.comentarios.map(comentario => (
                                    <article key={comentario.id}>
                                        <div>
                                            <UserRound size={15} />
                                            <strong>
                                                {nombreUsuario(comentario.autor)}
                                            </strong>
                                            <small>
                                                {formatoFechaHora(comentario.creado_en)}
                                            </small>
                                        </div>
                                        <p>{comentario.contenido}</p>
                                    </article>
                                ))
                            ) : (
                                <p className="comunidad-sin-comentarios">
                                    Esta publicación todavía no tiene comentarios.
                                </p>
                            )}
                        </div>

                        <button
                            type="button"
                            className="comunidad-boton-cerrar"
                            onClick={() => setPublicacionSeleccionada(null)}
                        >
                            Cerrar
                        </button>
                    </section>
                </div>
            )}

            {/* MODAL: DETALLE Y RESOLUCIÓN DEL REPORTE */}
            {reporteSeleccionado && (
                <div
                    className="comunidad-modal-fondo"
                    onMouseDown={e => {
                        if (e.target === e.currentTarget && !guardando) {
                            setReporteSeleccionado(null);
                        }
                    }}
                >
                    <section
                        className="comunidad-modal"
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

                        <div className="comunidad-reporte-cabecera">
                            <span className="comunidad-reporte-icono">
                                <Flag size={21} />
                            </span>

                            <div>
                                <strong>{etiquetaMotivo(reporteSeleccionado.motivo)}</strong>
                                <span>
                                    Reportado el {formatoFechaHora(reporteSeleccionado.creado_en)}
                                </span>
                            </div>

                            <span className={`comunidad-estado ${reporteSeleccionado.estado}`}>
                                {etiquetaEstado(reporteSeleccionado.estado)}
                            </span>
                        </div>

                        <div className="comunidad-detalle-grid">
                            <div>
                                <span>Usuario reportante</span>
                                <strong>{nombreReportante(reporteSeleccionado)}</strong>
                            </div>

                            <div>
                                <span>Autor de la publicación</span>
                                <strong>{nombreAutor(reporteSeleccionado.publicacion)}</strong>
                            </div>

                            <div>
                                <span>Estado actual</span>
                                <strong>{etiquetaEstado(reporteSeleccionado.estado)}</strong>
                            </div>

                            <div>
                                <span>Visibilidad de la publicación</span>
                                <strong>
                                    {reporteSeleccionado.publicacion?.visible
                                        ? 'Visible'
                                        : 'Oculta'}
                                </strong>
                            </div>
                        </div>

                        <div className="comunidad-detalle-contenido">
                            <span>Descripción del reporte</span>
                            <p>
                                {reporteSeleccionado.descripcion ||
                                    'Sin descripción adicional.'}
                            </p>
                        </div>

                        {reporteSeleccionado.publicacion && (
                            <div className="comunidad-publicacion-reportada">
                                <span>
                                    <FileText size={16} />
                                    Publicación reportada
                                </span>

                                <strong>
                                    {reporteSeleccionado.publicacion.titulo ||
                                        'Publicación sin título'}
                                </strong>

                                <p>
                                    {reporteSeleccionado.publicacion.contenido ||
                                        'Sin contenido'}
                                </p>
                            </div>
                        )}

                        {reporteSeleccionado.estado !== 'pendiente' ? (
                            <div className="comunidad-resolucion-previa">
                                <strong>Resolución registrada</strong>

                                <p>
                                    {reporteSeleccionado.observaciones_admin ||
                                        'Sin observaciones registradas.'}
                                </p>

                                <span>
                                    Revisado por {nombreAdministrador(reporteSeleccionado)}
                                </span>

                                <span>
                                    {formatoFechaHora(reporteSeleccionado.revisado_en)}
                                </span>
                            </div>
                        ) : (
                            <div className="comunidad-resolver">
                                <label htmlFor="comunidad-estado-resolucion">
                                    Resolución del reporte
                                </label>

                                <select
                                    id="comunidad-estado-resolucion"
                                    value={estadoResolucion}
                                    onChange={e => setEstadoResolucion(e.target.value)}
                                    disabled={guardando}
                                >
                                    <option value="">Selecciona una acción</option>
                                    <option value="revisado">
                                        Aceptar reporte y ocultar publicación
                                    </option>
                                    <option value="descartado">
                                        Descartar reporte
                                    </option>
                                </select>

                                <label htmlFor="comunidad-observaciones">
                                    Observaciones administrativas
                                </label>

                                <textarea
                                    id="comunidad-observaciones"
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

                                <div className="comunidad-modal-acciones">
                                    <button
                                        type="button"
                                        className="comunidad-boton-cancelar"
                                        onClick={() => setReporteSeleccionado(null)}
                                        disabled={guardando}
                                    >
                                        Cancelar
                                    </button>

                                    <button
                                        type="button"
                                        className="comunidad-boton-resolver"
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
                                className="comunidad-boton-cerrar"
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

export default ComunidadAdmin;
