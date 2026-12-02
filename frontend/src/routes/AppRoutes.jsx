import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// AUTENTICACIÓN
import Register from '../pages/auth/Register';
import Login from '../pages/auth/Login';

// PÁGINAS DE TRABAJADOR
import TrabajadorDashboard from '../pages/trabajador/TrabajadorDashboard';
import RegistrarActividad from '../pages/trabajador/RegistrarActividad';
import GaleriaNegocio from '../pages/trabajador/GaleriaNegocio';
import MensajesTrabajador from '../pages/trabajador/MensajesTrabajador';
import EditarNegocio from '../pages/trabajador/EditarNegocio';
import HistorialSolicitudes from '../pages/trabajador/HistorialSolicitudes';
import MiPerfilTrabajador from '../pages/trabajador/MiPerfilTrabajador';
import ResenasTrabajador from '../pages/trabajador/ResenasTrabajador';
import DetalleResenasTrabajador from '../pages/trabajador/DetalleResenasTrabajador';

// PÁGINAS DE ADMINISTRADOR
import AdministradorDashboard from '../pages/administrador/AdministradorDashboard';
import DetalleSolicitud from '../pages/administrador/DetalleSolicitud';
import AdminLayout from '../components/administrador/AdminLayout';
import AdminSectionPlaceholder from '../pages/administrador/AdminSectionPlaceholder';

// PÁGINAS DE USUARIO
import InicioUsuario from '../pages/usuario/InicioUsuario';
import UsuarioLayout from '../components/usuario/UsuarioLayout';
import Recomendaciones from '../pages/usuario/Recomendaciones';
import MensajesUsuario from '../pages/usuario/MensajesUsuario';
import MiPerfil from '../pages/usuario/MiPerfil';

import UsuariosAdmin from '../pages/administrador/UsuariosAdmin';
import NegociosAdmin from '../pages/administrador/NegociosAdmin';
import CategoriasAdmin from '../pages/administrador/CategoriasAdmin';
import ResenasAdmin from '../pages/administrador/ResenasAdmin';
import ComunidadAdmin from '../pages/administrador/ComunidadAdmin';


// DETERMINAR LA PÁGINA PRINCIPAL SEGÚN EL ROL
const getHomePath = (user) => {
    switch (user?.rol) {
        case 'usuario':
            return '/inicio';

        case 'trabajador':
            return '/trabajador';

        case 'administrador':
            return '/administrador';

        default:
            return '/login';
    }
};


// PROTEGER RUTAS SEGÚN AUTENTICACIÓN Y ROL
const ProtectedRoute = ({ children, allowedRoles }) => {
    const { isAuthenticated, user } = useAuth();

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (!allowedRoles.includes(user?.rol)) {
        return <Navigate to={getHomePath(user)} replace />;
    }

    return children;
};


