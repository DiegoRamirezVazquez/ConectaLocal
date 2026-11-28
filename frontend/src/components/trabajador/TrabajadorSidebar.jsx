
import { useCallback, useEffect, useState } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import {
  Home,
  Store,
  PlusCircle,
  MessageCircle,
  Star,
  ClipboardList,
  UserRound,
  Settings,
  MapPin
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import LogoutButton from "../../components/common/LogoutButton";
import { obtenerConversaciones } from "../../services/mensajesService";
import { conectarEventosMensajes } from "../../services/tiempoRealService";

import "./TrabajadorSidebar.css";

const TrabajadorSidebar = () => {
  const { user } = useAuth();
  const location = useLocation();

  const [mensajesNoLeidos, setMensajesNoLeidos] = useState(0);

  const inicial = user?.nombre?.charAt(0)?.toUpperCase() || "T";

  // Obtener el total de mensajes sin leer de todos los negocios.
  const cargarMensajesNoLeidos = useCallback(async () => {
    try {
      const respuesta = await obtenerConversaciones();
      const negocios = respuesta.negocios || [];

      const total = negocios.reduce((acumulado, negocio) => {
        const totalNegocio = (negocio.conversaciones || []).reduce(
          (suma, conversacion) =>
            suma + Number(conversacion.mensajes_no_leidos || 0),
          0
        );

        return acumulado + totalNegocio;
      }, 0);

      setMensajesNoLeidos(total);
    } catch (error) {
      console.error("Error al consultar mensajes sin leer:", error);
    }
  }, []);

  // Cargar el contador y escuchar mensajes nuevos.
  useEffect(() => {
    cargarMensajesNoLeidos();

    const desconectar = conectarEventosMensajes(() => {
      cargarMensajesNoLeidos();
    });

    const actualizarAlLeer = () => {
      cargarMensajesNoLeidos();
    };

    window.addEventListener(
      "mensajes:leidos",
      actualizarAlLeer
    );

    return () => {
      desconectar?.();

      window.removeEventListener(
        "mensajes:leidos",
        actualizarAlLeer
      );
    };
  }, [cargarMensajesNoLeidos]);


  // Actualizar el contador al cambiar de sección.
  useEffect(() => {
    cargarMensajesNoLeidos();
  }, [location.pathname, cargarMensajesNoLeidos]);

  return (
    <aside className="td-sidebar">

      <div className="td-marca">
        <span className="td-logo">
          <MapPin size={24} fill="currentColor" />
        </span>
        <span>ConectaLocal</span>
      </div>

      <div className="td-perfil">
        <span className="td-avatar">{inicial}</span>

        <div>
          <strong>{user?.nombre || "Trabajador"}</strong>
          <span>Trabajador / Negocio</span>
        </div>
      </div>

      <span className="td-menu-label">MENÚ PRINCIPAL</span>

      <nav className="td-nav">

        <NavLink
          to="/trabajador"
          end
          className={({ isActive }) =>
            `td-enlace ${isActive ? "activo" : ""}`
          }
        >
          <Home size={20} />
          <span>Inicio</span>
        </NavLink>

        <Link to="/trabajador#negocios" className="td-enlace">
          <Store size={20} />
          <span>Mis negocios</span>
        </Link>

        <Link to="/trabajador#solicitudes" className="td-enlace">
          <ClipboardList size={20} />
          <span>Mis solicitudes</span>
        </Link>

        <NavLink
          to="/trabajador/registrar"
          className={({ isActive }) =>
            `td-enlace ${isActive ? "activo" : ""}`
          }
        >
          <PlusCircle size={20} />
          <span>Agregar negocio</span>
        </NavLink>

        <NavLink
          to="/trabajador/mensajes"
          className={({ isActive }) =>
            `td-enlace ${isActive ? "activo" : ""}`
          }
        >
          <MessageCircle size={20} />
          <span>Mensajería</span>

          {mensajesNoLeidos > 0 && (
            <span className="td-mensajes-contador">
              {mensajesNoLeidos > 99 ? "99+" : mensajesNoLeidos}
            </span>
          )}
        </NavLink>

        <button type="button" className="td-enlace" disabled>
          <Star size={20} />
          <span>Reseñas</span>
        </button>

      </nav>

      <div className="td-sidebar-separador" />

      <span className="td-menu-label">CUENTA</span>

      <nav className="td-nav">

        <button type="button" className="td-enlace" disabled>
          <UserRound size={20} />
          <span>Mi perfil</span>
        </button>

        <button type="button" className="td-enlace" disabled>
          <Settings size={20} />
          <span>Configuración</span>
        </button>

      </nav>

      <div className="td-logout">
        <LogoutButton />
      </div>

    </aside>
  );
};

export default TrabajadorSidebar;
