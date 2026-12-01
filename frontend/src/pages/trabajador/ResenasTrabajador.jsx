
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    Star,
    Store,
    MessageSquare,
    TrendingUp,
    RefreshCw
} from "lucide-react";

import TrabajadorSidebar from "../../components/trabajador/TrabajadorSidebar";

import {
    obtenerResumenResenasTrabajador
} from "../../services/trabajadorService";

import "./ResenasTrabajador.css";

const ResenasTrabajador = () => {
    const navigate = useNavigate();

    const [negocios, setNegocios] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const cargarResenas = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const respuesta = await obtenerResumenResenasTrabajador();

            setNegocios(Array.isArray(respuesta) ? respuesta : []);

        } catch (err) {
            console.error("Error al cargar reseñas:", err);
            setError(err.message || "No fue posible cargar las reseñas.");

        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        cargarResenas();
    }, [cargarResenas]);

    const totalResenas = negocios.reduce(
        (total, negocio) =>
            total + Number(negocio.total_resenas || 0),
        0
    );

    const promedioGeneral = totalResenas > 0
        ? (
            negocios.reduce(
                (total, negocio) =>
                    total +
                    Number(negocio.calificacion_promedio || 0) *
                    Number(negocio.total_resenas || 0),
                0
            ) / totalResenas
        ).toFixed(1)
        : "0.0";

    const negociosConResenas = negocios.filter(
        negocio => Number(negocio.total_resenas || 0) > 0
    ).length;

    const renderEstrellas = (calificacion) => {
        const valor = Math.max(
            0,
            Math.min(5, Number(calificacion) || 0)
        );

        const completas = Math.floor(valor);
        const media = valor - completas >= 0.5;

        return (
            <div className="rt-estrellas">
                {[1, 2, 3, 4, 5].map(numero => (
                    <Star
                        key={numero}
                        size={19}
                        fill={
                            numero <= completas ||
                            (numero === completas + 1 && media)
                                ? "currentColor"
                                : "none"
                        }
                        className={
                            numero <= completas ||
                            (numero === completas + 1 && media)
                                ? "rt-estrella-activa"
                                : "rt-estrella-inactiva"
                        }
                    />
                ))}
            </div>
        );
    };

    const calcularPorcentaje = (cantidad, total) => {
        if (!total) return 0;
        return (Number(cantidad || 0) / total) * 100;
    };

    return (
        <div className="rt-layout">

            <TrabajadorSidebar />

            <main className="rt-main">

                <header className="rt-header">
                    <div>
                        <span className="rt-eyebrow">
                            PANEL DE TRABAJADOR
                        </span>

                        <h1>Reseñas</h1>

                        <p>
                            Conoce las opiniones y calificaciones
                            que los usuarios dejan en tus negocios.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="rt-boton-actualizar"
                        onClick={cargarResenas}
                        disabled={loading}
                    >
                        <RefreshCw
                            size={17}
                            className={loading ? "rt-girando" : ""}
                        />
                        Actualizar
                    </button>
                </header>

                <section className="rt-estadisticas">

                    <article className="rt-stat-card">
                        <div className="rt-stat-icono rt-icono-amarillo">
                            <MessageSquare size={23} />
                        </div>

                        <div>
                            <strong>
                                {loading ? "—" : totalResenas}
                            </strong>
                            <span>Total de reseñas</span>
                        </div>
                    </article>

                    <article className="rt-stat-card">
                        <div className="rt-stat-icono rt-icono-azul">
                            <Star size={23} />
                        </div>

                        <div>
                            <strong>
                                {loading ? "—" : promedioGeneral}
                            </strong>
                            <span>Calificación general</span>
                        </div>
                    </article>

                    <article className="rt-stat-card">
                        <div className="rt-stat-icono rt-icono-verde">
                            <Store size={23} />
                        </div>

                        <div>
                            <strong>
                                {loading ? "—" : negociosConResenas}
                            </strong>
                            <span>Negocios con reseñas</span>
                        </div>
                    </article>

                    <article className="rt-stat-card">
                        <div className="rt-stat-icono rt-icono-morado">
                            <TrendingUp size={23} />
                        </div>

                        <div>
                            <strong>
                                {loading ? "—" : negocios.length}
                            </strong>
                            <span>Negocios registrados</span>
                        </div>
                    </article>

                </section>

                <section className="rt-seccion">

                    <div className="rt-seccion-header">
                        <div>
                            <h2>Calificaciones por negocio</h2>
                            <p>
                                Consulta el rendimiento de cada uno
                                de tus establecimientos.
                            </p>
                        </div>
                    </div>

                    {loading ? (

                        <div className="rt-estado">
                            <RefreshCw size={27} className="rt-girando" />
                            <p>Cargando información de tus reseñas...</p>
                        </div>

                    ) : error ? (

                        <div className="rt-estado rt-estado-error">
                            <MessageSquare size={32} />
                            <h3>No fue posible cargar las reseñas</h3>
                            <p>{error}</p>

                            <button
                                type="button"
                                className="rt-boton-reintentar"
                                onClick={cargarResenas}
                            >
                                <RefreshCw size={17} />
                                Intentar nuevamente
                            </button>
                        </div>

                    ) : negocios.length === 0 ? (

                        <div className="rt-estado">
                            <Store size={38} />
                            <h3>Aún no tienes negocios registrados</h3>
                            <p>
                                Cuando registres un negocio, sus
                                estadísticas aparecerán aquí.
                            </p>
                        </div>

                    ) : (

                        <div className="rt-negocios-grid">

                            {negocios.map(negocio => {

                                const total = Number(
                                    negocio.total_resenas || 0
                                );

                                const cinco = Number(
                                    negocio.resenas_5_estrellas || 0
                                );

                                const intermedias = Number(
                                    negocio.resenas_2_4_estrellas || 0
                                );

                                const una = Number(
                                    negocio.resenas_1_estrella || 0
                                );

                                return (
                                    <article
                                        className="rt-negocio-card"
                                        key={negocio.id}
                                    >

                                        <div className="rt-negocio-header">

                                            <div className="rt-negocio-imagen">
                                                {negocio.foto_principal_url ? (
                                                    <img
                                                        src={negocio.foto_principal_url}
                                                        alt={negocio.nombre}
                                                    />
                                                ) : (
                                                    <Store size={28} />
                                                )}
                                            </div>

                                            <div className="rt-negocio-titulo">
                                                <h3>
                                                    {negocio.nombre || "Negocio sin nombre"}
                                                </h3>

                                                <span>
                                                    {total} {total === 1 ? "reseña" : "reseñas"}
                                                </span>
                                            </div>

                                        </div>

                                        <div className="rt-calificacion">

                                            <div className="rt-calificacion-numero">
                                                <strong>
                                                    {Number(
                                                        negocio.calificacion_promedio || 0
                                                    ).toFixed(1)}
                                                </strong>

                                                <span>/ 5.0</span>
                                            </div>

                                            <div className="rt-calificacion-detalle">
                                                {renderEstrellas(
                                                    negocio.calificacion_promedio
                                                )}

                                                <span>Promedio de calificación</span>
                                            </div>

                                        </div>

                                        <div className="rt-desglose">

                                            <h4>Distribución de calificaciones</h4>

                                            <div className="rt-barra-item">
                                                <div className="rt-barra-texto">
                                                    <span>5 estrellas</span>
                                                    <strong>{cinco}</strong>
                                                </div>

                                                <div className="rt-barra-fondo">
                                                    <div
                                                        className="rt-barra-progreso rt-barra-cinco"
                                                        style={{
                                                            width: `${calcularPorcentaje(cinco, total)}%`
                                                        }}
                                                    />
                                                </div>
                                            </div>

                                            <div className="rt-barra-item">
                                                <div className="rt-barra-texto">
                                                    <span>2 a 4 estrellas</span>
                                                    <strong>{intermedias}</strong>
                                                </div>

                                                <div className="rt-barra-fondo">
                                                    <div
                                                        className="rt-barra-progreso rt-barra-intermedia"
                                                        style={{
                                                            width: `${calcularPorcentaje(intermedias, total)}%`
                                                        }}
                                                    />
                                                </div>
                                            </div>

                                            <div className="rt-barra-item">
                                                <div className="rt-barra-texto">
                                                    <span>1 estrella</span>
                                                    <strong>{una}</strong>
                                                </div>

                                                <div className="rt-barra-fondo">
                                                    <div
                                                        className="rt-barra-progreso rt-barra-una"
                                                        style={{
                                                            width: `${calcularPorcentaje(una, total)}%`
                                                        }}
                                                    />
                                                </div>
                                            </div>

                                        </div>

                                        {total === 0 && (
                                            <div className="rt-sin-resenas">
                                                Este negocio todavía no ha recibido reseñas.
                                            </div>
                                        )}
                                        <br></br>

                                        <button
                                            type="button"
                                            className="rt-boton-ver-resenas"
                                            onClick={() =>
                                                navigate(
                                                    `/trabajador/resenas/${negocio.id}`,
                                                    {
                                                        state: {
                                                            nombre: negocio.nombre,
                                                            foto: negocio.foto_principal_url
                                                        }
                                                    }
                                                )
                                            }
                                        >
                                            <MessageSquare size={18} />
                                            Ver reseñas de este negocio
                                        </button>

                                    </article>
                                );
                            })}

                        </div>
                    )}

                </section>

            </main>
        </div>
    );
};

export default ResenasTrabajador;
