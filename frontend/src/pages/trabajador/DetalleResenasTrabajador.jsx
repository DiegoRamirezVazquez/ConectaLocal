
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";

import {
    ArrowLeft,
    Star,
    MessageSquare,
    RefreshCw,
    Store
} from "lucide-react";

import TrabajadorSidebar from "../../components/trabajador/TrabajadorSidebar";

import {
    obtenerResenasDeNegocio,
    obtenerResumenResenasTrabajador
} from "../../services/trabajadorService";

import "./DetalleResenasTrabajador.css";

const DetalleResenasTrabajador = () => {
    const { negocioId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const [resenas, setResenas] = useState([]);
    const [negocio, setNegocio] = useState({
        nombre: location.state?.nombre || "Negocio",
        foto: location.state?.foto || null
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const cargarInformacion = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [listaResenas, negocios] = await Promise.all([
                obtenerResenasDeNegocio(negocioId),
                obtenerResumenResenasTrabajador()
            ]);

            const negocioPropio = negocios.find(
                item => String(item.id) === String(negocioId)
            );

            if (!negocioPropio) {
                throw new Error(
                    "No se encontró este negocio entre tus establecimientos."
                );
            }

            setNegocio({
                nombre: negocioPropio.nombre,
                foto: negocioPropio.foto_principal_url
            });

            setResenas(
                Array.isArray(listaResenas) ? listaResenas : []
            );

        } catch (err) {
            console.error("Error al cargar detalle de reseñas:", err);
            setError(
                err.message || "No fue posible consultar las reseñas."
            );

        } finally {
            setLoading(false);
        }
    }, [negocioId]);

    useEffect(() => {
        cargarInformacion();
    }, [cargarInformacion]);

    const promedio = resenas.length
        ? (
            resenas.reduce(
                (suma, resena) => suma + Number(resena.estrellas || 0),
                0
            ) / resenas.length
        ).toFixed(1)
        : "0.0";

    const renderEstrellas = (cantidad) => (
        <div className="dr-estrellas">
            {[1, 2, 3, 4, 5].map(numero => (
                <Star
                    key={numero}
                    size={19}
                    fill={
                        numero <= Number(cantidad)
                            ? "currentColor"
                            : "none"
                    }
                    className={
                        numero <= Number(cantidad)
                            ? "dr-estrella-activa"
                            : "dr-estrella-inactiva"
                    }
                />
            ))}
        </div>
    );

    const formatearFecha = (fecha) => {
        if (!fecha) return "Fecha no disponible";

        const fechaValida = new Date(fecha);

        if (Number.isNaN(fechaValida.getTime())) {
            return "Fecha no disponible";
        }

        return fechaValida.toLocaleDateString("es-MX", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    };

    return (
        <div className="dr-layout">

            <TrabajadorSidebar />

            <main className="dr-main">

                <button
                    type="button"
                    className="dr-volver"
                    onClick={() => navigate("/trabajador/resenas")}
                >
                    <ArrowLeft size={18} />
                    Volver a mis reseñas
                </button>

                <header className="dr-header">

                    <div className="dr-negocio-info">

                        <div className="dr-negocio-foto">
                            {negocio.foto ? (
                                <img
                                    src={negocio.foto}
                                    alt={negocio.nombre}
                                />
                            ) : (
                                <Store size={30} />
                            )}
                        </div>

                        <div>
                            <span className="dr-eyebrow">
                                OPINIONES DE TUS CLIENTES
                            </span>

                            <h1>{negocio.nombre}</h1>

                            <p>
                                Consulta lo que los usuarios opinan
                                de tu establecimiento.
                            </p>
                        </div>

                    </div>

                    <button
                        type="button"
                        className="dr-actualizar"
                        onClick={cargarInformacion}
                        disabled={loading}
                    >
                        <RefreshCw
                            size={17}
                            className={loading ? "dr-girando" : ""}
                        />
                        Actualizar
                    </button>

                </header>

                <section className="dr-resumen">

                    <div className="dr-resumen-card">
                        <MessageSquare size={24} />
                        <div>
                            <strong>
                                {loading ? "—" : resenas.length}
                            </strong>
                            <span>Total de reseñas</span>
                        </div>
                    </div>

                    <div className="dr-resumen-card">
                        <Star size={24} />
                        <div>
                            <strong>
                                {loading ? "—" : promedio}
                            </strong>
                            <span>Calificación promedio</span>
                        </div>
                    </div>

                </section>

                <section className="dr-seccion">

                    <div className="dr-seccion-titulo">
                        <h2>Opiniones de los usuarios</h2>
                        <p>
                            Todas las reseñas recibidas por este negocio.
                        </p>
                    </div>

                    {loading ? (

                        <div className="dr-estado">
                            <RefreshCw className="dr-girando" size={28} />
                            <p>Cargando reseñas...</p>
                        </div>

                    ) : error ? (

                        <div className="dr-estado dr-error">
                            <MessageSquare size={34} />
                            <h3>No fue posible consultar las reseñas</h3>
                            <p>{error}</p>

                            <button
                                type="button"
                                onClick={cargarInformacion}
                            >
                                Intentar nuevamente
                            </button>
                        </div>

                    ) : resenas.length === 0 ? (

                        <div className="dr-estado">
                            <MessageSquare size={38} />
                            <h3>Este negocio todavía no tiene reseñas</h3>
                            <p>
                                Cuando los usuarios publiquen opiniones,
                                aparecerán en este apartado.
                            </p>
                        </div>

                    ) : (

                        <div className="dr-lista">

                            {resenas.map(resena => (
                                <article
                                    className="dr-resena-card"
                                    key={resena.id}
                                >

                                    <div className="dr-resena-top">

                                        <div className="dr-usuario-icono">
                                            <MessageSquare size={21} />
                                        </div>

                                        <div className="dr-resena-meta">
                                            <strong>Reseña de usuario</strong>

                                            <span>
                                                {formatearFecha(resena.creado_en)}
                                            </span>
                                        </div>

                                        <div className="dr-calificacion">
                                            {renderEstrellas(resena.estrellas)}
                                        </div>

                                    </div>

                                    <div className="dr-comentario">
                                        {resena.comentario ? (
                                            <p>{resena.comentario}</p>
                                        ) : (
                                            <p className="dr-sin-comentario">
                                                El usuario dejó una calificación sin comentario.
                                            </p>
                                        )}
                                    </div>

                                    {resena.actualizado_en &&
                                        resena.creado_en !== resena.actualizado_en && (
                                            <span className="dr-editada">
                                                Reseña actualizada
                                            </span>
                                        )}

                                </article>
                            ))}

                        </div>

                    )}

                </section>

            </main>
        </div>
    );
};

export default DetalleResenasTrabajador;
