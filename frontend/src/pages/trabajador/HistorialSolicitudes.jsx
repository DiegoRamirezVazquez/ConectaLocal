
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  Store,
  X,
  CalendarDays,
  Clock3,
  MapPin,
  Phone,
  Mail,
  Globe,
  MessageCircle,
  FileText,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Hourglass
} from "lucide-react";

import { obtenerMisSolicitudes } from "../../services/trabajadorService";
import TrabajadorSidebar from "../../components/trabajador/TrabajadorSidebar";
import "./HistorialSolicitudes.css";

const ESTADOS = {
  aprobada: "Aprobada",
  pendiente: "Pendiente",
  rechazada: "Rechazada",
  cancelada: "Cancelada"
};

const formatearFecha = (fecha) => {
  if (!fecha) return "—";

  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return "—";

  return valor.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
};

const formatearFechaHora = (fecha) => {
  if (!fecha) return "—";

  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return "—";

  return valor.toLocaleString("es-MX", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

const obtenerTipoSolicitud = (solicitud) => {
  if (!solicitud.tipo_registro) return "Registro de negocio";

  return solicitud.tipo_registro === "independiente"
    ? "Registro de servicio independiente"
    : "Registro de negocio";
};

const HistorialSolicitudes = () => {
  const navigate = useNavigate();

  const [solicitudes, setSolicitudes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [solicitudSeleccionada, setSolicitudSeleccionada] = useState(null);
  const [filtro, setFiltro] = useState("todas");

  useEffect(() => {
    let activo = true;

    const cargarSolicitudes = async () => {
      try {
        setLoading(true);
        setError("");

        const respuesta = await obtenerMisSolicitudes();

        const lista = Array.isArray(respuesta)
          ? respuesta
          : respuesta.solicitudes || [];

        if (activo) {
          const ordenadas = [...lista].sort((a, b) => {
            const fechaA = new Date(
              a.enviada_en || a.creado_en || 0
            ).getTime();

            const fechaB = new Date(
              b.enviada_en || b.creado_en || 0
            ).getTime();

            return fechaB - fechaA;
          });

          setSolicitudes(ordenadas);
        }
      } catch (err) {
        console.error("Error al cargar historial de solicitudes:", err);

        if (activo) {
          setError(
            err.message ||
            "No fue posible cargar tu historial de solicitudes."
          );
        }
      } finally {
        if (activo) setLoading(false);
      }
    };

    cargarSolicitudes();

    return () => {
      activo = false;
    };
  }, []);

  const solicitudesFiltradas = useMemo(() => {
    if (filtro === "todas") return solicitudes;

    return solicitudes.filter(
      (solicitud) => solicitud.estado === filtro
    );
  }, [solicitudes, filtro]);

  const contar = (estado) =>
    solicitudes.filter(
      (solicitud) => solicitud.estado === estado
    ).length;

  const iconoEstado = (estado) => {
    if (estado === "aprobada") return <CheckCircle2 size={16} />;
    if (estado === "rechazada") return <XCircle size={16} />;
    if (estado === "pendiente") return <Hourglass size={16} />;

    return <AlertCircle size={16} />;
  };

  const abrirDetalle = (solicitud) => {
    setSolicitudSeleccionada(solicitud);
  };

  const cerrarDetalle = () => {
    setSolicitudSeleccionada(null);
  };

  return (
    <div className="hs-layout">
      <TrabajadorSidebar />

      <main className="hs-main">

        {/* ENCABEZADO */}
        <header className="hs-header">
          

          
          <div className="hs-titulo-principal">
            <div>
              <h1>Historial de solicitudes</h1>
              <p>
                Consulta el estado y los detalles de todas las
                solicitudes que has realizado.
              </p>
            </div>
          </div>
        </header>

        {/* RESUMEN DE SOLICITUDES */}
        <section className="hs-resumen">
          <article>
            <span className="hs-resumen-numero">
              {solicitudes.length}
            </span>
            <span className="hs-resumen-label">
              Total de solicitudes
            </span>
          </article>

          <article>
            <span className="hs-resumen-numero hs-numero-aprobada">
              {contar("aprobada")}
            </span>
            <span className="hs-resumen-label">
              Aprobadas
            </span>
          </article>

          <article>
            <span className="hs-resumen-numero hs-numero-pendiente">
              {contar("pendiente")}
            </span>
            <span className="hs-resumen-label">
              Pendientes
            </span>
          </article>

          <article>
            <span className="hs-resumen-numero hs-numero-rechazada">
              {contar("rechazada")}
            </span>
            <span className="hs-resumen-label">
              Rechazadas
            </span>
          </article>
        </section>

        {/* PANEL E HISTORIAL */}
        <section className="hs-panel">
          <div className="hs-panel-encabezado">
            <div>
              <div className="hs-panel-titulo">
                <ClipboardList size={22} />
                <h2>Todas tus solicitudes</h2>
              </div>

              <p>
                Selecciona una solicitud para consultar la
                información enviada y su resolución.
              </p>
            </div>

            {/* FILTRO */}
            <label className="hs-filtro">
              <span>Estado</span>

              <select
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
              >
                <option value="todas">Todos los estados</option>
                <option value="aprobada">Aprobadas</option>
                <option value="pendiente">Pendientes</option>
                <option value="rechazada">Rechazadas</option>
                <option value="cancelada">Canceladas</option>
              </select>
            </label>
          </div>

          {loading ? (
            <div className="hs-estado-vacio">
              Cargando tu historial...
            </div>
          ) : error ? (
            <div className="hs-error" role="alert">
              <AlertCircle size={19} />
              {error}
            </div>
          ) : solicitudesFiltradas.length === 0 ? (
            <div className="hs-estado-vacio">
              <ClipboardList size={34} />

              <h3>No hay solicitudes para mostrar</h3>

              <p>
                {filtro === "todas"
                  ? "Cuando envíes una solicitud, aparecerá aquí."
                  : "No tienes solicitudes con el estado seleccionado."}
              </p>
            </div>
          ) : (
            <>
              {/* TABLA PARA COMPUTADORA Y TABLET */}
              <div className="hs-tabla-contenedor">
                <table className="hs-tabla">
                  <thead>
                    <tr>
                      <th>Negocio</th>
                      <th>Tipo de solicitud</th>
                      <th>Fecha de envío</th>
                      <th>Estado</th>
                      <th>Última actualización</th>
                      <th>Acción</th>
                    </tr>
                  </thead>

                  <tbody>
                    {solicitudesFiltradas.map((solicitud) => (
                      <tr key={solicitud.id}>
                        
                        <td>
                          <div className="hs-negocio-celda">
                            <Store size={19} />
                            <strong>
                              {solicitud.nombre_comercial ||
                                "Solicitud sin completar"}
                            </strong>
                          </div>
                        </td>


                        <td>
                          {obtenerTipoSolicitud(solicitud)}
                        </td>

                        <td>
                          {formatearFecha(
                            solicitud.enviada_en ||
                            solicitud.creado_en
                          )}
                        </td>

                        <td>
                          <span
                            className={`hs-estado hs-${solicitud.estado || "pendiente"}`}
                          >
                            {iconoEstado(solicitud.estado)}
                            {ESTADOS[solicitud.estado] ||
                              solicitud.estado ||
                              "Sin estado"}
                          </span>
                        </td>

                        <td>
                          {formatearFecha(solicitud.actualizado_en)}
                        </td>

                        <td>
                          <button
                            type="button"
                            className="hs-boton-detalle"
                            onClick={() => abrirDetalle(solicitud)}
                          >
                            Ver detalle
                            <ArrowRight size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* TARJETAS PARA CELULARES */}
              <div className="hs-tarjetas-movil">
                {solicitudesFiltradas.map((solicitud) => (
                  <article
                    className="hs-tarjeta-solicitud"
                    key={solicitud.id}
                  >
                    <div className="hs-tarjeta-encabezado">
                      <div className="hs-tarjeta-negocio">
                        <Store size={21} />

                        <strong>
                          {solicitud.nombre_comercial ||
                            "Solicitud sin completar"}
                        </strong>
                      </div>

                      <span
                        className={`hs-estado hs-${solicitud.estado || "pendiente"}`}
                      >
                        {iconoEstado(solicitud.estado)}
                        {ESTADOS[solicitud.estado] ||
                          solicitud.estado ||
                          "Sin estado"}
                      </span>
                    </div>

                    <div className="hs-tarjeta-datos">
                      <div className="hs-tarjeta-dato">
                        <span>Tipo de solicitud</span>
                        <strong>
                          {obtenerTipoSolicitud(solicitud)}
                        </strong>
                      </div>

                      <div className="hs-tarjeta-dato">
                        <span>Fecha de envío</span>
                        <strong>
                          {formatearFecha(
                            solicitud.enviada_en ||
                            solicitud.creado_en
                          )}
                        </strong>
                      </div>

                      <div className="hs-tarjeta-dato">
                        <span>Última actualización</span>
                        <strong>
                          {formatearFecha(solicitud.actualizado_en)}
                        </strong>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="hs-boton-detalle hs-tarjeta-boton"
                      onClick={() => abrirDetalle(solicitud)}
                    >
                      Ver detalle
                      <ArrowRight size={16} />
                    </button>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

      
      </main>

      {/* MODAL DE DETALLE */}
      {solicitudSeleccionada && (
        <div
          className="hs-modal-fondo"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              cerrarDetalle();
            }
          }}
        >
          <section
            className="hs-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hs-modal-titulo"
          >
            <div className="hs-modal-encabezado">
              <div>
                <span className="hs-eyebrow">
                  DETALLE DE SOLICITUD
                </span>

                <h2 id="hs-modal-titulo">
                  {solicitudSeleccionada.nombre_comercial ||
                    "Solicitud de registro"}
                </h2>
              </div>

              <button
                type="button"
                className="hs-modal-cerrar"
                aria-label="Cerrar detalle"
                onClick={cerrarDetalle}
              >
                <X size={21} />
              </button>
            </div>

            <div className="hs-modal-contenido">
              <div className="hs-detalle-estado">
                <span
                  className={`hs-estado hs-${solicitudSeleccionada.estado || "pendiente"}`}
                >
                  {iconoEstado(solicitudSeleccionada.estado)}
                  {ESTADOS[solicitudSeleccionada.estado] ||
                    solicitudSeleccionada.estado ||
                    "Sin estado"}
                </span>

                <span>
                  {obtenerTipoSolicitud(solicitudSeleccionada)}
                </span>
              </div>

              {/* MOTIVO DE RECHAZO */}
              {solicitudSeleccionada.estado === "rechazada" && (
                <div className="hs-motivo-rechazo">
                  <div className="hs-motivo-icono">
                    <AlertCircle size={21} />
                  </div>

                  <div>
                    <h3>Motivo del rechazo</h3>
                    <p>
                      {solicitudSeleccionada.motivo_rechazo ||
                        "No se proporcionó un motivo de rechazo."}
                    </p>
                  </div>
                </div>
              )}

              {/* INFORMACIÓN ENVIADA */}
              <h3 className="hs-subtitulo-detalle">
                Información enviada
              </h3>

              <div className="hs-detalle-grid">
                <div className="hs-detalle-dato">
                  <Store size={17} />
                  <div>
                    <span>Nombre comercial</span>
                    <strong>
                      {solicitudSeleccionada.nombre_comercial ||
                        "No especificado"}
                    </strong>
                  </div>
                </div>

                <div className="hs-detalle-dato">
                  <FileText size={17} />
                  <div>
                    <span>Tipo de registro</span>
                    <strong>
                      {obtenerTipoSolicitud(solicitudSeleccionada)}
                    </strong>
                  </div>
                </div>

                <div className="hs-detalle-dato hs-detalle-completo">
                  <MapPin size={17} />
                  <div>
                    <span>Dirección / zona de cobertura</span>
                    <strong>
                      {solicitudSeleccionada.direccion ||
                        solicitudSeleccionada.zona_cobertura ||
                        "No especificada"}
                    </strong>
                  </div>
                </div>

                <div className="hs-detalle-dato">
                  <Phone size={17} />
                  <div>
                    <span>Teléfono</span>
                    <strong>
                      {solicitudSeleccionada.telefono_contacto ||
                        "No especificado"}
                    </strong>
                  </div>
                </div>

                <div className="hs-detalle-dato">
                  <MessageCircle size={17} />
                  <div>
                    <span>WhatsApp</span>
                    <strong>
                      {solicitudSeleccionada.whatsapp ||
                        "No especificado"}
                    </strong>
                  </div>
                </div>

                <div className="hs-detalle-dato hs-detalle-completo">
                  <Mail size={17} />
                  <div>
                    <span>Correo electrónico</span>
                    <strong>
                      {solicitudSeleccionada.email_contacto ||
                        "No especificado"}
                    </strong>
                  </div>
                </div>

                <div className="hs-detalle-dato">
                  <Globe size={17} />
                  <div>
                    <span>Sitio web</span>
                    <strong>
                      {solicitudSeleccionada.sitio_web ||
                        "No registrado"}
                    </strong>
                  </div>
                </div>

                <div className="hs-detalle-dato hs-detalle-completo">
                  <FileText size={17} />
                  <div>
                    <span>Descripción</span>
                    <strong>
                      {solicitudSeleccionada.descripcion ||
                        "Sin descripción"}
                    </strong>
                  </div>
                </div>
              </div>

              {/* FECHAS */}
              <h3 className="hs-subtitulo-detalle">
                Fechas
              </h3>

              <div className="hs-fechas">
                <div>
                  <CalendarDays size={17} />
                  <span>
                    Enviada:{" "}
                    {formatearFechaHora(
                      solicitudSeleccionada.enviada_en ||
                      solicitudSeleccionada.creado_en
                    )}
                  </span>
                </div>

                <div>
                  <Clock3 size={17} />
                  <span>
                    Última actualización:{" "}
                    {formatearFechaHora(
                      solicitudSeleccionada.actualizado_en
                    )}
                  </span>
                </div>

                {solicitudSeleccionada.revisado_en && (
                  <div>
                    <CheckCircle2 size={17} />
                    <span>
                      Revisada:{" "}
                      {formatearFechaHora(
                        solicitudSeleccionada.revisado_en
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="hs-modal-acciones">
              <button
                type="button"
                className="hs-boton-cerrar"
                onClick={cerrarDetalle}
              >
                Cerrar
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default HistorialSolicitudes;