const AppRoutes = () => {
    const { isAuthenticated, user, loading } = useAuth();

    const homePath = getHomePath(user);

    if (loading) {
        return <div>Verificando sesión...</div>;
    }

    return (
        <Routes>

            {/* ===================================== */}
            {/* AUTENTICACIÓN */}
            {/* ===================================== */}

            <Route
                path="/login"
                element={
                    isAuthenticated
                        ? <Navigate to={homePath} replace />
                        : <Login />
                }
            />

            <Route
                path="/registro"
                element={
                    isAuthenticated
                        ? <Navigate to={homePath} replace />
                        : <Register />
                }
            />


            {/* ===================================== */}
            {/* MÓDULO DE USUARIO */}
            {/* ===================================== */}

            <Route
                path="/"
                element={
                    <ProtectedRoute allowedRoles={['usuario']}>
                        <UsuarioLayout />
                    </ProtectedRoute>
                }
            >
                <Route
                    index
                    element={<Navigate to="/inicio" replace />}
                />

                <Route
                    path="inicio"
                    element={<InicioUsuario />}
                />

                <Route
                    path="mensajes"
                    element={<MensajesUsuario />}
                />

                <Route
                    path="recomendaciones"
                    element={<Recomendaciones />}
                />

                <Route
                    path="perfil"
                    element={<MiPerfil />}
                />
            </Route>


            {/* ===================================== */}
            {/* MÓDULO DE TRABAJADOR */}
            {/* ===================================== */}

            <Route
                path="/trabajador"
                element={
                    <ProtectedRoute allowedRoles={['trabajador']}>
                        <TrabajadorDashboard />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/trabajador/registrar"
                element={
                    <ProtectedRoute allowedRoles={['trabajador']}>
                        <RegistrarActividad />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/trabajador/negocios/:negocioId"
                element={
                    <ProtectedRoute allowedRoles={['trabajador']}>
                        <GaleriaNegocio />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/trabajador/negocios/:negocioId/editar"
                element={
                    <ProtectedRoute allowedRoles={['trabajador']}>
                        <EditarNegocio />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/trabajador/mensajes"
                element={
                    <ProtectedRoute allowedRoles={['trabajador']}>
                        <MensajesTrabajador />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/trabajador/solicitudes"
                element={
                    <ProtectedRoute allowedRoles={['trabajador']}>
                        <HistorialSolicitudes />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/trabajador/perfil"
                element={
                    <ProtectedRoute allowedRoles={['trabajador']}>
                        <MiPerfilTrabajador />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/trabajador/resenas"
                element={
                    <ProtectedRoute allowedRoles={['trabajador']}>
                        <ResenasTrabajador />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/trabajador/resenas/:negocioId"
                element={
                    <ProtectedRoute allowedRoles={['trabajador']}>
                        <DetalleResenasTrabajador />
                    </ProtectedRoute>
                }
            />


            {/* ===================================== */}
            {/* MÓDULO DE ADMINISTRADOR */}
            {/* ===================================== */}

            <Route
                path="/administrador"
                element={
                    <ProtectedRoute allowedRoles={['administrador']}>
                        <AdminLayout />
                    </ProtectedRoute>
                }
            >

                {/* PANEL PRINCIPAL */}
                <Route
                    index
                    element={<AdministradorDashboard />}
                />

                {/* SOLICITUDES */}
                <Route
                    path="solicitudes"
                    element={<AdministradorDashboard />}
                />

                <Route
                    path="solicitudes/:id"
                    element={<DetalleSolicitud />}
                />

                {/* USUARIOS */}
                <Route
                    path="usuarios"
                    element={<UsuariosAdmin />}
                />

                {/* NEGOCIOS */}
                <Route
                    path="negocios"
                    element={<NegociosAdmin />}
                />

                {/* GESTIÓN DE CATEGORÍAS */}
                <Route
                    path="categorias"
                    element={<CategoriasAdmin />}
                />

                {/* RESEÑAS */}
                <Route
                    path="resenas"
                    element={<ResenasAdmin />}
                />

                {/* COMUNIDAD */}
                <Route
                    path="comunidad"
                    element={<ComunidadAdmin />}
                />

                {/* ESTADÍSTICAS */}
                <Route
                    path="estadisticas"
                    element={<AdminSectionPlaceholder />}
                />

                {/* CONFIGURACIÓN */}
                <Route
                    path="configuracion"
                    element={<AdminSectionPlaceholder />}
                />

                {/* HISTORIAL ADMINISTRATIVO */}
                <Route
                    path="historial"
                    element={<AdminSectionPlaceholder />}
                />

            </Route>


            {/* ===================================== */}
            {/* RUTAS NO ENCONTRADAS */}
            {/* ===================================== */}

            <Route
                path="*"
                element={
                    <Navigate
                        to={isAuthenticated ? homePath : '/login'}
                        replace
                    />
                }
            />

        </Routes>
    );
};

export default AppRoutes;
