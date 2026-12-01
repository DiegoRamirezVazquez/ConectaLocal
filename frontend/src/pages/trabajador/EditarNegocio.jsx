import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Save,
    Store,
    MapPin,
    Phone,
    Mail,
    Globe,
    Clock3,
    LoaderCircle,
    AlertCircle,
    Search,
    LocateFixed
} from "lucide-react";
import {
    MapContainer,
    TileLayer,
    Marker,
    useMap,
    useMapEvents
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import obtenerIconoMarcador from "leaflet/dist/images/marker-icon.png";
import obtenerIconoMarcador2x from "leaflet/dist/images/marker-icon-2x.png";
import sombraMarcador from "leaflet/dist/images/marker-shadow.png";

import {
    obtenerMisNegocios,
    actualizarDatosNegocio
} from "../../services/trabajadorService";
import TrabajadorSidebar from "../../components/trabajador/TrabajadorSidebar";
import "./EditarNegocio.css";

const FORMULARIO_INICIAL = {
    nombre: "",
    descripcion: "",
    direccion: "",
    telefono: "",
    whatsapp: "",
    email: "",
    sitio_web: "",
    horario: "",
    lat: "",
    lng: ""
};

const ICONO_MARCADOR = new L.Icon({
    iconUrl: obtenerIconoMarcador,
    iconRetinaUrl: obtenerIconoMarcador2x,
    shadowUrl: sombraMarcador,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const CENTRO_INICIAL = [20.5235, -100.8157]; // Vista inicial de referencia; no se guarda como ubicación del negocio.

function ActualizarCentroMapa({ centro, zoom = 16 }) {
    const mapa = useMap();

    useEffect(() => {
        mapa.setView(centro, zoom, { animate: true });
    }, [mapa, centro, zoom]);

    return null;
}

function CapturarClicMapa({ alSeleccionar }) {
    useMapEvents({
        click(evento) {
            alSeleccionar(evento.latlng.lat, evento.latlng.lng);
        }
    });

    return null;
}

const EditarNegocio = () => {
    const { negocioId } = useParams();
    const navigate = useNavigate();

    const [formulario, setFormulario] = useState(FORMULARIO_INICIAL);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");
    const [busquedaUbicacion, setBusquedaUbicacion] = useState("");
    const [buscandoUbicacion, setBuscandoUbicacion] = useState(false);
    const [errorBusqueda, setErrorBusqueda] = useState("");
    const [centroMapa, setCentroMapa] = useState(CENTRO_INICIAL);

    const latitud = formulario.lat === "" ? null : Number(formulario.lat);
    const longitud = formulario.lng === "" ? null : Number(formulario.lng);
    const coordenadasValidas =
        latitud !== null && longitud !== null &&
        Number.isFinite(latitud) && Number.isFinite(longitud) &&
        latitud >= -90 && latitud <= 90 &&
        longitud >= -180 && longitud <= 180;

    const posicionMarcador = useMemo(
        () => coordenadasValidas ? [latitud, longitud] : null,
        [coordenadasValidas, latitud, longitud]
    );

    useEffect(() => {
        let activo = true;

        const cargarNegocio = async () => {
            try {
                setCargando(true);
                setError("");
                const respuesta = await obtenerMisNegocios();
                const negocios = respuesta.negocios || [];
                const negocio = negocios.find(
                    (item) => String(item.id) === String(negocioId)
                );

                if (!negocio) {
                    throw new Error("No se encontró el negocio o no tienes permiso para editarlo.");
                }

                if (!activo) return;

                const lat = negocio.lat ?? "";
                const lng = negocio.lng ?? "";
                setFormulario({
                    nombre: negocio.nombre || "",
                    descripcion: negocio.descripcion || "",
                    direccion: negocio.direccion || "",
                    telefono: negocio.telefono || "",
                    whatsapp: negocio.whatsapp || "",
                    email: negocio.email || "",
                    sitio_web: negocio.sitio_web || "",
                    horario: negocio.horario || "",
                    lat,
                    lng
                });

                if (lat !== "" && lng !== "" && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
                    setCentroMapa([Number(lat), Number(lng)]);
                }
                setBusquedaUbicacion(negocio.direccion || "");
            } catch (err) {
                console.error("Error al cargar el negocio:", err);
                if (activo) setError(err.message || "No fue posible cargar el negocio.");
            } finally {
                if (activo) setCargando(false);
            }
        };

        cargarNegocio();
        return () => { activo = false; };
    }, [negocioId]);

    const manejarCambio = (e) => {
        const { name, value } = e.target;
        setFormulario((actual) => ({ ...actual, [name]: value }));
        setMensaje("");
        setError("");
    };

    const actualizarCoordenadas = (lat, lng) => {
        const latRedondeada = Number(lat.toFixed(7));
        const lngRedondeada = Number(lng.toFixed(7));
        setFormulario((actual) => ({
            ...actual,
            lat: String(latRedondeada),
            lng: String(lngRedondeada)
        }));
        setCentroMapa([latRedondeada, lngRedondeada]);
        setMensaje("");
        setErrorBusqueda("");
    };

    const buscarUbicacion = async () => {
        const consulta = busquedaUbicacion.trim();
        if (!consulta) {
            setErrorBusqueda("Escribe una dirección o lugar para buscar.");
            return;
        }

        try {
            setBuscandoUbicacion(true);
            setErrorBusqueda("");
            const parametros = new URLSearchParams({
                q: consulta,
                format: "jsonv2",
                limit: "1",
                addressdetails: "1"
            });
            const respuesta = await fetch(`https://nominatim.openstreetmap.org/search?${parametros.toString()}`, {
                headers: { "Accept-Language": "es-MX,es;q=0.9" }
            });
            if (!respuesta.ok) throw new Error("El servicio de búsqueda no está disponible. Inténtalo de nuevo.");

            const resultados = await respuesta.json();
            if (!resultados.length) {
                setErrorBusqueda("No encontramos esa ubicación. Prueba con una dirección más completa.");
                return;
            }

            const resultado = resultados[0];
            actualizarCoordenadas(Number(resultado.lat), Number(resultado.lon));
            if (resultado.display_name) {
                setFormulario((actual) => ({ ...actual, direccion: resultado.display_name }));
                setBusquedaUbicacion(resultado.display_name);
            }
        } catch (err) {
            console.error("Error al buscar ubicación:", err);
            setErrorBusqueda(err.message || "No fue posible buscar la ubicación.");
        } finally {
            setBuscandoUbicacion(false);
        }
    };

    const manejarEnvio = async (e) => {
        e.preventDefault();
        if (!formulario.nombre.trim()) {
            setError("El nombre del negocio es obligatorio.");
            return;
        }

        const datos = {
            ...formulario,
            nombre: formulario.nombre.trim(),
            descripcion: formulario.descripcion.trim(),
            direccion: formulario.direccion.trim(),
            telefono: formulario.telefono.trim(),
            whatsapp: formulario.whatsapp.trim(),
            email: formulario.email.trim(),
            sitio_web: formulario.sitio_web.trim(),
            horario: formulario.horario.trim(),
            lat: formulario.lat === "" ? null : Number(formulario.lat),
            lng: formulario.lng === "" ? null : Number(formulario.lng)
        };

        if ((datos.lat === null) !== (datos.lng === null)) {
            setError("Debes proporcionar tanto la latitud como la longitud.");
            return;
        }
        if (datos.lat !== null && (!Number.isFinite(datos.lat) || datos.lat < -90 || datos.lat > 90)) {
            setError("La latitud debe ser un número entre -90 y 90.");
            return;
        }
        if (datos.lng !== null && (!Number.isFinite(datos.lng) || datos.lng < -180 || datos.lng > 180)) {
            setError("La longitud debe ser un número entre -180 y 180.");
            return;
        }

        try {
            setGuardando(true);
            setError("");
            setMensaje("");
            await actualizarDatosNegocio(negocioId, datos);
            setMensaje("¡Los datos del negocio se actualizaron correctamente!");
            setTimeout(() => navigate("/trabajador#negocios"), 900);
        } catch (err) {
            console.error("Error al guardar el negocio:", err);
            setError(err.message || "No fue posible guardar los cambios.");
        } finally {
            setGuardando(false);
        }
    };

    return (
        <div className="en-layout">
            <TrabajadorSidebar />
            <main className="en-main">
                <header className="en-header">
                    <h1>Editar negocio</h1>
                </header>

                {cargando ? (
                    <div className="en-estado">
                        <LoaderCircle className="en-spinner" size={28} />
                        <span>Cargando información del negocio...</span>
                    </div>
                ) : error && !formulario.nombre ? (
                    <div className="en-alerta en-alerta-error" role="alert">
                        <AlertCircle size={20} />
                        {error}
                    </div>
                ) : (
                    <form className="en-formulario" onSubmit={manejarEnvio}>
                        <section className="en-seccion">
                            <div className="en-seccion-titulo">
                                <Store size={21} />
                                <div>
                                    <h2>Información general</h2>
                                    <p>Datos principales de tu establecimiento.</p>
                                </div>
                            </div>
                            <div className="en-campo">
                                <label htmlFor="nombre">Nombre del negocio *</label>
                                <input id="nombre" name="nombre" value={formulario.nombre} onChange={manejarCambio} maxLength={150} required />
                            </div>
                            <div className="en-campo">
                                <label htmlFor="descripcion">Descripción</label>
                                <textarea id="descripcion" name="descripcion" value={formulario.descripcion} onChange={manejarCambio} rows={4} maxLength={1000} placeholder="Describe los productos o servicios que ofreces..." />
                            </div>
                        </section>

                        <section className="en-seccion">
                            <div className="en-seccion-titulo">
                                <MapPin size={21} />
                                <div>
                                    <h2>Ubicación</h2>
                                    <p>Busca la dirección o selecciona el punto exacto directamente en el mapa.</p>
                                </div>
                            </div>

                            <div className="en-campo">
                                <label htmlFor="direccion">Dirección del negocio</label>
                                <input id="direccion" name="direccion" value={formulario.direccion} onChange={manejarCambio} placeholder="Calle, número, colonia, ciudad..." />
                            </div>

                            <div className="en-buscador-ubicacion">
                                <div className="en-campo en-buscador-campo">
                                    <label htmlFor="buscar-ubicacion">Buscar dirección o lugar</label>
                                    <input
                                        id="buscar-ubicacion"
                                        value={busquedaUbicacion}
                                        onChange={(e) => setBusquedaUbicacion(e.target.value)}
                                        placeholder="Ej. Jardín Principal, Celaya, Guanajuato"
                                    />
                                </div>
                                <button type="button" className="en-boton-buscar" onClick={buscarUbicacion} disabled={buscandoUbicacion}>
                                    {buscandoUbicacion ? <LoaderCircle className="en-spinner" size={17} /> : <Search size={17} />}
                                    {buscandoUbicacion ? "Buscando..." : "Buscar"}
                                </button>
                            </div>
                            {errorBusqueda && <p className="en-error-busqueda" role="alert">{errorBusqueda}</p>}

                            <div className="en-mapa-contenedor">
                                <div className="en-mapa-instruccion">
                                    <LocateFixed size={17} />
                                    <span>Haz clic en el mapa o arrastra el marcador para ajustar la ubicación.</span>
                                </div>
                                <MapContainer center={centroMapa} zoom={coordenadasValidas ? 16 : 13} scrollWheelZoom className="en-mapa">
                                    <TileLayer
                                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>'
                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    />
                                    <ActualizarCentroMapa centro={centroMapa} zoom={coordenadasValidas ? 16 : 13} />
                                    <CapturarClicMapa alSeleccionar={actualizarCoordenadas} />
                                    {posicionMarcador && (
                                        <Marker
                                            position={posicionMarcador}
                                            icon={ICONO_MARCADOR}
                                            draggable
                                            eventHandlers={{
                                                dragend: (evento) => {
                                                    const punto = evento.target.getLatLng();
                                                    actualizarCoordenadas(punto.lat, punto.lng);
                                                }
                                            }}
                                        />
                                    )}
                                </MapContainer>
                            </div>

                            <div className="en-grid">
                                <div className="en-campo">
                                    <label htmlFor="lat">Latitud</label>
                                    <input id="lat" name="lat" type="number" step="any" min="-90" max="90" value={formulario.lat} onChange={manejarCambio} placeholder="Ej. 20.5235" />
                                </div>
                                <div className="en-campo">
                                    <label htmlFor="lng">Longitud</label>
                                    <input id="lng" name="lng" type="number" step="any" min="-180" max="180" value={formulario.lng} onChange={manejarCambio} placeholder="Ej. -100.8157" />
                                </div>
                            </div>
                            <p className="en-ayuda">
                                {coordenadasValidas
                                    ? "La ubicación seleccionada se guardará al presionar «Guardar cambios»."
                                    : "Aún no hay coordenadas guardadas. Busca una dirección o selecciona un punto en el mapa para colocar el marcador."}
                            </p>
                        </section>

                        <section className="en-seccion">
                            <div className="en-seccion-titulo">
                                <Phone size={21} />
                                <div>
                                    <h2>Información de contacto</h2>
                                    <p>Medios por los que tus clientes pueden contactarte.</p>
                                </div>
                            </div>
                            <div className="en-grid">
                                <div className="en-campo">
                                    <label htmlFor="telefono">Teléfono</label>
                                    <input id="telefono" name="telefono" type="tel" value={formulario.telefono} onChange={manejarCambio} placeholder="Número telefónico" />
                                </div>
                                <div className="en-campo">
                                    <label htmlFor="whatsapp">WhatsApp</label>
                                    <input id="whatsapp" name="whatsapp" type="tel" value={formulario.whatsapp} onChange={manejarCambio} placeholder="Número de WhatsApp" />
                                </div>
                            </div>
                            <div className="en-campo">
                                <label htmlFor="email"><Mail size={15} /> Correo electrónico</label>
                                <input id="email" name="email" type="email" value={formulario.email} onChange={manejarCambio} placeholder="contacto@ejemplo.com" />
                            </div>
                            <div className="en-campo">
                                <label htmlFor="sitio_web"><Globe size={15} /> Sitio web</label>
                                <input id="sitio_web" name="sitio_web" type="url" value={formulario.sitio_web} onChange={manejarCambio} placeholder="https://www.ejemplo.com" />
                            </div>
                        </section>

                        <section className="en-seccion">
                            <div className="en-seccion-titulo">
                                <Clock3 size={21} />
                                <div>
                                    <h2>Horario de atención</h2>
                                    <p>Indica los días y horarios en los que atiendes.</p>
                                </div>
                            </div>
                            <div className="en-campo">
                                <label htmlFor="horario">Horario de atención</label>
                                <textarea id="horario" name="horario" value={formulario.horario} onChange={manejarCambio} rows={3} placeholder="Ej. Lunes a sábado de 9:00 a 20:00" />
                            </div>
                        </section>

                        {error && <div className="en-alerta en-alerta-error" role="alert"><AlertCircle size={19} />{error}</div>}
                        {mensaje && <div className="en-alerta en-alerta-exito" role="status">{mensaje}</div>}

                        <div className="en-acciones">
                            <button type="button" className="en-cancelar" onClick={() => navigate("/trabajador#negocios")} disabled={guardando}>Cancelar</button>
                            <button type="submit" className="en-guardar" disabled={guardando}>
                                {guardando ? <><LoaderCircle className="en-spinner" size={18} />Guardando...</> : <><Save size={18} />Guardar cambios</>}
                            </button>
                        </div>
                    </form>
                )}
            </main>
        </div>
    );
};

export default EditarNegocio;
