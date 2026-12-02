
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Tags,
    Plus,
    Search,
    Pencil,
    Trash2,
    Store,
    ClipboardList,
    X,
    LoaderCircle,
    AlertCircle,
    CheckCircle2,
    FolderOpen,
    RefreshCw
} from 'lucide-react';

import {
    obtenerCategoriasAdmin,
    crearCategoriaAdmin,
    actualizarCategoriaAdmin,
    eliminarCategoriaAdmin
} from '../../services/administradorService';

import './CategoriasAdmin.css';

const ICONOS = [
    '🏪', '🍔', '☕', '🍕', '🛒',
    '💇', '🔧', '🏥', '🎓', '🚗',
    '🐾', '🏠', '💻', '👕', '⚽',
    '🎨', '📚', '🌮', '🥐', '🧹'
];

// Admite respuestas habituales de la API sin depender
// de que el servidor envuelva los datos en una propiedad concreta.
const extraerCategorias = (respuesta) => {
    if (Array.isArray(respuesta)) return respuesta;
    if (Array.isArray(respuesta?.categorias)) return respuesta.categorias;
    if (Array.isArray(respuesta?.data)) return respuesta.data;
    if (Array.isArray(respuesta?.data?.categorias)) {
        return respuesta.data.categorias;
    }

    return [];
};

const obtenerMensajeError = (error) =>
    error?.message || 'Ocurrió un error. Intenta nuevamente.';

