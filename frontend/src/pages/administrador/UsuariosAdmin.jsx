
import { useCallback, useEffect, useState } from 'react';
import {
    Search,
    Users,
    UserRound,
    BriefcaseBusiness,
    ShieldCheck,
    Eye,
    Trash2,
    RefreshCw,
    X,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';

import {
    obtenerUsuariosAdmin,
    eliminarUsuarioAdmin
} from '../../services/administradorService';

import './UsuariosAdmin.css';

const LIMITE = 10;

const UsuariosAdmin = () => {
    const [usuarios, setUsuarios] = useState([]);

    const [paginacion, setPaginacion] = useState({
        pagina: 1,
        limite: LIMITE,
        total: 0,
        totalPaginas: 0
    });

    const [busqueda, setBusqueda] = useState('');
    const [rol, setRol] = useState('');

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);

    // Estados para eliminar usuarios.
    const [usuarioAEliminar, setUsuarioAEliminar] = useState(null);
    const [eliminando, setEliminando] = useState(false);
    const [errorEliminar, setErrorEliminar] = useState('');
    const [mensajeAccion, setMensajeAccion] = useState('');

    // Consultar usuarios.
    const cargarUsuarios = useCallback(async (pagina = 1) => {
        try {
            setCargando(true);
            setError('');

            const respuesta = await obtenerUsuariosAdmin({
                busqueda,
                rol,
                pagina,
                limite: LIMITE
            });

            if (!respuesta?.success) {
                throw new Error(
                    respuesta?.mensaje ||
                    'No fue posible consultar los usuarios.'
                );
            }

            setUsuarios(respuesta.usuarios || []);

            setPaginacion(respuesta.paginacion || {
                pagina: 1,
                limite: LIMITE,
                total: 0,
                totalPaginas: 0
            });

        } catch (err) {
            setError(
                err.message ||
                'Ocurrió un error al cargar los usuarios.'
            );
        } finally {
            setCargando(false);
        }
    }, [busqueda, rol]);

    // Confirmar eliminación de cuenta.
    const confirmarEliminarUsuario = async () => {
        if (!usuarioAEliminar || eliminando) return;

        try {
            setEliminando(true);
            setErrorEliminar('');
            setMensajeAccion('');

            const respuesta = await eliminarUsuarioAdmin(
                usuarioAEliminar.id
            );

            if (!respuesta?.success) {
                throw new Error(
                    respuesta?.mensaje ||
                    'No fue posible eliminar la cuenta.'
                );
            }

            const nombreEliminado = usuarioAEliminar.nombre;

            // Cerrar ventanas relacionadas con el usuario.
            setUsuarioAEliminar(null);

            if (usuarioSeleccionado?.id === usuarioAEliminar.id) {
                setUsuarioSeleccionado(null);
            }

            // Si se eliminó el único registro de la última página,
            // regresar a la página anterior.
            const paginaDestino =
                usuarios.length === 1 && paginacion.pagina > 1
                    ? paginacion.pagina - 1
                    : paginacion.pagina;

            await cargarUsuarios(paginaDestino);

            setMensajeAccion(
                `La cuenta de ${nombreEliminado} fue eliminada y su perfil anonimizado correctamente.`
            );

        } catch (err) {
            setErrorEliminar(
                err.message ||
                'Ocurrió un error al eliminar la cuenta.'
            );
        } finally {
            setEliminando(false);
        }
    };

    // Carga inicial y actualización al cambiar búsqueda o filtro.
    useEffect(() => {
        const temporizador = setTimeout(() => {
            cargarUsuarios(1);
        }, 350);

        return () => clearTimeout(temporizador);
    }, [cargarUsuarios]);

    // Contar usuarios por rol en la página actual.
    const contarPorRol = (nombreRol) => {
        return paginacion.total && usuarios.length
            ? usuarios.filter(
                usuario => usuario.rol === nombreRol
            ).length
            : 0;
    };

    // Formato de fecha.
    const formatoFecha = (fecha) => {
        if (!fecha) return 'Sin registro';

        return new Date(fecha).toLocaleDateString('es-MX', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    // Nombre visible del rol.
    const nombreRol = (valor) => {
        const nombres = {
            usuario: 'Usuario',
            trabajador: 'Trabajador',
            administrador: 'Administrador'
        };

        return nombres[valor] || valor || 'Sin rol';
    };

    // Iniciales del usuario.
    const iniciales = (nombre = '') => {
        return nombre
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(parte => parte.charAt(0).toUpperCase())
            .join('') || 'U';
    };

    return (
        <main className="admin-contenido usuarios-admin">

            {/* ENCABEZADO */}
            <header className="admin-header">
                <div>
                    <span className="admin-header-subtitulo">
                        ADMINISTRACIÓN GENERAL
                    </span>

                    <h1>Gestión de usuarios</h1>

                    <p>
                        Consulta y administra las cuentas registradas en ConectaLocal.
                    </p>
                </div>

                <div className="admin-header-acciones">
                    <span className="admin-rol">
                        Administrador
                    </span>
                </div>
            </header>

            {/* TARJETAS DE RESUMEN */}
            <section className="usuarios-resumen">

                <article className="usuarios-resumen-card">
                    <div className="usuarios-resumen-icono">
                        <Users />
                    </div>

                    <span>Total de cuentas</span>
                    <strong>{paginacion.total}</strong>
                    <small>Perfiles registrados</small>
                </article>

                <article className="usuarios-resumen-card">
                    <div className="usuarios-resumen-icono">
                        <UserRound />
                    </div>

                    <span>Usuarios</span>
                    <strong>{contarPorRol('usuario')}</strong>
                    <small>En la página actual</small>
                </article>

                <article className="usuarios-resumen-card">
                    <div className="usuarios-resumen-icono">
                        <BriefcaseBusiness />
                    </div>

                    <span>Trabajadores</span>
                    <strong>{contarPorRol('trabajador')}</strong>
                    <small>En la página actual</small>
                </article>

                <article className="usuarios-resumen-card">
                    <div className="usuarios-resumen-icono">
                        <ShieldCheck />
                    </div>

                    <span>Administradores</span>
                    <strong>{contarPorRol('administrador')}</strong>
                    <small>En la página actual</small>
                </article>

            </section>

            {/* DIRECTORIO DE USUARIOS */}
            <section className="admin-seccion-solicitudes usuarios-listado">

                <div className="admin-seccion-encabezado">
                    <div>
                        <h2>Directorio de cuentas</h2>
                        <p>
                            Busca, filtra y consulta los perfiles registrados.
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

                {/* BUSCADOR Y ACTUALIZACIÓN */}
                <div className="usuarios-herramientas">

                    <div className="usuarios-buscador">
                        <Search size={19} />

                        <input
                            type="search"
                            placeholder="Buscar por nombre, correo o teléfono..."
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
                        onClick={() => cargarUsuarios(paginacion.pagina)}
                        disabled={cargando}
                    >
                        <RefreshCw size={16} />
                        Actualizar
                    </button>

                </div>

                {/* FILTROS POR ROL */}
                <div className="usuarios-filtros">
                    {[
                        { valor: '', texto: 'Todos' },
                        { valor: 'usuario', texto: 'Usuarios' },
                        { valor: 'trabajador', texto: 'Trabajadores' },
                        { valor: 'administrador', texto: 'Administradores' }
                    ].map(filtro => (
                        <button
                            key={filtro.valor}
                            type="button"
                            className={`admin-filtro ${rol === filtro.valor ? 'activo' : ''}`}
                            onClick={() => setRol(filtro.valor)}
                        >
                            {filtro.texto}
                        </button>
                    ))}
                </div>

                {/* ERROR DE CONSULTA */}
                {error && (
                    <div className="admin-error">
                        <strong>
                            No se pudieron cargar los usuarios
                        </strong>

                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={() => cargarUsuarios(1)}
                        >
                            Intentar nuevamente
                        </button>
                    </div>
                )}

                {/* CARGANDO */}
                {cargando ? (
                    <div className="admin-mensaje">
                        <span className="admin-spinner" />
                        <p>Cargando usuarios...</p>
                    </div>

                ) : !error && usuarios.length === 0 ? (

                    /* SIN RESULTADOS */
                    <div className="admin-tabla-vacia">
                        <span>👥</span>
                        <h3>No se encontraron usuarios</h3>
                        <p>
                            Prueba con otra búsqueda o cambia los filtros.
                        </p>
                    </div>

                ) : !error && (

                    <>
                        {/* TABLA */}
                        <div className="admin-tabla-contenedor">
                            <table className="admin-tabla usuarios-tabla">

                                <thead>
                                    <tr>
                                        <th>USUARIO</th>
                                        <th>TELÉFONO</th>
                                        <th>ROL</th>
                                        <th>FECHA DE REGISTRO</th>
                                        <th>ACCIONES</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {usuarios.map(usuario => (
                                        <tr key={usuario.id}>

                                            <td>
                                                <div className="usuarios-identidad">

                                                    {usuario.avatar_url ? (
                                                        <img
                                                            src={usuario.avatar_url}
                                                            alt=""
                                                            className="usuarios-avatar"
                                                        />
                                                    ) : (
                                                        <div className="usuarios-avatar usuarios-avatar-iniciales">
                                                            {iniciales(usuario.nombre)}
                                                        </div>
                                                    )}

                                                    <div>
                                                        <strong>
                                                            {usuario.nombre || 'Sin nombre'}
                                                        </strong>

                                                        <span>
                                                            {usuario.email}
                                                        </span>
                                                    </div>

                                                </div>
                                            </td>

                                            <td>
                                                {usuario.telefono || 'No registrado'}
                                            </td>

                                            <td>
                                                <span className={`usuarios-rol ${usuario.rol}`}>
                                                    {nombreRol(usuario.rol)}
                                                </span>
                                            </td>

                                            <td>
                                                {formatoFecha(usuario.creado_en)}
                                            </td>

                                            <td>
                                                <div className="usuarios-acciones">

                                                    {/* VER PERFIL */}
                                                    <button
                                                        type="button"
                                                        title="Ver perfil"
                                                        aria-label={`Ver perfil de ${usuario.nombre}`}
                                                        onClick={() => setUsuarioSeleccionado(usuario)}
                                                    >
                                                        <Eye size={18} />
                                                    </button>

                                                    {/* ELIMINAR USUARIO */}
                                                    <button
                                                        type="button"
                                                        title="Eliminar usuario"
                                                        aria-label={`Eliminar usuario ${usuario.nombre}`}
                                                        onClick={() => {
                                                            setErrorEliminar('');
                                                            setUsuarioAEliminar(usuario);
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
                        <div className="usuarios-paginacion">

                            <span>
                                Página {paginacion.pagina} de{' '}
                                {Math.max(1, paginacion.totalPaginas)}
                            </span>

                            <div>
                                <button
                                    type="button"
                                    disabled={paginacion.pagina <= 1}
                                    onClick={() => cargarUsuarios(paginacion.pagina - 1)}
                                    aria-label="Página anterior"
                                >
                                    <ChevronLeft size={18} />
                                </button>

                                <button
                                    type="button"
                                    disabled={
                                        paginacion.pagina >= paginacion.totalPaginas
                                    }
                                    onClick={() => cargarUsuarios(paginacion.pagina + 1)}
                                    aria-label="Página siguiente"
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>

                        </div>
                    </>
                )}

            </section>

            {/* MODAL PARA VER PERFIL */}
            {usuarioSeleccionado && (
                <div
                    className="usuarios-modal-fondo"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            setUsuarioSeleccionado(null);
                        }
                    }}
                >
                    <section
                        className="usuarios-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="usuarios-modal-titulo"
                    >

                        <header>
                            <div>
                                <span className="admin-eyebrow">
                                    INFORMACIÓN DE CUENTA
                                </span>

                                <h2 id="usuarios-modal-titulo">
                                    Perfil del usuario
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => setUsuarioSeleccionado(null)}
                                aria-label="Cerrar"
                            >
                                <X />
                            </button>
                        </header>

                        <div className="usuarios-modal-perfil">

                            {usuarioSeleccionado.avatar_url ? (
                                <img
                                    src={usuarioSeleccionado.avatar_url}
                                    alt=""
                                    className="usuarios-modal-avatar"
                                />
                            ) : (
                                <div className="usuarios-modal-avatar usuarios-avatar-iniciales">
                                    {iniciales(usuarioSeleccionado.nombre)}
                                </div>
                            )}

                            <h3>
                                {usuarioSeleccionado.nombre || 'Sin nombre'}
                            </h3>

                            <span className={`usuarios-rol ${usuarioSeleccionado.rol}`}>
                                {nombreRol(usuarioSeleccionado.rol)}
                            </span>

                        </div>

                        <div className="usuarios-detalles">

                            <div>
                                <span>Correo electrónico</span>
                                <strong>
                                    {usuarioSeleccionado.email || 'No registrado'}
                                </strong>
                            </div>

                            <div>
                                <span>Teléfono</span>
                                <strong>
                                    {usuarioSeleccionado.telefono || 'No registrado'}
                                </strong>
                            </div>

                            <div>
                                <span>Biografía</span>
                                <strong>
                                    {usuarioSeleccionado.biografia || 'Sin biografía'}
                                </strong>
                            </div>

                            <div>
                                <span>Fecha de registro</span>
                                <strong>
                                    {formatoFecha(usuarioSeleccionado.creado_en)}
                                </strong>
                            </div>

                            <div>
                                <span>ID de cuenta</span>
                                <strong className="usuarios-id">
                                    {usuarioSeleccionado.id}
                                </strong>
                            </div>

                        </div>

                        <button
                            type="button"
                            className="usuarios-modal-cerrar"
                            onClick={() => setUsuarioSeleccionado(null)}
                        >
                            Cerrar
                        </button>

                    </section>
                </div>
            )}

            {/* MODAL PARA CONFIRMAR ELIMINACIÓN */}
            {usuarioAEliminar && (
                <div
                    className="usuarios-modal-fondo"
                    onMouseDown={(e) => {
                        if (
                            e.target === e.currentTarget &&
                            !eliminando
                        ) {
                            setUsuarioAEliminar(null);
                            setErrorEliminar('');
                        }
                    }}
                >
                    <section
                        className="usuarios-modal"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="eliminar-usuario-titulo"
                    >

                        <header>
                            <div>
                                <span className="admin-eyebrow">
                                    CONFIRMACIÓN DE ELIMINACIÓN
                                </span>

                                <h2 id="eliminar-usuario-titulo">
                                    ¿Eliminar esta cuenta?
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    if (!eliminando) {
                                        setUsuarioAEliminar(null);
                                        setErrorEliminar('');
                                    }
                                }}
                                disabled={eliminando}
                                aria-label="Cerrar"
                            >
                                <X />
                            </button>
                        </header>

                        {/* DATOS DEL USUARIO */}
                        <div className="usuarios-detalles">

                            <div>
                                <span>Usuario seleccionado</span>
                                <strong>
                                    {usuarioAEliminar.nombre}
                                </strong>
                            </div>

                            <div>
                                <span>Correo electrónico</span>
                                <strong>
                                    {usuarioAEliminar.email}
                                </strong>
                            </div>

                        </div>

                        <p>
                            Se eliminará su cuenta de acceso y se anonimizarán
                            sus datos personales. Sus publicaciones, comentarios,
                            reseñas, mensajes e historial se conservarán.
                        </p>

                        <p>
                            Esta acción no se puede deshacer. Si tiene negocios
                            registrados, el sistema bloqueará la operación.
                        </p>

                        {/* ERROR DE ELIMINACIÓN */}
                        {errorEliminar && (
                            <div className="admin-error">
                                <strong>
                                    No se pudo eliminar la cuenta
                                </strong>

                                <p>{errorEliminar}</p>
                            </div>
                        )}

                        {/* BOTONES */}
                        <div
                            style={{
                                display: 'flex',
                                gap: '12px',
                                marginTop: '20px',
                                justifyContent: 'flex-end',
                                flexWrap: 'wrap'
                            }}
                        >

                            <button
                                type="button"
                                className="usuarios-modal-cerrar"
                                onClick={() => {
                                    setUsuarioAEliminar(null);
                                    setErrorEliminar('');
                                }}
                                disabled={eliminando}
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                onClick={confirmarEliminarUsuario}
                                disabled={eliminando}
                                style={{
                                    background: '#b42318',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '10px',
                                    padding: '12px 18px',
                                    cursor: eliminando
                                        ? 'not-allowed'
                                        : 'pointer',
                                    opacity: eliminando ? 0.7 : 1
                                }}
                            >
                                {eliminando
                                    ? 'Eliminando...'
                                    : 'Sí, eliminar cuenta'}
                            </button>

                        </div>

                    </section>
                </div>
            )}

        </main>
    );
};

export default UsuariosAdmin;
