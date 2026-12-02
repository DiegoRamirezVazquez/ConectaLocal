
import { useLocation } from 'react-router-dom';
import {
    Users,
    Store,
    Tags,
    Star,
    MessagesSquare,
    ChartNoAxesCombined,
    Settings,
    History
} from 'lucide-react';

import './AdminSectionPlaceholder.css';

const secciones = {
    usuarios: {
        titulo: 'Gestión de usuarios',
        descripcion: 'Consulta y administra las cuentas de los usuarios de ConectaLocal.',
        icono: Users
    },
    negocios: {
        titulo: 'Gestión de negocios',
        descripcion: 'Consulta y administra los negocios registrados en la plataforma.',
        icono: Store
    },
    categorias: {
        titulo: 'Categorías y servicios',
        descripcion: 'Administra las categorías y los servicios disponibles.',
        icono: Tags
    },
    resenas: {
        titulo: 'Gestión de reseñas',
        descripcion: 'Consulta y administra las reseñas publicadas en la plataforma.',
        icono: Star
    },
    comunidad: {
        titulo: 'Comunidad',
        descripcion: 'Administra el contenido y las interacciones de la comunidad.',
        icono: MessagesSquare
    },
    estadisticas: {
        titulo: 'Estadísticas',
        descripcion: 'Consulta indicadores y métricas generales de ConectaLocal.',
        icono: ChartNoAxesCombined
    },
    configuracion: {
        titulo: 'Configuración',
        descripcion: 'Administra las opciones generales de la plataforma.',
        icono: Settings
    },
    historial: {
        titulo: 'Historial administrativo',
        descripcion: 'Consulta el registro de las acciones realizadas por los administradores.',
        icono: History
    }
};

const AdminSectionPlaceholder = () => {
    const location = useLocation();
    const seccion = location.pathname.split('/').filter(Boolean).pop();
    const contenido = secciones[seccion];

    if (!contenido) {
        return null;
    }

    const Icono = contenido.icono;

    return (
        <main className="admin-contenido admin-placeholder">
            <header className="admin-header">
                <div className="admin-header-texto">
                    <span className="admin-header-subtitulo">
                        CONECTALOCAL / ADMINISTRACIÓN
                    </span>
                    <h1>{contenido.titulo}</h1>
                    <p>{contenido.descripcion}</p>
                </div>

                <span className="admin-rol">Administrador</span>
            </header>

            <section className="admin-placeholder-panel">
                <div className="admin-placeholder-icono">
                    <Icono size={34} />
                </div>

                <span className="admin-placeholder-etiqueta">
                    MÓDULO EN PREPARACIÓN
                </span>

                <h2>{contenido.titulo}</h2>

                <p>
                    Esta sección ya está integrada en la navegación
                    administrativa. Aquí construiremos las herramientas
                    correspondientes y conectaremos sus datos reales.
                </p>
            </section>
        </main>
    );
};

export default AdminSectionPlaceholder;
