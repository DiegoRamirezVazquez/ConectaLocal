
import { enviarSolicitud } from './authService';

// Consultar solicitudes administrativas.
export const obtenerSolicitudesAdmin = async (estado = null) => {
    const parametros = estado
        ? `?estado=${encodeURIComponent(estado)}`
        : '';

    return enviarSolicitud(
        `/administrador/solicitudes${parametros}`,
        { method: 'GET' }
    );
};

// Consultar el detalle de una solicitud.
export const obtenerDetalleSolicitudAdmin = async (solicitudId) => {
    return enviarSolicitud(
        `/administrador/solicitudes/${encodeURIComponent(solicitudId)}`,
        { method: 'GET' }
    );
};

// Aprobar una solicitud.
export const aprobarSolicitudRequest = async (solicitudId) => {
    return enviarSolicitud(
        `/administrador/solicitudes/${encodeURIComponent(solicitudId)}/aprobar`,
        { method: 'POST' }
    );
};

// Rechazar una solicitud.
export const rechazarSolicitudRequest = async (solicitudId, motivo) => {
    return enviarSolicitud(
        `/administrador/solicitudes/${encodeURIComponent(solicitudId)}/rechazar`,
        {
            method: 'POST',
            body: JSON.stringify({ motivo })
        }
    );
};


// Consultar usuarios administrativos con búsqueda, filtros y paginación.
export const obtenerUsuariosAdmin = async ({
    busqueda = '',
    rol = '',
    pagina = 1,
    limite = 10
} = {}) => {
    const parametros = new URLSearchParams({
        pagina: String(pagina),
        limite: String(limite)
    });

    if (busqueda.trim()) {
        parametros.append('busqueda', busqueda.trim());
    }

    if (rol) {
        parametros.append('rol', rol);
    }

    return enviarSolicitud(
        `/administrador/usuarios?${parametros.toString()}`,
        { method: 'GET' }
    );
};

// Eliminar una cuenta desde el panel administrativo.
export const eliminarUsuarioAdmin = async (usuarioId) => {
    return enviarSolicitud(
        `/administrador/usuarios/${encodeURIComponent(usuarioId)}`,
        { method: 'DELETE' }
    );
};


// Consultar negocios administrativos.
export const obtenerNegociosAdmin = async ({
    busqueda = '',
    pagina = 1,
    limite = 10
} = {}) => {
    const parametros = new URLSearchParams({
        pagina: String(pagina),
        limite: String(limite)
    });

    if (busqueda.trim()) {
        parametros.append('busqueda', busqueda.trim());
    }

    return enviarSolicitud(
        `/administrador/negocios?${parametros.toString()}`,
        { method: 'GET' }
    );
};

// Eliminar permanentemente un negocio desde administración.
export const eliminarNegocioAdmin = async (negocioId) => {
    return enviarSolicitud(
        `/administrador/negocios/${encodeURIComponent(negocioId)}`,
        { method: 'DELETE' }
    );
};

// ============================================
// GESTIÓN DE CATEGORÍAS
// ============================================

// Consultar categorías administrativas.
export const obtenerCategoriasAdmin = async () => {
    return enviarSolicitud(
        '/administrador/categorias',
        { method: 'GET' }
    );
};

// Crear una categoría.
export const crearCategoriaAdmin = async (datos) => {
    return enviarSolicitud(
        '/administrador/categorias',
        {
            method: 'POST',
            body: JSON.stringify(datos)
        }
    );
};

// Actualizar una categoría.
export const actualizarCategoriaAdmin = async (categoriaId, datos) => {
    return enviarSolicitud(
        `/administrador/categorias/${encodeURIComponent(categoriaId)}`,
        {
            method: 'PATCH',
            body: JSON.stringify(datos)
        }
    );
};

// Eliminar una categoría.
export const eliminarCategoriaAdmin = async (categoriaId) => {
    return enviarSolicitud(
        `/administrador/categorias/${encodeURIComponent(categoriaId)}`,
        { method: 'DELETE' }
    );
};

// CONSULTAR TODAS LAS RESEÑAS.
export const obtenerResenasAdmin = async () => {
    return enviarSolicitud(
        '/administrador/resenas',
        { method: 'GET' }
    );
};

// CONSULTAR REPORTES DE RESEÑAS.
export const obtenerReportesResenasAdmin = async (estado = '') => {
    const parametros = estado
        ? `?estado=${encodeURIComponent(estado)}`
        : '';

    return enviarSolicitud(
        `/administrador/reportes-resenas${parametros}`,
        { method: 'GET' }
    );
};

// RESOLVER UN REPORTE DE RESEÑA.
export const resolverReporteResenaAdmin = async (
    reporteId,
    datos
) => {
    return enviarSolicitud(
        `/administrador/reportes-resenas/${encodeURIComponent(reporteId)}`,
        {
            method: 'PATCH',
            body: JSON.stringify(datos)
        }
    );
};

// ============================================
// GESTIÓN DE COMUNIDAD
// ============================================

// Consultar todas las publicaciones de la comunidad.
export const obtenerPublicacionesComunidadAdmin = async () => {
    return enviarSolicitud(
        '/administrador/comunidad/publicaciones',
        { method: 'GET' }
    );
};

// Consultar reportes de publicaciones.
export const obtenerReportesPublicacionesAdmin = async (estado = '') => {
    const parametros = estado
        ? `?estado=${encodeURIComponent(estado)}`
        : '';

    return enviarSolicitud(
        `/administrador/comunidad/reportes${parametros}`,
        { method: 'GET' }
    );
};

// Resolver un reporte de publicación.
export const resolverReportePublicacionAdmin = async (
    reporteId,
    datos
) => {
    return enviarSolicitud(
        `/administrador/comunidad/reportes/${encodeURIComponent(reporteId)}`,
        {
            method: 'PATCH',
            body: JSON.stringify(datos)
        }
    );
};