const CategoriasAdmin = () => {
    const [categorias, setCategorias] = useState([]);
    const [busqueda, setBusqueda] = useState('');
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');
    const [notificacion, setNotificacion] = useState('');

    const [modalAbierto, setModalAbierto] = useState(false);
    const [categoriaEditar, setCategoriaEditar] = useState(null);
    const [categoriaEliminar, setCategoriaEliminar] = useState(null);

    const [nombre, setNombre] = useState('');
    const [icono, setIcono] = useState('🏪');
    const [errorFormulario, setErrorFormulario] = useState('');

    const cargarCategorias = useCallback(async () => {
        try {
            setCargando(true);
            setError('');

            const respuesta = await obtenerCategoriasAdmin();
            setCategorias(extraerCategorias(respuesta));
        } catch (err) {
            setError(obtenerMensajeError(err));
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        cargarCategorias();
    }, [cargarCategorias]);

    const categoriasFiltradas = useMemo(() => {
        const termino = busqueda.trim().toLowerCase();

        if (!termino) return categorias;

        return categorias.filter(categoria =>
            String(categoria.nombre || '')
                .toLowerCase()
                .includes(termino)
        );
    }, [categorias, busqueda]);

    const totalNegocios = categorias.reduce(
        (total, categoria) =>
            total + Number(
                categoria.total_negocios ??
                categoria.negocios_count ??
                categoria.negocios ??
                0
            ),
        0
    );

    const totalSolicitudes = categorias.reduce(
        (total, categoria) =>
            total + Number(
                categoria.total_solicitudes ??
                categoria.solicitudes_count ??
                categoria.solicitudes ??
                0
            ),
        0
    );

    const abrirCrear = () => {
        setCategoriaEditar(null);
        setNombre('');
        setIcono('🏪');
        setErrorFormulario('');
        setModalAbierto(true);
    };

    const abrirEditar = (categoria) => {
        setCategoriaEditar(categoria);
        setNombre(categoria.nombre || '');
        setIcono(categoria.icono || '🏪');
        setErrorFormulario('');
        setModalAbierto(true);
    };

    const cerrarModal = () => {
        if (guardando) return;

        setModalAbierto(false);
        setCategoriaEditar(null);
        setErrorFormulario('');
    };

    const guardarCategoria = async (e) => {
        e.preventDefault();

        const nombreLimpio = nombre.trim();

        if (!nombreLimpio) {
            setErrorFormulario('Escribe el nombre de la categoría.');
            return;
        }

        if (nombreLimpio.length < 3) {
            setErrorFormulario(
                'El nombre debe contener al menos 3 caracteres.'
            );
            return;
        }

        if (nombreLimpio.length > 60) {
            setErrorFormulario(
                'El nombre no puede superar los 60 caracteres.'
            );
            return;
        }

        const duplicada = categorias.some(categoria =>
            categoria.nombre?.trim().toLowerCase() ===
                nombreLimpio.toLowerCase() &&
            categoria.id !== categoriaEditar?.id
        );

        if (duplicada) {
            setErrorFormulario(
                'Ya existe una categoría con ese nombre.'
            );
            return;
        }

        try {
            setGuardando(true);
            setErrorFormulario('');

            const datos = {
                nombre: nombreLimpio,
                icono
            };

            if (categoriaEditar) {
                await actualizarCategoriaAdmin(
                    categoriaEditar.id,
                    datos
                );
                setNotificacion('Categoría actualizada correctamente.');
            } else {
                await crearCategoriaAdmin(datos);
                setNotificacion('Categoría creada correctamente.');
            }

            cerrarModal();
            await cargarCategorias();
        } catch (err) {
            setErrorFormulario(obtenerMensajeError(err));
        } finally {
            setGuardando(false);
        }
    };

    const confirmarEliminar = async () => {
        if (!categoriaEliminar) return;

        try {
            setGuardando(true);
            setError('');

            await eliminarCategoriaAdmin(categoriaEliminar.id);

            setCategoriaEliminar(null);
            setNotificacion('Categoría eliminada correctamente.');
            await cargarCategorias();
        } catch (err) {
            setError(obtenerMensajeError(err));
            setCategoriaEliminar(null);
        } finally {
            setGuardando(false);
        }
    };

    const contarNegocios = (categoria) =>
        Number(
            categoria.total_negocios ??
            categoria.negocios_count ??
            categoria.negocios ??
            0
        );

    const contarSolicitudes = (categoria) =>
        Number(
            categoria.total_solicitudes ??
            categoria.solicitudes_count ??
            categoria.solicitudes ??
            0
        );

    const puedeEliminar = (categoria) =>
        contarNegocios(categoria) === 0 &&
        contarSolicitudes(categoria) === 0;

    useEffect(() => {
        if (!notificacion) return;

        const temporizador = setTimeout(
            () => setNotificacion(''),
            3500
        );

        return () => clearTimeout(temporizador);
    }, [notificacion]);

    return (
        <main className="admin-contenido categorias-admin">

            {/* ENCABEZADO */}
            <header className="admin-header">
                <div>
                    <span className="admin-header-subtitulo">
                        ADMINISTRACIÓN GENERAL
                    </span>

                    <h1>Gestión de categorías</h1>

                    <p>
                        Organiza y administra las categorías del directorio
                        de negocios de ConectaLocal.
                    </p>
                </div>

                <div className="admin-header-acciones">
                    <span className="admin-rol">Administrador</span>

                    <button
                        className="cat-btn-principal"
                        onClick={abrirCrear}
                        type="button"
                    >
                        <Plus size={19} />
                        Nueva categoría
                    </button>
                </div>
            </header>

            {/* NOTIFICACIONES */}
            {notificacion && (
                <div className="cat-notificacion">
                    <CheckCircle2 size={19} />
                    {notificacion}
                    <button
                        type="button"
                        onClick={() => setNotificacion('')}
                        aria-label="Cerrar notificación"
                    >
                        <X size={17} />
                    </button>
                </div>
            )}

            {error && (
                <div className="cat-alerta-error">
                    <AlertCircle size={19} />
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => setError('')}
                        aria-label="Cerrar error"
                    >
                        <X size={17} />
                    </button>
                </div>
            )}

            {/* TARJETAS DE RESUMEN */}
            <section className="cat-resumen">

                <article className="cat-resumen-card">
                    <div className="cat-resumen-icono cat-icono-vino">
                        <Tags size={23} />
                    </div>
                    <div>
                        <span>Total de categorías</span>
                        <strong>{categorias.length}</strong>
                        <small>Registradas en la plataforma</small>
                    </div>
                </article>

                <article className="cat-resumen-card">
                    <div className="cat-resumen-icono cat-icono-azul">
                        <Store size={23} />
                    </div>
                    <div>
                        <span>Negocios asociados</span>
                        <strong>{totalNegocios}</strong>
                        <small>En las categorías registradas</small>
                    </div>
                </article>

                <article className="cat-resumen-card">
                    <div className="cat-resumen-icono cat-icono-verde">
                        <ClipboardList size={23} />
                    </div>
                    <div>
                        <span>Solicitudes relacionadas</span>
                        <strong>{totalSolicitudes}</strong>
                        <small>Vinculadas a categorías</small>
                    </div>
                </article>

            </section>

            {/* CONTENIDO */}
            <section className="cat-panel">

                <div className="cat-panel-encabezado">
                    <div>
                        <h2>Categorías registradas</h2>
                        <p>
                            Consulta, modifica o administra las categorías.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="cat-btn-recargar"
                        onClick={cargarCategorias}
                        disabled={cargando}
                        title="Actualizar listado"
                    >
                        <RefreshCw
                            size={17}
                            className={cargando ? 'cat-girando' : ''}
                        />
                        Actualizar
                    </button>
                </div>

                <div className="cat-herramientas">
                    <div className="cat-buscador">
                        <Search size={19} />
                        <input
                            type="search"
                            placeholder="Buscar categoría por nombre..."
                            value={busqueda}
                            onChange={e => setBusqueda(e.target.value)}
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

                    <span className="cat-resultados">
                        {categoriasFiltradas.length} resultado(s)
                    </span>
                </div>

                {cargando ? (
                    <div className="cat-estado">
                        <LoaderCircle className="cat-girando" size={35} />
                        <strong>Cargando categorías...</strong>
                        <span>Estamos consultando la información.</span>
                    </div>
                ) : categoriasFiltradas.length === 0 ? (
                    <div className="cat-estado">
                        <FolderOpen size={42} />
                        <strong>
                            {busqueda
                                ? 'No se encontraron resultados'
                                : 'Aún no hay categorías'}
                        </strong>
                        <span>
                            {busqueda
                                ? 'Prueba con otro nombre.'
                                : 'Puedes comenzar registrando una categoría.'}
                        </span>

                        {!busqueda && (
                            <button
                                type="button"
                                className="cat-btn-principal"
                                onClick={abrirCrear}
                            >
                                <Plus size={18} />
                                Crear primera categoría
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="cat-tabla-contenedor">
                        <table className="cat-tabla">
                            <thead>
                                <tr>
                                    <th>Categoría</th>
                                    <th>Negocios</th>
                                    <th>Solicitudes</th>
                                    <th>Estado de uso</th>
                                    <th className="cat-th-acciones">Acciones</th>
                                </tr>
                            </thead>

                            <tbody>
                                {categoriasFiltradas.map(categoria => {
                                    const negocios = contarNegocios(categoria);
                                    const solicitudes = contarSolicitudes(categoria);
                                    const eliminable = puedeEliminar(categoria);

                                    return (
                                        <tr key={categoria.id}>
                                            <td>
                                                <div className="cat-identidad">
                                                    <div className="cat-avatar">
                                                        <span className="material-symbols-rounded">
                                                            {(categoria.icono || 'storefront').replace(/-/g, '_')}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong>
                                                            {categoria.nombre}
                                                        </strong>
                                                        <small>
                                                            ID: {String(categoria.id).slice(0, 8)}...
                                                        </small>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <span className="cat-contador">
                                                    <Store size={16} />
                                                    {negocios}
                                                </span>
                                            </td>

                                            <td>
                                                <span className="cat-contador">
                                                    <ClipboardList size={16} />
                                                    {solicitudes}
                                                </span>
                                            </td>

                                            <td>
                                                <span className={
                                                    eliminable
                                                        ? 'cat-estado-uso libre'
                                                        : 'cat-estado-uso utilizada'
                                                }>
                                                    {eliminable
                                                        ? 'Sin relaciones'
                                                        : 'En uso'}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="cat-acciones">
                                                    <button
                                                        type="button"
                                                        className="cat-accion-editar"
                                                        title="Editar categoría"
                                                        onClick={() => abrirEditar(categoria)}
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="cat-accion-eliminar"
                                                        title={
                                                            eliminable
                                                                ? 'Eliminar categoría'
                                                                : 'No se puede eliminar porque tiene registros relacionados'
                                                        }
                                                        disabled={!eliminable}
                                                        onClick={() => setCategoriaEliminar(categoria)}
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* MODAL CREAR / EDITAR */}
            {modalAbierto && (
                <div
                    className="cat-modal-fondo"
                    onMouseDown={e => {
                        if (e.target === e.currentTarget) cerrarModal();
                    }}
                >
                    <section
                        className="cat-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="cat-modal-titulo"
                    >
                        <div className="cat-modal-encabezado">
                            <div>
                                <span>GESTIÓN DEL DIRECTORIO</span>
                                <h2 id="cat-modal-titulo">
                                    {categoriaEditar
                                        ? 'Editar categoría'
                                        : 'Nueva categoría'}
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={cerrarModal}
                                disabled={guardando}
                                aria-label="Cerrar"
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <form onSubmit={guardarCategoria}>
                            <label htmlFor="cat-nombre">
                                Nombre de la categoría
                            </label>

                            <input
                                id="cat-nombre"
                                type="text"
                                placeholder="Ej. Restaurantes"
                                value={nombre}
                                onChange={e => setNombre(e.target.value)}
                                maxLength={60}
                                autoFocus
                            />

                            <div className="cat-campo-ayuda">
                                Escribe un nombre claro y fácil de identificar.
                            </div>

                            <label>Selecciona un icono</label>

                            <div className="cat-iconos">
                                {ICONOS.map(opcion => (
                                    <button
                                        type="button"
                                        key={opcion}
                                        className={
                                            icono === opcion
                                                ? 'cat-icono-opcion seleccionado'
                                                : 'cat-icono-opcion'
                                        }
                                        onClick={() => setIcono(opcion)}
                                        aria-label={`Seleccionar ${opcion}`}
                                        aria-pressed={icono === opcion}
                                    >
                                        {opcion}
                                    </button>
                                ))}
                            </div>

                            <div className="cat-vista-previa">
                                <span>Vista previa</span>
                                <div>
                                    <span className="cat-vista-icono material-symbols-rounded">
                                        {icono.replace(/-/g, '_')}
                                    </span>
                                    <strong>
                                        {nombre.trim() || 'Nombre de categoría'}
                                    </strong>
                                </div>
                            </div>

                            {errorFormulario && (
                                <div className="cat-form-error">
                                    <AlertCircle size={17} />
                                    {errorFormulario}
                                </div>
                            )}

                            <div className="cat-modal-acciones">
                                <button
                                    type="button"
                                    className="cat-btn-secundario"
                                    onClick={cerrarModal}
                                    disabled={guardando}
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    className="cat-btn-principal"
                                    disabled={guardando}
                                >
                                    {guardando ? (
                                        <>
                                            <LoaderCircle
                                                size={18}
                                                className="cat-girando"
                                            />
                                            Guardando...
                                        </>
                                    ) : (
                                        <>
                                            {categoriaEditar
                                                ? 'Guardar cambios'
                                                : 'Crear categoría'}
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}

            {/* MODAL ELIMINAR */}
            {categoriaEliminar && (
                <div className="cat-modal-fondo">
                    <section
                        className="cat-modal cat-modal-confirmacion"
                        role="alertdialog"
                        aria-modal="true"
                    >
                        <div className="cat-confirmacion-icono">
                            <Trash2 size={25} />
                        </div>

                        <h2>¿Eliminar categoría?</h2>

                        <p>
                            Estás por eliminar la categoría
                            {' '}
                            <strong>{categoriaEliminar.nombre}</strong>.
                            Esta acción no se puede deshacer.
                        </p>

                        <div className="cat-modal-acciones">
                            <button
                                type="button"
                                className="cat-btn-secundario"
                                onClick={() => setCategoriaEliminar(null)}
                                disabled={guardando}
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                className="cat-btn-peligro"
                                onClick={confirmarEliminar}
                                disabled={guardando}
                            >
                                {guardando ? 'Eliminando...' : 'Sí, eliminar'}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
};

export default CategoriasAdmin;
