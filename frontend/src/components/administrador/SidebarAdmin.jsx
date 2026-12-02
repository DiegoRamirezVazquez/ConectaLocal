import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
    Menu,
    X,
    LayoutDashboard,
    ShieldCheck,
    ChevronRight,
    Users,
    Store,
    Tags,
    Star,
    MessagesSquare
} from 'lucide-react';

import LogoutButton from '../common/LogoutButton';
import './SidebarAdmin.css';

const SidebarAdmin = () => {
    const [menuAbierto, setMenuAbierto] = useState(false);

    const cerrarMenu = () => setMenuAbierto(false);

    const enlaceActivo = ({ isActive }) =>
        `admin-nav-link${isActive ? ' activo' : ''}`;

    const seccionesGenerales = [
        {
            nombre: 'Panel principal',
            ruta: '/administrador',
            icono: LayoutDashboard,
            exacto: true
        }
    ];

    const seccionesGestion = [
        {
            nombre: 'Usuarios',
            ruta: '/administrador/usuarios',
            icono: Users
        },
        {
            nombre: 'Negocios',
            ruta: '/administrador/negocios',
            icono: Store
        },
        {
            nombre: 'Categorías y servicios',
            ruta: '/administrador/categorias',
            icono: Tags
        },
        {
            nombre: 'Reseñas',
            ruta: '/administrador/resenas',
            icono: Star
        },
        {
            nombre: 'Comunidad',
            ruta: '/administrador/comunidad',
            icono: MessagesSquare
        }
    ];

    const renderEnlaces = (secciones) =>
        secciones.map(({ nombre, ruta, icono: Icono, exacto }) => (
            <NavLink
                key={ruta}
                to={ruta}
                end={exacto}
                className={enlaceActivo}
                onClick={cerrarMenu}
            >
                <Icono size={20} />
                <span>{nombre}</span>
                <ChevronRight
                    className="admin-nav-flecha"
                    size={16}
                />
            </NavLink>
        ));

    return (
        <>
            {/* ENCABEZADO MÓVIL */}
            <header className="admin-mobile-header">
                <button
                    type="button"
                    className="admin-mobile-toggle"
                    onClick={() => setMenuAbierto(abierto => !abierto)}
                    aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
                    aria-expanded={menuAbierto}
                    aria-controls="admin-sidebar"
                >
                    {menuAbierto ? <X size={22} /> : <Menu size={22} />}
                </button>

                <Link
                    to="/administrador"
                    className="admin-mobile-marca"
                    onClick={cerrarMenu}
                >
                    <span className="admin-mobile-logo">
                        <ShieldCheck size={20} />
                    </span>
                    <span>ConectaLocal</span>
                </Link>

                <span className="admin-mobile-etiqueta">
                    ADMIN
                </span>
            </header>

            {/* FONDO DEL MENÚ MÓVIL */}
            {menuAbierto && (
                <button
                    type="button"
                    className="admin-sidebar-overlay"
                    onClick={cerrarMenu}
                    aria-label="Cerrar menú de administración"
                />
            )}

            {/* SIDEBAR */}
            <aside
                id="admin-sidebar"
                className={`admin-sidebar${menuAbierto ? ' admin-sidebar-abierto' : ''}`}
                aria-label="Navegación de administración"
            >
                {/* MARCA */}
                <Link
                    to="/administrador"
                    className="admin-sidebar-marca"
                    onClick={cerrarMenu}
                >
                    <span className="admin-logo">
                        <ShieldCheck size={25} strokeWidth={2.4} />
                    </span>

                    <span className="admin-marca-texto">
                        <strong>ConectaLocal</strong>
                        <small>Panel de administración</small>
                    </span>
                </Link>

                {/* PERFIL */}
                <div className="admin-sidebar-perfil">
                    <div className="admin-avatar">
                        <ShieldCheck size={21} />
                    </div>

                    <div className="admin-perfil-texto">
                        <strong>Administrador</strong>
                        <span>Gestión de plataforma</span>
                    </div>

                    <span className="admin-perfil-indicador" />
                </div>

                {/* GENERAL */}
                <div className="admin-sidebar-seccion">
                    <span className="admin-sidebar-etiqueta">
                        GENERAL
                    </span>

                    <nav className="admin-sidebar-nav">
                        {renderEnlaces(seccionesGenerales)}
                    </nav>
                </div>

                {/* GESTIÓN */}
                <div className="admin-sidebar-seccion">
                    <span className="admin-sidebar-etiqueta">
                        GESTIÓN
                    </span>

                    <nav className="admin-sidebar-nav">
                        {renderEnlaces(seccionesGestion)}
                    </nav>
                </div>

                {/* CERRAR SESIÓN */}
                <div className="admin-sidebar-cuenta">
                    <div className="admin-sidebar-logout">
                        <LogoutButton />
                    </div>
                </div>
            </aside>
        </>
    );
};

export default SidebarAdmin;
