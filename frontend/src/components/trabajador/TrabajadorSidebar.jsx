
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
  MapPin,
  Menu,
  X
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
  const [menuAbierto, setMenuAbierto] = useState(false);

  const inicial = user?.nombre?.charAt(0)?.toUpperCase() || "T";

  const cerrarMenu = useCallback(() => {
    setMenuAbierto(false);
  }, []);

  useEffect(() => {
    cerrarMenu();
  }, [location.pathname, location.hash, cerrarMenu]);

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

  useEffect(() => {
    cargarMensajesNoLeidos();

    const desconectar = conectarEventosMensajes(() => {
      cargarMensajesNoLeidos();
      window.dispatchEvent(new Event("mensajes:actualizados"));
    });

    const actualizarAlLeer = () => cargarMensajesNoLeidos();

    window.addEventListener("mensajes:leidos", actualizarAlLeer);

    return () => {
      desconectar?.();
      window.removeEventListener("mensajes:leidos", actualizarAlLeer);
    };
  }, [cargarMensajesNoLeidos]);

  useEffect(() => {
    cargarMensajesNoLeidos();
  }, [location.pathname, cargarMensajesNoLeidos]);

  return (
    <>
      {/* ENCABEZADO MÓVIL */}
      <header className="td-mobile-header">
        <button
          type="button"
          className="td-mobile-toggle"
          onClick={() => setMenuAbierto(!menuAbierto)}
          aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuAbierto}
          aria-controls="td-sidebar-navegacion"
        >
          {menuAbierto ? <X size={25} /> : <Menu size={25} />}
        </button>

        <Link
          to="/trabajador"
          className="td-mobile-marca"
          onClick={cerrarMenu}
        >
          CONECTALOCAL
        </Link>
      </header>

      {/* FONDO OSCURO */}
      {menuAbierto && (
        <button
          type="button"
          className="td-sidebar-overlay"
          onClick={cerrarMenu}
          aria-label="Cerrar menú de navegación"
        />
      )}

      {/* SIDEBAR */}
      <aside
        id="td-sidebar-navegacion"
        className={`td-sidebar ${menuAbierto ? "td-sidebar-abierto" : ""}`}
      >
        <Link
          to="/trabajador"
          className="td-marca"
          onClick={cerrarMenu}
        >
          <span className="td-logo">
            <MapPin size={24} fill="currentColor" />
          </span>
          <span>ConectaLocal</span>
        </Link>

        <div className="td-perfil">
          <span className="td-avatar">{inicial}</span>
          <div>
            <strong>{user?.nombre || "Trabajador"}</strong>
            <span>Trabajador / Negocio</span>
          </div>
        </div>

        <span className="td-menu-label">MENÚ PRINCIPAL</span>

        <nav className="td-nav" aria-label="Menú principal">
          <NavLink
            to="/trabajador"
            end
            onClick={cerrarMenu}
            className={({ isActive }) =>
              `td-enlace ${isActive ? "activo" : ""}`
            }
          >
            <Home size={20} />
            <span>Inicio</span>
          </NavLink>

          <Link
            to="/trabajador#negocios"
            className="td-enlace"
            onClick={cerrarMenu}
          >
            <Store size={20} />
            <span>Mis negocios</span>
          </Link>

          <Link
            to="/trabajador#solicitudes"
            className="td-enlace"
            onClick={cerrarMenu}
          >
            <ClipboardList size={20} />
            <span>Mis solicitudes</span>
          </Link>

          <NavLink
            to="/trabajador/registrar"
            onClick={cerrarMenu}
            className={({ isActive }) =>
              `td-enlace ${isActive ? "activo" : ""}`
            }
          >
            <PlusCircle size={20} />
            <span>Agregar negocio</span>
          </NavLink>

          <NavLink
            to="/trabajador/mensajes"
            onClick={cerrarMenu}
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

          <Link
            to="/trabajador/resenas"
            className="td-enlace"
            onClick={cerrarMenu}
          >
            <Star size={20} />
            <span>Reseñas</span>
          </Link>
        </nav>

        <div className="td-sidebar-separador" />

        <span className="td-menu-label">CUENTA</span>

        <nav className="td-nav" aria-label="Cuenta">
          
        <NavLink
          to="/trabajador/perfil"
          onClick={cerrarMenu}
          className={({ isActive }) =>
            `td-enlace ${isActive ? "activo" : ""}`
          }
        >
          <UserRound size={20} />
          <span>Mi perfil</span>
        </NavLink>

        </nav>

        <div className="td-logout">
          <LogoutButton />
        </div>
      </aside>
    </>
  );
};

export default TrabajadorSidebar;
