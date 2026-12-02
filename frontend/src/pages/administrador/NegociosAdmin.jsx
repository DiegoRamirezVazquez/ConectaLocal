
import { useCallback, useEffect, useState } from 'react';
import {
    Search,
    Store,
    Eye,
    Users,
    MapPin,
    RefreshCw,
    X,
    ChevronLeft,
    ChevronRight,
    Phone,
    Mail,
    Globe,
    ExternalLink,
    Trash2
} from 'lucide-react';

import {
    obtenerNegociosAdmin,
    eliminarNegocioAdmin
} from '../../services/administradorService';

import './NegociosAdmin.css';

const LIMITE = 10;

const NegociosAdmin = () => {
    const [negocios, setNegocios] = useState([]);

    const [paginacion, setPaginacion] = useState({
        pagina: 1,
        limite: LIMITE,
        total: 0,
        totalPaginas: 0
    });

    const [resumen, setResumen] = useState({
        total: 0,
        propietarios: 0
    });

    const [busqueda, setBusqueda] = useState('');

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    const [negocioSeleccionado, setNegocioSeleccionado] = useState(null);
    const [negocioAEliminar, setNegocioAEliminar] = useState(null);

    const [eliminando, setEliminando] = useState(false);
    const [errorAccion, setErrorAccion] = useState('');
    const [mensajeAccion, setMensajeAccion] = useState('');

    // CONSULTAR NEGOCIOS.
    const cargarNegocios = useCallback(async (pagina = 1) => {
        try {
            setCargando(true);
            setError('');

            const respuesta = await obtenerNegociosAdmin({
                busqueda,
                pagina,
                limite: LIMITE
            });

            if (!respuesta?.success) {
                throw new Error(
                    respuesta?.mensaje ||
                    'No fue posible consultar los negocios.'
                );
            }

            setNegocios(respuesta.negocios || []);

            setPaginacion(respuesta.paginacion || {
                pagina: 1,
                limite: LIMITE,
                total: 0,
                totalPaginas: 0
            });

            setResumen(respuesta.resumen || {
                total: 0,
                propietarios: 0
            });

        } catch (err) {
            setError(
                err.message ||
                'Ocurrió un error al cargar los negocios.'
            );
        } finally {
            setCargando(false);
        }
    }, [busqueda]);

    // ELIMINAR PERMANENTEMENTE UN NEGOCIO.
    const confirmarEliminacion = async () => {
        if (!negocioAEliminar || eliminando) return;

        try {
            setEliminando(true);
            setErrorAccion('');
            setMensajeAccion('');

            const respuesta = await eliminarNegocioAdmin(
                negocioAEliminar.id
            );

            if (!respuesta?.success) {
                throw new Error(
                    respuesta?.mensaje ||
                    'No fue posible eliminar el negocio.'
                );
            }

            const nombre = negocioAEliminar.nombre || 'El negocio';
            const idEliminado = negocioAEliminar.id;

            // Cerrar los modales relacionados con el negocio.
            setNegocioAEliminar(null);

            if (negocioSeleccionado?.id === idEliminado) {
                setNegocioSeleccionado(null);
            }

            // Si se elimina el último registro de una página,
            // regresar a la página anterior.
            const paginaActual =
                negocios.length === 1 && paginacion.pagina > 1
                    ? paginacion.pagina - 1
                    : paginacion.pagina;

            await cargarNegocios(paginaActual);

            setMensajeAccion(
                `"${nombre}" fue eliminado permanentemente.`
            );

        } catch (err) {
            setErrorAccion(
                err.message ||
                'Ocurrió un error al eliminar el negocio.'
            );
        } finally {
            setEliminando(false);
        }
    };

    // CARGA INICIAL Y BÚSQUEDA CON RETRASO.
    useEffect(() => {
        const temporizador = setTimeout(() => {
            cargarNegocios(1);
        }, 350);

        return () => clearTimeout(temporizador);
    }, [cargarNegocios]);

    // FORMATEAR FECHAS.
    const formatoFecha = (fecha) => {
        if (!fecha) return 'Sin registro';

        return new Date(fecha).toLocaleDateString('es-MX', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    // OBTENER NOMBRE DEL PROPIETARIO.
    const nombrePropietario = (negocio) => {
        return negocio.propietario?.nombre ||
            negocio.propietario_nombre ||
            'Propietario no disponible';
    };

    // GENERAR INICIALES.
    const iniciales = (nombre = '') => {
        return nombre
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(parte => parte.charAt(0).toUpperCase())
            .join('') || 'N';
    };

    return (
        <main className="admin-contenido negocios-admin">

            {/* ENCABEZADO */}
            <header className="admin-header">
                <div>
                    <span className="admin-header-subtitulo">
                        ADMINISTRACIÓN GENERAL
                    </span>

                    <h1>Gestión de negocios</h1>

                    <p>
                        Consulta la información y administra los negocios
                        registrados en ConectaLocal.
                    </p>
                </div>

                <div className="admin-header-acciones">
                    <span className="admin-rol">
                        Administrador
                    </span>
                </div>
            </header>

            {/* RESUMEN */}
            <section className="negocios-resumen">

                <article className="negocios-resumen-card">
                    <div className="negocios-resumen-icono">
                        <Store />
                    </div>

                    <span>Total de negocios</span>

                    <strong>{resumen.total}</strong>

                    <small>Negocios registrados</small>
                </article>

                <article className="negocios-resumen-card">
                    <div className="negocios-resumen-icono">
                        <Users />
                    </div>

                    <span>Propietarios</span>

                    <strong>{resumen.propietarios}</strong>

                    <small>Con negocios registrados</small>
                </article>

            </section>

            {/* DIRECTORIO */}
            <section className="admin-seccion-solicitudes negocios-listado">

                <div className="admin-seccion-encabezado">
                    <div>
                        <h2>Directorio de negocios</h2>

                        <p>
                            Busca, consulta y administra los establecimientos
                            registrados en la plataforma.
                        </p>
                    </div>

                    <span className="admin-total-listado">
                        {paginacion.total} registros
                    </span>
                </div>

                {/* MENSAJE DE ÉXITO */}
                {mensajeAccion && (
                    <div className="admin-mensaje">
                        <p>{mensajeAccion}</p>

                        <button
                            type="button"
                            onClick={() => setMensajeAccion('')}
                        >
                            Cerrar
                        </button>
                    </div>
                )}

                {/* BUSCADOR Y ACTUALIZAR */}
                <div className="negocios-herramientas">

                    <div className="negocios-buscador">
                        <Search size={19} />

                        <input
                            type="search"
                            placeholder="Buscar por nombre o propietario..."
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                        />

                        {busqueda && (
                            <button
                                type="button"
                                onClick={() => setBusqueda('')}
                                aria-label="Limpiar búsqueda"
                            >
                                <X size={17} />
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        className="admin-boton-actualizar"
                        onClick={() => cargarNegocios(paginacion.pagina)}
                        disabled={cargando}
                    >
                        <RefreshCw size={16} />
                        Actualizar
                    </button>

                </div>

                {/* ERROR DE CONSULTA */}
                {error && (
                    <div className="admin-error">
                        <strong>
                            No se pudieron cargar los negocios
                        </strong>

                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={() => cargarNegocios(1)}
                        >
                            Intentar nuevamente
                        </button>
                    </div>
                )}

                {/* CARGA Y RESULTADOS */}
                {cargando ? (
                    <div className="admin-mensaje">
                        <span className="admin-spinner" />
                        <p>Cargando negocios...</p>
                    </div>

                ) : !error && negocios.length === 0 ? (

                    <div className="admin-tabla-vacia">
                        <span>🏪</span>

                        <h3>No se encontraron negocios</h3>

                        <p>
                            Prueba con otro nombre o propietario.
                        </p>
                    </div>

                ) : !error && (

                    <>
                        <div className="admin-tabla-contenedor">
                            <table className="admin-tabla negocios-tabla">

                                <thead>
                                    <tr>
                                        <th>NEGOCIO</th>
                                        <th>PROPIETARIO</th>
                                        <th>CATEGORÍA</th>
                                        <th>REGISTRO</th>
                                        <th>ACCIONES</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {negocios.map(negocio => (
                                        <tr key={negocio.id}>

                                            {/* NEGOCIO */}
                                            <td>
                                                <div className="negocios-identidad">

                                                    {negocio.foto_principal_url ? (
                                                        <img
                                                            src={negocio.foto_principal_url}
                                                            alt=""
                                                            className="negocios-avatar"
                                                        />
                                                    ) : (
                                                        <div className="negocios-avatar negocios-avatar-iniciales">
                                                            {iniciales(negocio.nombre)}
                                                        </div>
                                                    )}

                                                    <div>
                                                        <strong>
                                                            {negocio.nombre || 'Sin nombre'}
                                                        </strong>

                                                        <span>
                                                            {negocio.direccion || 'Sin dirección'}
                                                        </span>
                                                    </div>

                                                </div>
                                            </td>

                                            {/* PROPIETARIO */}
                                            <td>
                                                {nombrePropietario(negocio)}
                                            </td>

                                            {/* CATEGORÍA */}
                                            <td>
                                                {negocio.categoria?.nombre ||
                                                    negocio.categoria_nombre ||
                                                    'Sin categoría'}
                                            </td>

                                            {/* FECHA DE REGISTRO */}
                                            <td>
                                                {formatoFecha(negocio.creado_en)}
                                            </td>

                                            {/* ACCIONES */}
                                            <td>
                                                <div className="negocios-acciones">

                                                    <button
                                                        type="button"
                                                        title="Consultar negocio"
                                                        aria-label={`Consultar ${negocio.nombre}`}
                                                        onClick={() => setNegocioSeleccionado(negocio)}
                                                    >
                                                        <Eye size={18} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="negocios-boton-eliminar"
                                                        title="Eliminar negocio permanentemente"
                                                        aria-label={`Eliminar ${negocio.nombre}`}
                                                        onClick={() => {
                                                            setErrorAccion('');
                                                            setNegocioAEliminar(negocio);
                                                        }}
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>

                                                </div>
                                            </td>

                                        </tr>
                                    ))}
                                </tbody>

                            </table>
                        </div>

                        {/* PAGINACIÓN */}
                        <div className="negocios-paginacion">

                            <span>
                                Página {paginacion.pagina} de{' '}
                                {Math.max(1, paginacion.totalPaginas)}
                            </span>

                            <div>
                                <button
                                    type="button"
                                    disabled={paginacion.pagina <= 1 || cargando}
                                    onClick={() => cargarNegocios(paginacion.pagina - 1)}
                                    aria-label="Página anterior"
                                >
                                    <ChevronLeft size={18} />
                                </button>

                                <button
                                    type="button"
                                    disabled={
                                        paginacion.pagina >= paginacion.totalPaginas ||
                                        cargando
                                    }
                                    onClick={() => cargarNegocios(paginacion.pagina + 1)}
                                    aria-label="Página siguiente"
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>

                        </div>
                    </>
                )}

            </section>

            {/* MODAL DE DETALLE */}
            {negocioSeleccionado && (
                <div
                    className="negocios-modal-fondo"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            setNegocioSeleccionado(null);
                        }
                    }}
                >
                    <section
                        className="negocios-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="negocios-modal-titulo"
                    >

                        <header>
                            <div>
                                <span className="admin-eyebrow">
                                    INFORMACIÓN DEL ESTABLECIMIENTO
                                </span>

                                <h2 id="negocios-modal-titulo">
                                    Detalle del negocio
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => setNegocioSeleccionado(null)}
                                aria-label="Cerrar"
                            >
                                <X />
                            </button>
                        </header>

                        <div className="negocios-modal-perfil">

                            {negocioSeleccionado.foto_principal_url ? (
                                <img
                                    src={negocioSeleccionado.foto_principal_url}
                                    alt=""
                                    className="negocios-modal-imagen"
                                />
                            ) : (
                                <div className="negocios-modal-imagen negocios-avatar-iniciales">
                                    <Store size={35} />
                                </div>
                            )}

                            <h3>{negocioSeleccionado.nombre}</h3>

                        </div>

                        <div className="negocios-detalles">

                            <div>
                                <span>Propietario</span>
                                <strong>
                                    {nombrePropietario(negocioSeleccionado)}
                                </strong>
                            </div>

                            <div>
                                <span>Categoría</span>
                                <strong>
                                    {negocioSeleccionado.categoria?.nombre ||
                                        negocioSeleccionado.categoria_nombre ||
                                        'No registrada'}
                                </strong>
                            </div>

                            <div>
                                <span>Descripción</span>
                                <strong>
                                    {negocioSeleccionado.descripcion || 'Sin descripción'}
                                </strong>
                            </div>

                            <div>
                                <span>Dirección</span>
                                <strong>
                                    <MapPin size={15} />
                                    {negocioSeleccionado.direccion || 'No registrada'}
                                </strong>
                            </div>

                            <div>
                                <span>Teléfono</span>
                                <strong>
                                    <Phone size={15} />
                                    {negocioSeleccionado.telefono || 'No registrado'}
                                </strong>
                            </div>

                            <div>
                                <span>WhatsApp</span>
                                <strong>
                                    {negocioSeleccionado.whatsapp || 'No registrado'}
                                </strong>
                            </div>

                            <div>
                                <span>Correo electrónico</span>
                                <strong>
                                    <Mail size={15} />
                                    {negocioSeleccionado.email || 'No registrado'}
                                </strong>
                            </div>

                            <div>
                                <span>Sitio web</span>
                                <strong>
                                    {negocioSeleccionado.sitio_web ? (
                                        <a
                                            href={negocioSeleccionado.sitio_web}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            <Globe size={15} />
                                            Visitar sitio
                                            <ExternalLink size={13} />
                                        </a>
                                    ) : 'No registrado'}
                                </strong>
                            </div>

                            <div>
                                <span>Horario</span>
                                <strong>
                                    {negocioSeleccionado.horario || 'No registrado'}
                                </strong>
                            </div>

                            <div>
                                <span>Fecha de registro</span>
                                <strong>
                                    {formatoFecha(negocioSeleccionado.creado_en)}
                                </strong>
                            </div>

                            <div>
                                <span>Coordenadas</span>
                                <strong>
                                    {negocioSeleccionado.lat ?? '—'},
                                    {' '}
                                    {negocioSeleccionado.lng ?? '—'}
                                </strong>
                            </div>

                            <div>
                                <span>ID del negocio</span>
                                <strong className="negocios-id">
                                    {negocioSeleccionado.id}
                                </strong>
                            </div>

                        </div>

                        <button
                            type="button"
                            className="negocios-modal-cerrar"
                            onClick={() => setNegocioSeleccionado(null)}
                        >
                            Cerrar
                        </button>

                    </section>
                </div>
            )}

            {/* MODAL DE ELIMINACIÓN PERMANENTE */}
            {negocioAEliminar && (
                <div
                    className="negocios-modal-fondo"
                    onMouseDown={(e) => {
                        if (
                            e.target === e.currentTarget &&
                            !eliminando
                        ) {
                            setNegocioAEliminar(null);
                            setErrorAccion('');
                        }
                    }}
                >
                    <section
                        className="negocios-modal negocios-modal-eliminar"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="negocios-eliminar-titulo"
                    >

                        <header>
                            <div>
                                <span className="admin-eyebrow">
                                    ACCIÓN PERMANENTE
                                </span>

                                <h2 id="negocios-eliminar-titulo">
                                    ¿Eliminar este negocio?
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    if (!eliminando) {
                                        setNegocioAEliminar(null);
                                        setErrorAccion('');
                                    }
                                }}
                                disabled={eliminando}
                                aria-label="Cerrar"
                            >
                                <X />
                            </button>
                        </header>

                        {/* IDENTIDAD DEL NEGOCIO */}
                        <div className="negocios-eliminar-identidad">

                            {negocioAEliminar.foto_principal_url ? (
                                <img
                                    src={negocioAEliminar.foto_principal_url}
                                    alt=""
                                />
                            ) : (
                                <div>
                                    <Store size={28} />
                                </div>
                            )}

                            <strong>
                                {negocioAEliminar.nombre || 'Negocio sin nombre'}
                            </strong>

                        </div>

                        {/* ADVERTENCIA */}
                        <div className="negocios-aviso-eliminar">
                            <strong>
                                ¡Atención! Esta acción no se puede deshacer.
                            </strong>

                            <p>
                                Se eliminarán permanentemente los datos del
                                negocio, sus fotografías, servicios, reseñas
                                y conversaciones. Las publicaciones relacionadas
                                se conservarán sin asociación al negocio.
                            </p>
                        </div>

                        {/* ERROR DE ELIMINACIÓN */}
                        {errorAccion && (
                            <div className="admin-error">
                                <p>{errorAccion}</p>
                            </div>
                        )}

                        {/* BOTONES */}
                        <div className="negocios-modal-acciones">

                            <button
                                type="button"
                                className="negocios-modal-cancelar"
                                onClick={() => {
                                    setNegocioAEliminar(null);
                                    setErrorAccion('');
                                }}
                                disabled={eliminando}
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                className="negocios-modal-confirmar negocios-confirmar-eliminar"
                                onClick={confirmarEliminacion}
                                disabled={eliminando}
                            >
                                {eliminando
                                    ? 'Eliminando...'
                                    : 'Sí, eliminar permanentemente'}
                            </button>

                        </div>

                    </section>
                </div>
            )}

        </main>
    );
};

export default NegociosAdmin;
