
const supabaseAdmin = require('../config/supabaseAdmin');
const crypto = require('crypto');

// Campos que consultaremos de cada solicitud.
const CAMPOS_SOLICITUD = `
    id,
    perfil_id,
    estado,
    creado_en,
    actualizado_en,
    tipo_registro,
    nombre_comercial,
    categoria_id,
    descripcion,
    direccion,
    zona_cobertura,
    telefono_contacto,
    whatsapp,
    email_contacto,
    sitio_web,
    motivo_rechazo,
    revisado_por,
    revisado_en,
    datos_completos,
    enviada_en,
    lat,
    lng
`;

// Consultar solicitudes enviadas para revisión.
const obtenerSolicitudesAdmin = async (estado = null) => {
    let consulta = supabaseAdmin
        .from('solicitudes_trabajador')
        .select(CAMPOS_SOLICITUD)
        .eq('datos_completos', true)
        .not('enviada_en', 'is', null)
        .order('enviada_en', { ascending: false });

    if (estado) {
        const estadosValidos = [
            'pendiente',
            'aprobada',
            'rechazada'
        ];

        if (!estadosValidos.includes(estado)) {
            throw new Error('El estado solicitado no es válido.');
        }

        consulta = consulta.eq('estado', estado);
    }

    const { data: solicitudes, error } = await consulta;

    if (error) {
        console.error(
            'Error al consultar solicitudes administrativas:',
            error.message
        );

        throw new Error(
            'No fue posible consultar las solicitudes.'
        );
    }

    const registros = solicitudes || [];

    if (registros.length === 0) {
        return {
            solicitudes: [],
            resumen: {
                pendientes: 0,
                aprobadas: 0,
                rechazadas: 0,
                total: 0
            }
        };
    }

    const perfilesIds = [
        ...new Set(registros.map(item => item.perfil_id))
    ];

    const categoriasIds = [
        ...new Set(registros.map(item => item.categoria_id))
    ];

    const { data: perfiles, error: errorPerfiles } =
        await supabaseAdmin
            .from('perfiles')
            .select('id, nombre, email, telefono')
            .in('id', perfilesIds);

    if (errorPerfiles) {
        console.error(
            'Error al consultar perfiles de solicitudes:',
            errorPerfiles.message
        );

        throw new Error(
            'No fue posible consultar los datos de los solicitantes.'
        );
    }

    const { data: categorias, error: errorCategorias } =
        await supabaseAdmin
            .from('categorias')
            .select('id, nombre, icono')
            .in('id', categoriasIds);

    if (errorCategorias) {
        console.error(
            'Error al consultar categorías administrativas:',
            errorCategorias.message
        );

        throw new Error(
            'No fue posible consultar las categorías.'
        );
    }

    const solicitudesCompletas = registros.map(solicitud => {
        const perfil = (perfiles || []).find(
            item => item.id === solicitud.perfil_id
        );

        const categoria = (categorias || []).find(
            item => item.id === solicitud.categoria_id
        );

        return {
            ...solicitud,
            solicitante: perfil || null,
            categoria: categoria || null
        };
    });

    const resumen = {
        pendientes: registros.filter(
            item => item.estado === 'pendiente'
        ).length,

        aprobadas: registros.filter(
            item => item.estado === 'aprobada'
        ).length,

        rechazadas: registros.filter(
            item => item.estado === 'rechazada'
        ).length,

        total: registros.length
    };

    return {
        solicitudes: solicitudesCompletas,
        resumen
    };
};


// Consultar el detalle completo de una solicitud.
const obtenerDetalleSolicitudAdmin = async (solicitudId) => {
    if (
        typeof solicitudId !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(solicitudId)
    ) {
        throw new Error('El identificador de la solicitud no es válido.');
    }

    const { data: solicitud, error } = await supabaseAdmin
        .from('solicitudes_trabajador')
        .select(CAMPOS_SOLICITUD)
        .eq('id', solicitudId)
        .eq('datos_completos', true)
        .not('enviada_en', 'is', null)
        .maybeSingle();

    if (error) {
        console.error(
            'Error al consultar detalle de solicitud:',
            error.message
        );

        throw new Error('No fue posible consultar la solicitud.');
    }

    if (!solicitud) {
        throw new Error('La solicitud no existe.');
    }

    const { data: solicitante, error: errorPerfil } =
        await supabaseAdmin
            .from('perfiles')
            .select('id, nombre, email, telefono')
            .eq('id', solicitud.perfil_id)
            .maybeSingle();

    if (errorPerfil) {
        console.error(
            'Error al consultar solicitante:',
            errorPerfil.message
        );

        throw new Error('No fue posible consultar al solicitante.');
    }

    const { data: categoria, error: errorCategoria } =
        await supabaseAdmin
            .from('categorias')
            .select('id, nombre, icono')
            .eq('id', solicitud.categoria_id)
            .maybeSingle();

    if (errorCategoria) {
        console.error(
            'Error al consultar categoría:',
            errorCategoria.message
        );

        throw new Error('No fue posible consultar la categoría.');
    }

    const { data: fotografias, error: errorFotos } =
        await supabaseAdmin
            .from('fotos_solicitud_trabajador')
            .select('id, ruta_archivo, nombre_archivo, creado_en')
            .eq('solicitud_id', solicitudId)
            .order('creado_en', { ascending: true });

    if (errorFotos) {
        console.error(
            'Error al consultar fotografías:',
            errorFotos.message
        );

        throw new Error('No fue posible consultar las fotografías.');
    }

    const fotografiasFirmadas = await Promise.all(
        (fotografias || []).map(async (foto) => {
            const { data, error: errorUrl } =
                await supabaseAdmin.storage
                    .from('solicitudes-trabajador')
                    .createSignedUrl(foto.ruta_archivo, 300);

            if (errorUrl || !data?.signedUrl) {
                console.error(
                    'Error al generar enlace de fotografía:',
                    errorUrl?.message
                );

                throw new Error(
                    'No fue posible generar el acceso a una fotografía.'
                );
            }

            return {
                id: foto.id,
                nombre_archivo: foto.nombre_archivo,
                url: data.signedUrl,
                creado_en: foto.creado_en
            };
        })
    );

    return {
        solicitud,
        solicitante: solicitante || null,
        categoria: categoria || null,
        fotografias: fotografiasFirmadas
    };
};


// Aprobar una solicitud y crear el negocio correspondiente.
const aprobarSolicitudAdmin = async (solicitudId, adminId) => {
    const { data, error } = await supabaseAdmin.rpc(
        'aprobar_solicitud_trabajador',
        {
            p_solicitud_id: solicitudId,
            p_admin_id: adminId
        }
    );

    if (error) {
        console.error('Error al aprobar solicitud:', error);

        const nuevoError = new Error(
            error.message || 'No fue posible aprobar la solicitud.'
        );

        nuevoError.code = error.code;
        throw nuevoError;
    }

    let transferencia = {
        success: false,
        total: 0,
        mensaje: 'No se realizó la transferencia de fotografías.'
    };

    try {
        const resultadoFotos = await transferirFotosSolicitudNegocio(
            solicitudId,
            data.negocio_id
        );

        transferencia = {
            success: true,
            ...resultadoFotos
        };

    } catch (errorFotos) {
        console.error(
            'La solicitud fue aprobada, pero falló la transferencia:',
            errorFotos.message
        );

        transferencia = {
            success: false,
            total: 0,
            mensaje: errorFotos.message
        };
    }

    return {
        ...data,
        transferencia_fotografias: transferencia
    };
};


// Rechazar una solicitud registrando el motivo.
const rechazarSolicitudAdmin = async (
    solicitudId,
    adminId,
    motivo
) => {
    const { data, error } = await supabaseAdmin.rpc(
        'rechazar_solicitud_trabajador',
        {
            p_solicitud_id: solicitudId,
            p_admin_id: adminId,
            p_motivo: motivo
        }
    );

    if (error) {
        console.error('Error al rechazar solicitud:', error);

        const nuevoError = new Error(
            error.message || 'No fue posible rechazar la solicitud.'
        );

        nuevoError.code = error.code;
        throw nuevoError;
    }

    return data;
};


// Transferir fotografías de una solicitud al negocio.
const transferirFotosSolicitudNegocio = async (
    solicitudId,
    negocioId
) => {
    if (!solicitudId || !negocioId) {
        throw new Error(
            'Se requieren los identificadores de la solicitud y del negocio.'
        );
    }

    const BUCKET_ORIGEN = 'solicitudes-trabajador';
    const BUCKET_DESTINO = 'fotos-negocios';

    const LIMITE_FOTOS = 5;
    const TAMANO_MAXIMO = 5 * 1024 * 1024;

    const TIPOS_PERMITIDOS = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp'
    };

    const archivosSubidos = [];
    const registrosInsertados = [];

    try {
        // 1. Consultar fotografías originales.
        const { data: fotografias, error: errorFotos } =
            await supabaseAdmin
                .from('fotos_solicitud_trabajador')
                .select('id, ruta_archivo, nombre_archivo')
                .eq('solicitud_id', solicitudId)
                .order('creado_en', { ascending: true });

        if (errorFotos) {
            throw new Error(
                'No fue posible consultar las fotografías originales.'
            );
        }

        if (!fotografias || fotografias.length === 0) {
            return {
                total: 0,
                mensaje: 'La solicitud no contiene fotografías.'
            };
        }

        // 2. Consultar fotografías ya transferidas.
        const { data: existentes, error: errorExistentes } =
            await supabaseAdmin
                .from('fotos_negocio')
                .select('foto_solicitud_id')
                .eq('negocio_id', negocioId);

        if (errorExistentes) {
            throw new Error(
                'No fue posible consultar la galería del negocio.'
            );
        }

        const idsTransferidos = new Set(
            (existentes || [])
                .map(foto => foto.foto_solicitud_id)
                .filter(Boolean)
        );

        const pendientes = fotografias.filter(
            foto => !idsTransferidos.has(foto.id)
        );

        if (pendientes.length === 0) {
            return {
                total: 0,
                mensaje: 'Todas las fotografías ya fueron transferidas.'
            };
        }

        // 3. Comprobar el límite de cinco fotografías.
        const totalActual = (existentes || []).length;

        if (totalActual + pendientes.length > LIMITE_FOTOS) {
            throw new Error(
                `El negocio no puede superar las ${LIMITE_FOTOS} fotografías adicionales.`
            );
        }

        const { fileTypeFromBuffer } = await import('file-type');

        // 4. Descargar, validar y copiar cada fotografía.
        for (const foto of pendientes) {
            const { data: archivo, error: errorDescarga } =
                await supabaseAdmin.storage
                    .from(BUCKET_ORIGEN)
                    .download(foto.ruta_archivo);

            if (errorDescarga || !archivo) {
                throw new Error(
                    'No fue posible descargar una fotografía original.'
                );
            }

            const buffer = Buffer.from(
                await archivo.arrayBuffer()
            );

            if (buffer.length > TAMANO_MAXIMO) {
                throw new Error(
                    'Una fotografía supera el límite de 5 MB.'
                );
            }

            const tipoReal = await fileTypeFromBuffer(buffer);

            if (!tipoReal || !TIPOS_PERMITIDOS[tipoReal.mime]) {
                throw new Error(
                    'Una fotografía tiene un formato no permitido.'
                );
            }

            const extension = TIPOS_PERMITIDOS[tipoReal.mime];

            const rutaDestino =
                `${negocioId}/galeria/solicitud-${foto.id}.${extension}`;

            const { error: errorSubida } =
                await supabaseAdmin.storage
                    .from(BUCKET_DESTINO)
                    .upload(rutaDestino, buffer, {
                        contentType: tipoReal.mime,
                        upsert: true
                    });

            if (errorSubida) {
                throw new Error(
                    'No fue posible copiar una fotografía al negocio.'
                );
            }

            archivosSubidos.push(rutaDestino);

            const { data: urlPublica } =
                supabaseAdmin.storage
                    .from(BUCKET_DESTINO)
                    .getPublicUrl(rutaDestino);

            registrosInsertados.push({
                negocio_id: negocioId,
                foto_solicitud_id: foto.id,
                url: urlPublica.publicUrl,
                descripcion: null
            });
        }

        // 5. Registrar las fotografías en la galería.
        const { data: registros, error: errorInsertar } =
            await supabaseAdmin
                .from('fotos_negocio')
                .insert(registrosInsertados)
                .select('id, negocio_id, foto_solicitud_id, url');

        if (errorInsertar) {
            throw new Error(
                'No fue posible registrar las fotografías en la galería.'
            );
        }

        return {
            total: registros.length,
            fotografias: registros,
            mensaje: 'Fotografías transferidas correctamente.'
        };

    } catch (error) {
        // 6. Limpiar los archivos nuevos si falla la operación.
        if (archivosSubidos.length > 0) {
            const { error: errorLimpieza } =
                await supabaseAdmin.storage
                    .from(BUCKET_DESTINO)
                    .remove(archivosSubidos);

            if (errorLimpieza) {
                console.error(
                    'Error al limpiar fotografías:',
                    errorLimpieza.message
                );
            }
        }

        console.error(
            'Error al transferir fotografías:',
            error.message
        );

        throw error;
    }
};

// Consultar usuarios y trabajadores registrados.
const obtenerUsuariosAdmin = async ({
    busqueda = '',
    rol = '',
    pagina = 1,
    limite = 10
} = {}) => {
    const desde = (pagina - 1) * limite;
    const hasta = desde + limite - 1;

    let consulta = supabaseAdmin
        .from('perfiles')
        .select(
            'id, nombre, email, rol, telefono, avatar_url, creado_en',
            { count: 'exact' }
        )
        .order('creado_en', { ascending: false });

    // Filtrar por rol.
    if (rol) {
        const rolesValidos = [
            'usuario',
            'trabajador',
            'administrador'
        ];

        if (!rolesValidos.includes(rol)) {
            throw new Error('El rol solicitado no es válido.');
        }

        consulta = consulta.eq('rol', rol);
    }

    // Buscar por nombre, correo o teléfono.
    if (busqueda.trim()) {
        const termino = busqueda
            .trim()
            .replace(/[,%()]/g, '')
            .slice(0, 100);

        if (termino) {
            consulta = consulta.or(
                `nombre.ilike.%${termino}%,email.ilike.%${termino}%,telefono.ilike.%${termino}%`
            );
        }
    }

    // Aplicar paginación.
    const {
        data: usuarios,
        error,
        count
    } = await consulta.range(desde, hasta);

    if (error) {
        console.error(
            'Error al consultar usuarios administrativos:',
            error.message
        );

        throw new Error('No fue posible consultar los usuarios.');
    }

    return {
        usuarios: usuarios || [],
        paginacion: {
            pagina,
            limite,
            total: count || 0,
            totalPaginas: Math.ceil((count || 0) / limite)
        }
    };
};

// Eliminar cuenta de autenticación y anonimizar el perfil.
const eliminarUsuarioAdmin = async (usuarioId, adminId) => {
    const UUID_REGEX =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!UUID_REGEX.test(usuarioId)) {
        throw new Error('El identificador del usuario no es válido.');
    }

    // 1. Evitar que el administrador se elimine a sí mismo.
    if (usuarioId === adminId) {
        throw new Error('No puedes eliminar tu propia cuenta.');
    }

    // 2. Consultar el perfil.
    const { data: usuario, error: errorUsuario } =
        await supabaseAdmin
            .from('perfiles')
            .select('id, nombre, email, rol, telefono, avatar_url, biografia')
            .eq('id', usuarioId)
            .maybeSingle();

    if (errorUsuario) {
        throw new Error('No fue posible consultar el usuario.');
    }

    if (!usuario) {
        throw new Error('El usuario no existe.');
    }

    // 3. Impedir eliminar al último administrador.
    if (usuario.rol === 'administrador') {
        const { count, error: errorAdmins } =
            await supabaseAdmin
                .from('perfiles')
                .select('id', { count: 'exact', head: true })
                .eq('rol', 'administrador');

        if (errorAdmins) {
            throw new Error(
                'No fue posible verificar los administradores registrados.'
            );
        }

        if (count <= 1) {
            throw new Error(
                'No puedes eliminar al último administrador.'
            );
        }
    }

    // 4. Comprobar que no tenga negocios registrados.
    const { count: totalNegocios, error: errorNegocios } =
        await supabaseAdmin
            .from('negocios')
            .select('id', { count: 'exact', head: true })
            .eq('propietario_id', usuarioId);

    if (errorNegocios) {
        throw new Error(
            'No fue posible verificar los negocios del usuario.'
        );
    }

    if (totalNegocios > 0) {
        throw new Error(
            `No se puede eliminar esta cuenta porque tiene ${totalNegocios} negocio(s) registrado(s). Primero debes transferir su propiedad.`
        );
    }

    // 5. Preparar datos anónimos.
    const perfilAnterior = {
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        telefono: usuario.telefono,
        avatar_url: usuario.avatar_url,
        biografia: usuario.biografia
    };

    const perfilAnonimo = {
        nombre: 'Usuario eliminado',
        email: `eliminado-${usuarioId}@anonimo.conectalocal.invalid`,
        rol: 'usuario',
        telefono: null,
        avatar_url: null,
        biografia: null
    };

    // 6. Anonimizar primero para no dejar datos personales
    // si posteriormente falla la eliminación de Auth.
    const { error: errorAnonimizar } = await supabaseAdmin
        .from('perfiles')
        .update(perfilAnonimo)
        .eq('id', usuarioId);

    if (errorAnonimizar) {
        console.error(
            'Error al anonimizar perfil:',
            errorAnonimizar.message
        );

        throw new Error('No fue posible anonimizar el perfil.');
    }

    // 7. Eliminar la cuenta de Supabase Auth.
    const { error: errorAuth } =
        await supabaseAdmin.auth.admin.deleteUser(usuarioId);

    if (errorAuth) {
        console.error(
            'Error al eliminar cuenta Auth:',
            errorAuth.message
        );

        // Intentar restaurar el perfil si Auth no pudo eliminarse.
        const { error: errorRestauracion } =
            await supabaseAdmin
                .from('perfiles')
                .update(perfilAnterior)
                .eq('id', usuarioId);

        if (errorRestauracion) {
            console.error(
                'ATENCIÓN: No fue posible restaurar el perfil:',
                errorRestauracion.message
            );

            throw new Error(
                'La cuenta no pudo eliminarse y el perfil quedó anonimizado. Se requiere revisión administrativa.'
            );
        }

        throw new Error(
            'No fue posible eliminar la cuenta de autenticación.'
        );
    }

    return {
        usuario_id: usuarioId,
        mensaje: 'Cuenta eliminada y perfil anonimizado correctamente.'
    };
};


// Consultar negocios para el panel administrativo.
const obtenerNegociosAdmin = async ({
    busqueda = '',
    visibilidad = '',
    pagina = 1,
    limite = 10
} = {}) => {
    const desde = (pagina - 1) * limite;
    const hasta = desde + limite - 1;

    let consulta = supabaseAdmin
        .from('negocios')
        .select(`
            id,
            propietario_id,
            categoria_id,
            nombre,
            descripcion,
            lat,
            lng,
            direccion,
            telefono,
            whatsapp,
            email,
            sitio_web,
            horario,
            foto_principal_url,
            creado_en,
            visible
        `, { count: 'exact' })
        .order('creado_en', { ascending: false });

    if (visibilidad === 'visibles') {
        consulta = consulta.eq('visible', true);
    } else if (visibilidad === 'ocultos') {
        consulta = consulta.eq('visible', false);
    } else if (visibilidad !== '') {
        throw new Error('El filtro de visibilidad no es válido.');
    }

    if (busqueda.trim()) {
        const termino = busqueda
            .trim()
            .replace(/[,%()]/g, '')
            .slice(0, 100);

        if (termino) {
            consulta = consulta.or(
                `nombre.ilike.%${termino}%,direccion.ilike.%${termino}%,telefono.ilike.%${termino}%,email.ilike.%${termino}%`
            );
        }
    }

    const {
        data: negocios,
        error,
        count
    } = await consulta.range(desde, hasta);

    if (error) {
        console.error(
            'Error al consultar negocios administrativos:',
            error.message
        );

        throw new Error('No fue posible consultar los negocios.');
    }

    const registros = negocios || [];

    const propietariosIds = [
        ...new Set(registros.map(n => n.propietario_id).filter(Boolean))
    ];

    const categoriasIds = [
        ...new Set(registros.map(n => n.categoria_id).filter(Boolean))
    ];

    let perfiles = [];
    let categorias = [];

    if (propietariosIds.length > 0) {
        const { data, error: errorPerfiles } = await supabaseAdmin
            .from('perfiles')
            .select('id, nombre')
            .in('id', propietariosIds);

        if (errorPerfiles) {
            throw new Error('No fue posible consultar los propietarios.');
        }

        perfiles = data || [];
    }

    if (categoriasIds.length > 0) {
        const { data, error: errorCategorias } = await supabaseAdmin
            .from('categorias')
            .select('id, nombre')
            .in('id', categoriasIds);

        if (errorCategorias) {
            throw new Error('No fue posible consultar las categorías.');
        }

        categorias = data || [];
    }

    const negociosCompletos = registros.map(negocio => ({
        ...negocio,
        propietario: perfiles.find(
            perfil => perfil.id === negocio.propietario_id
        ) || null,
        categoria: categorias.find(
            categoria => categoria.id === negocio.categoria_id
        ) || null
    }));

    const [
        { count: total },
        { count: visibles },
        { count: ocultos },
        { data: propietarios, error: errorPropietarios }
    ] = await Promise.all([
        supabaseAdmin
            .from('negocios')
            .select('id', { count: 'exact', head: true }),

        supabaseAdmin
            .from('negocios')
            .select('id', { count: 'exact', head: true })
            .eq('visible', true),

        supabaseAdmin
            .from('negocios')
            .select('id', { count: 'exact', head: true })
            .eq('visible', false),

        supabaseAdmin
            .from('negocios')
            .select('propietario_id')
    ]);

    if (errorPropietarios) {
        throw new Error('No fue posible calcular los propietarios.');
    }

    const propietariosUnicos = new Set(
        (propietarios || [])
            .map(item => item.propietario_id)
            .filter(Boolean)
    );

    return {
        negocios: negociosCompletos,
        paginacion: {
            pagina,
            limite,
            total: count || 0,
            totalPaginas: Math.ceil((count || 0) / limite)
        },
        resumen: {
            total: total || 0,
            visibles: visibles || 0,
            ocultos: ocultos || 0,
            propietarios: propietariosUnicos.size
        }
    };
};


// Cambiar únicamente la visibilidad de un negocio.
const cambiarVisibilidadNegocioAdmin = async (
    negocioId,
    visible
) => {
    const UUID_REGEX =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!UUID_REGEX.test(negocioId)) {
        throw new Error('El identificador del negocio no es válido.');
    }

    if (typeof visible !== 'boolean') {
        throw new Error('La visibilidad debe ser verdadera o falsa.');
    }

    const { data: negocio, error } = await supabaseAdmin
        .from('negocios')
        .update({ visible })
        .eq('id', negocioId)
        .select('id, nombre, visible')
        .maybeSingle();

    if (error) {
        console.error(
            'Error al cambiar visibilidad del negocio:',
            error.message
        );

        throw new Error('No fue posible cambiar la visibilidad del negocio.');
    }

    if (!negocio) {
        throw new Error('El negocio no existe.');
    }

    return negocio;
};

// ELIMINAR PERMANENTEMENTE UN NEGOCIO DESDE ADMINISTRACIÓN.
const eliminarNegocioAdmin = async (negocioId) => {
    const UUID_REGEX =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (
        typeof negocioId !== 'string' ||
        !UUID_REGEX.test(negocioId)
    ) {
        throw new Error('El identificador del negocio no es válido.');
    }

    const BUCKET = 'fotos-negocios';

    // 1. Consultar el negocio.
    const { data: negocio, error: errorNegocio } =
        await supabaseAdmin
            .from('negocios')
            .select('id, nombre, foto_principal_url')
            .eq('id', negocioId)
            .maybeSingle();

    if (errorNegocio) {
        console.error(
            'Error al consultar negocio para eliminar:',
            errorNegocio.message
        );

        throw new Error('No fue posible consultar el negocio.');
    }

    if (!negocio) {
        throw new Error('El negocio no existe.');
    }

    // 2. Consultar las fotografías de la galería.
    const { data: fotografias, error: errorFotos } =
        await supabaseAdmin
            .from('fotos_negocio')
            .select('url')
            .eq('negocio_id', negocioId);

    if (errorFotos) {
        console.error(
            'Error al consultar fotografías del negocio:',
            errorFotos.message
        );

        throw new Error(
            'No fue posible consultar las fotografías del negocio.'
        );
    }

    // 3. Obtener las rutas de Storage a partir de sus URL.
    const urls = [
        negocio.foto_principal_url,
        ...(fotografias || []).map(foto => foto.url)
    ].filter(Boolean);

    const marcador =
        `/storage/v1/object/public/${BUCKET}/`;

    const rutas = [
        ...new Set(
            urls.map(urlFoto => {
                try {
                    const url = new URL(urlFoto);
                    const posicion = url.pathname.indexOf(marcador);

                    if (posicion === -1) return null;

                    return decodeURIComponent(
                        url.pathname.substring(
                            posicion + marcador.length
                        )
                    );
                } catch {
                    return null;
                }
            }).filter(Boolean)
        )
    ];

    // 4. Eliminar el negocio.
    // Las relaciones CASCADE y SET NULL se aplican automáticamente.
    const { data: negocioEliminado, error: errorEliminar } =
        await supabaseAdmin
            .from('negocios')
            .delete()
            .eq('id', negocioId)
            .select('id, nombre')
            .maybeSingle();

    if (errorEliminar) {
        console.error(
            'Error al eliminar negocio:',
            errorEliminar.message
        );

        throw new Error(
            'No fue posible eliminar permanentemente el negocio.'
        );
    }

    if (!negocioEliminado) {
        throw new Error(
            'No se pudo confirmar la eliminación del negocio.'
        );
    }

    // 5. Limpiar fotografías físicas de Supabase Storage.
    let fotografiasEliminadas = true;

    if (rutas.length > 0) {
        const { error: errorStorage } =
            await supabaseAdmin.storage
                .from(BUCKET)
                .remove(rutas);

        if (errorStorage) {
            fotografiasEliminadas = false;

            console.error(
                'El negocio fue eliminado, pero algunas fotografías quedaron en Storage:',
                errorStorage.message
            );
        }
    }

    return {
        negocio_id: negocioEliminado.id,
        nombre: negocioEliminado.nombre,
        fotografias_eliminadas: fotografiasEliminadas,
        mensaje: fotografiasEliminadas
            ? 'El negocio y sus fotografías fueron eliminados permanentemente.'
            : 'El negocio fue eliminado, pero es necesario revisar la limpieza de fotografías en Storage.'
    };
};


// ============================================
// GESTIÓN ADMINISTRATIVA DE CATEGORÍAS
// ============================================

// Validar identificadores UUID.
const validarIdCategoria = (id) => {
    const uuidValido =
        typeof id === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

    if (!uuidValido) {
        throw new Error('El identificador de la categoría no es válido.');
    }
};

// Consultar categorías y cantidad de negocios asociados.
const obtenerCategoriasAdmin = async () => {
    const { data: categorias, error } = await supabaseAdmin
        .from('categorias')
        .select('id, nombre, icono')
        .order('nombre', { ascending: true });

    if (error) {
        console.error('Error al consultar categorías:', error.message);
        throw new Error('No fue posible consultar las categorías.');
    }

    const { data: negocios, error: errorNegocios } = await supabaseAdmin
        .from('negocios')
        .select('categoria_id');

    if (errorNegocios) {
        console.error('Error al consultar negocios por categoría:', errorNegocios.message);
        throw new Error('No fue posible consultar los negocios asociados.');
    }

    const { data: solicitudes, error: errorSolicitudes } = await supabaseAdmin
        .from('solicitudes_trabajador')
        .select('categoria_id');

    if (errorSolicitudes) {
        console.error('Error al consultar solicitudes por categoría:', errorSolicitudes.message);
        throw new Error('No fue posible consultar las solicitudes asociadas.');
    }

    const conteoNegocios = {};
    const conteoSolicitudes = {};

    (negocios || []).forEach(item => {
        if (item.categoria_id) {
            conteoNegocios[item.categoria_id] =
                (conteoNegocios[item.categoria_id] || 0) + 1;
        }
    });

    (solicitudes || []).forEach(item => {
        if (item.categoria_id) {
            conteoSolicitudes[item.categoria_id] =
                (conteoSolicitudes[item.categoria_id] || 0) + 1;
        }
    });

    return {
        categorias: (categorias || []).map(categoria => ({
            ...categoria,
            total_negocios: conteoNegocios[categoria.id] || 0,
            total_solicitudes: conteoSolicitudes[categoria.id] || 0
        })),
        resumen: {
            total: (categorias || []).length,
            negocios: (negocios || []).filter(item => item.categoria_id).length,
            solicitudes: (solicitudes || []).filter(item => item.categoria_id).length
        }
    };
};


// Crear una categoría.
const crearCategoriaAdmin = async ({ nombre, icono }) => {
    if (typeof nombre !== 'string' || !nombre.trim()) {
        throw new Error('El nombre de la categoría es obligatorio.');
    }

    const nombreLimpio = nombre.trim();

    if (nombreLimpio.length > 80) {
        throw new Error('El nombre no puede superar los 80 caracteres.');
    }

    if (icono !== undefined && icono !== null && typeof icono !== 'string') {
        throw new Error('El icono de la categoría no es válido.');
    }

    const iconoLimpio = typeof icono === 'string' ? icono.trim() : '';

    if (iconoLimpio.length > 100) {
        throw new Error('El icono no puede superar los 100 caracteres.');
    }

    const { data: existente, error: errorExistente } = await supabaseAdmin
        .from('categorias')
        .select('id')
        .ilike('nombre', nombreLimpio)
        .limit(1);

    if (errorExistente) {
        console.error('Error al validar categoría existente:', errorExistente.message);
        throw new Error('No fue posible validar el nombre de la categoría.');
    }

    if (existente?.length) {
        throw new Error('Ya existe una categoría con ese nombre.');
    }

    const { data, error } = await supabaseAdmin
        .from('categorias')
        .insert({
            nombre: nombreLimpio,
            icono: iconoLimpio || null
        })
        .select('id, nombre, icono')
        .single();

    if (error) {
        console.error('Error al crear categoría:', error.message);
        throw new Error('No fue posible crear la categoría.');
    }

    return data;
};


// Editar una categoría.
const actualizarCategoriaAdmin = async (categoriaId, { nombre, icono }) => {
    validarIdCategoria(categoriaId);

    if (typeof nombre !== 'string' || !nombre.trim()) {
        throw new Error('El nombre de la categoría es obligatorio.');
    }

    const nombreLimpio = nombre.trim();

    if (nombreLimpio.length > 80) {
        throw new Error('El nombre no puede superar los 80 caracteres.');
    }

    if (icono !== undefined && icono !== null && typeof icono !== 'string') {
        throw new Error('El icono de la categoría no es válido.');
    }

    const iconoLimpio = typeof icono === 'string' ? icono.trim() : '';

    if (iconoLimpio.length > 100) {
        throw new Error('El icono no puede superar los 100 caracteres.');
    }

    const { data: categoriaActual, error: errorConsulta } = await supabaseAdmin
        .from('categorias')
        .select('id')
        .eq('id', categoriaId)
        .maybeSingle();

    if (errorConsulta) {
        console.error('Error al consultar categoría:', errorConsulta.message);
        throw new Error('No fue posible consultar la categoría.');
    }

    if (!categoriaActual) {
        throw new Error('La categoría no existe.');
    }

    const { data: duplicada, error: errorDuplicada } = await supabaseAdmin
        .from('categorias')
        .select('id')
        .ilike('nombre', nombreLimpio)
        .neq('id', categoriaId)
        .limit(1);

    if (errorDuplicada) {
        console.error('Error al validar nombre de categoría:', errorDuplicada.message);
        throw new Error('No fue posible validar el nombre de la categoría.');
    }

    if (duplicada?.length) {
        throw new Error('Ya existe otra categoría con ese nombre.');
    }

    const { data, error } = await supabaseAdmin
        .from('categorias')
        .update({
            nombre: nombreLimpio,
            icono: iconoLimpio || null
        })
        .eq('id', categoriaId)
        .select('id, nombre, icono')
        .single();

    if (error) {
        console.error('Error al actualizar categoría:', error.message);
        throw new Error('No fue posible actualizar la categoría.');
    }

    return data;
};


// Eliminar una categoría únicamente si no tiene relaciones.
const eliminarCategoriaAdmin = async (categoriaId) => {
    validarIdCategoria(categoriaId);

    const { data: categoria, error: errorCategoria } = await supabaseAdmin
        .from('categorias')
        .select('id, nombre')
        .eq('id', categoriaId)
        .maybeSingle();

    if (errorCategoria) {
        console.error('Error al consultar categoría:', errorCategoria.message);
        throw new Error('No fue posible consultar la categoría.');
    }

    if (!categoria) {
        throw new Error('La categoría no existe.');
    }

    const { count: totalNegocios, error: errorNegocios } = await supabaseAdmin
        .from('negocios')
        .select('id', { count: 'exact', head: true })
        .eq('categoria_id', categoriaId);

    if (errorNegocios) {
        console.error('Error al comprobar negocios asociados:', errorNegocios.message);
        throw new Error('No fue posible comprobar los negocios asociados.');
    }

    const { count: totalSolicitudes, error: errorSolicitudes } = await supabaseAdmin
        .from('solicitudes_trabajador')
        .select('id', { count: 'exact', head: true })
        .eq('categoria_id', categoriaId);

    if (errorSolicitudes) {
        console.error('Error al comprobar solicitudes asociadas:', errorSolicitudes.message);
        throw new Error('No fue posible comprobar las solicitudes asociadas.');
    }

    if ((totalNegocios || 0) > 0 || (totalSolicitudes || 0) > 0) {
        const error = new Error(
            'No se puede eliminar esta categoría porque tiene negocios o solicitudes asociados.'
        );

        error.code = 'CATEGORIA_EN_USO';
        error.negocios = totalNegocios || 0;
        error.solicitudes = totalSolicitudes || 0;

        throw error;
    }

    const { error } = await supabaseAdmin
        .from('categorias')
        .delete()
        .eq('id', categoriaId);

    if (error) {
        console.error('Error al eliminar categoría:', error.message);
        throw new Error('No fue posible eliminar la categoría.');
    }

    return {
        id: categoria.id,
        nombre: categoria.nombre
    };
};


// ============================================
// MODERACIÓN DE RESEÑAS Y REPORTES
// ============================================

const validarIdModeracion = (id) => {
    if (
        typeof id !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
    ) {
        throw new Error('El identificador proporcionado no es válido.');
    }
};


// Consultar todas las reseñas para administración.
const obtenerResenasAdmin = async () => {
    const { data: resenas, error } = await supabaseAdmin
        .from('resenas')
        .select(`
            id,
            negocio_id,
            autor_id,
            estrellas,
            comentario,
            creado_en,
            actualizado_en,
            negocio:negocios (
                id,
                nombre,
                foto_principal_url,
                categoria:categorias (
                    id,
                    nombre,
                    icono
                )
            )
        `)
        .order('creado_en', { ascending: false });

    if (error) {
        console.error('Error al consultar reseñas administrativas:', error.message);
        throw new Error('No fue posible consultar las reseñas.');
    }

    const registros = resenas || [];

    if (!registros.length) {
        return {
            resenas: [],
            resumen: {
                total: 0,
                promedio: 0,
                cincoEstrellas: 0,
                unaEstrella: 0
            }
        };
    }

    const autoresIds = [
        ...new Set(registros.map(item => item.autor_id).filter(Boolean))
    ];

    const { data: perfiles, error: errorPerfiles } = await supabaseAdmin
        .from('perfiles')
        .select('id, nombre, email')
        .in('id', autoresIds);

    if (errorPerfiles) {
        console.error('Error al consultar autores de reseñas:', errorPerfiles.message);
        throw new Error('No fue posible consultar los autores de las reseñas.');
    }

    const resenasCompletas = registros.map(resena => ({
        ...resena,
        autor: (perfiles || []).find(
            perfil => perfil.id === resena.autor_id
        ) || null
    }));

    const promedio = registros.reduce(
        (total, item) => total + Number(item.estrellas || 0),
        0
    ) / registros.length;

    return {
        resenas: resenasCompletas,
        resumen: {
            total: registros.length,
            promedio: Number(promedio.toFixed(1)),
            cincoEstrellas: registros.filter(
                item => Number(item.estrellas) === 5
            ).length,
            unaEstrella: registros.filter(
                item => Number(item.estrellas) === 1
            ).length
        }
    };
};


// Consultar reportes de reseñas.
const obtenerReportesResenasAdmin = async (estado = null) => {
    const estadosValidos = [
        'pendiente',
        'aceptado',
        'rechazado'
    ];

    if (estado && !estadosValidos.includes(estado)) {
        throw new Error('El estado del reporte no es válido.');
    }

    let consulta = supabaseAdmin
        .from('reportes_resenas')
        .select(`
            id,
            resena_id,
            usuario_id,
            motivo,
            descripcion,
            estado,
            resuelto_por,
            fecha_reporte,
            fecha_resolucion,
            observaciones_admin
        `)
        .order('fecha_reporte', { ascending: false });

    if (estado) {
        consulta = consulta.eq('estado', estado);
    }

    const { data: reportes, error } = await consulta;

    if (error) {
        console.error('Error al consultar reportes:', error.message);
        throw new Error('No fue posible consultar los reportes.');
    }

    const registros = reportes || [];

    if (!registros.length) {
        return {
            reportes: [],
            resumen: {
                total: 0,
                pendientes: 0,
                aceptados: 0,
                rechazados: 0
            }
        };
    }

    const resenasIds = [
        ...new Set(registros.map(item => item.resena_id))
    ];

    const perfilesIds = [
        ...new Set([
            ...registros.map(item => item.usuario_id),
            ...registros.map(item => item.resuelto_por)
        ].filter(Boolean))
    ];

    const { data: resenas, error: errorResenas } = await supabaseAdmin
        .from('resenas')
        .select(`
            id,
            negocio_id,
            autor_id,
            estrellas,
            comentario,
            creado_en,
            negocio:negocios (
                id,
                nombre,
                foto_principal_url
            )
        `)
        .in('id', resenasIds);

    if (errorResenas) {
        console.error('Error al consultar reseñas reportadas:', errorResenas.message);
        throw new Error('No fue posible consultar las reseñas reportadas.');
    }

    const autoresIds = [
        ...new Set((resenas || []).map(item => item.autor_id).filter(Boolean))
    ];

    const todosPerfilesIds = [
        ...new Set([...perfilesIds, ...autoresIds])
    ];

    const { data: perfiles, error: errorPerfiles } = await supabaseAdmin
        .from('perfiles')
        .select('id, nombre, email')
        .in('id', todosPerfilesIds);

    if (errorPerfiles) {
        console.error('Error al consultar perfiles de reportes:', errorPerfiles.message);
        throw new Error('No fue posible consultar los usuarios relacionados.');
    }

    const reportesCompletos = registros.map(reporte => {
        const resena = (resenas || []).find(
            item => item.id === reporte.resena_id
        ) || null;

        return {
            ...reporte,
            reportante: (perfiles || []).find(
                perfil => perfil.id === reporte.usuario_id
            ) || null,
            administrador: (perfiles || []).find(
                perfil => perfil.id === reporte.resuelto_por
            ) || null,
            resena: resena ? {
                ...resena,
                autor: (perfiles || []).find(
                    perfil => perfil.id === resena.autor_id
                ) || null
            } : null
        };
    });

    return {
        reportes: reportesCompletos,
        resumen: {
            total: registros.length,
            pendientes: registros.filter(
                item => item.estado === 'pendiente'
            ).length,
            aceptados: registros.filter(
                item => item.estado === 'aceptado'
            ).length,
            rechazados: registros.filter(
                item => item.estado === 'rechazado'
            ).length
        }
    };
};


// Resolver un reporte pendiente.

const resolverReporteResenaAdmin = async (
    reporteId,
    administradorId,
    estado,
    observaciones
) => {
    validarIdModeracion(reporteId);
    validarIdModeracion(administradorId);

    if (!['aceptado', 'rechazado'].includes(estado)) {
        throw new Error('La decisión del reporte no es válida.');
    }

    if (
        typeof observaciones !== 'string' ||
        !observaciones.trim()
    ) {
        throw new Error(
            'Las observaciones administrativas son obligatorias.'
        );
    }

    if (observaciones.trim().length > 1000) {
        throw new Error(
            'Las observaciones no pueden superar los 1000 caracteres.'
        );
    }

    const { data, error } = await supabaseAdmin.rpc(
        'resolver_reporte_resena_admin',
        {
            p_reporte_id: reporteId,
            p_administrador_id: administradorId,
            p_estado: estado,
            p_observaciones: observaciones.trim()
        }
    );

    if (error) {
        console.error(
            'Error al resolver reporte de reseña:',
            error.message
        );

        throw new Error(
            error.message || 'No fue posible resolver el reporte.'
        );
    }

    return data;
};


// ============================================
// MODERACIÓN DE COMUNIDAD Y PUBLICACIONES
// ============================================

// Consultar todas las publicaciones, incluidas las ocultas.
const obtenerPublicacionesComunidadAdmin = async () => {
    const { data: publicaciones, error } = await supabaseAdmin
        .from('publicaciones')
        .select(`
            id,
            autor_id,
            categoria_id,
            negocio_id,
            titulo,
            contenido,
            tipo,
            visible,
            creado_en,
            actualizado_en
        `)
        .order('creado_en', { ascending: false });

    if (error) {
        console.error('Error al consultar publicaciones:', error.message);
        throw new Error('No fue posible consultar las publicaciones.');
    }

    const registros = publicaciones || [];

    if (!registros.length) {
        return {
            publicaciones: [],
            resumen: {
                total: 0,
                visibles: 0,
                ocultas: 0
            }
        };
    }

    const publicacionIds = registros.map(item => item.id);
    const perfilesIds = [...new Set(registros.map(item => item.autor_id))];
    const categoriasIds = [
        ...new Set(registros.map(item => item.categoria_id).filter(Boolean))
    ];

    const [
        { data: perfiles, error: errorPerfiles },
        { data: fotos, error: errorFotos },
        { data: comentarios, error: errorComentarios },
        { data: reacciones, error: errorReacciones },
        categoriasResultado
    ] = await Promise.all([
        supabaseAdmin
            .from('perfiles')
            .select('id, nombre, email, avatar_url')
            .in('id', perfilesIds),

        supabaseAdmin
            .from('fotos_publicacion')
            .select('id, publicacion_id, url, creado_en')
            .in('publicacion_id', publicacionIds)
            .order('creado_en', { ascending: true }),

        supabaseAdmin
            .from('comentarios')
            .select('id, publicacion_id, autor_id, contenido, creado_en')
            .in('publicacion_id', publicacionIds)
            .order('creado_en', { ascending: true }),

        supabaseAdmin
            .from('reacciones_publicacion')
            .select('id, publicacion_id, autor_id')
            .in('publicacion_id', publicacionIds),

        categoriasIds.length
            ? supabaseAdmin
                .from('categorias')
                .select('id, nombre, icono')
                .in('id', categoriasIds)
            : Promise.resolve({ data: [], error: null })
    ]);

    if (errorPerfiles || errorFotos || errorComentarios || errorReacciones || categoriasResultado.error) {
        console.error('Error al completar publicaciones administrativas:', {
            perfiles: errorPerfiles?.message,
            fotos: errorFotos?.message,
            comentarios: errorComentarios?.message,
            reacciones: errorReacciones?.message,
            categorias: categoriasResultado.error?.message
        });

        throw new Error('No fue posible obtener toda la información de las publicaciones.');
    }

    const listaComentarios = comentarios || [];
    const listaReacciones = reacciones || [];

    const autoresComentariosIds = [
        ...new Set(listaComentarios.map(item => item.autor_id).filter(Boolean))
    ];

    let perfilesComentarios = [];

    if (autoresComentariosIds.length) {
        const { data, error: errorAutores } = await supabaseAdmin
            .from('perfiles')
            .select('id, nombre, avatar_url')
            .in('id', autoresComentariosIds);

        if (errorAutores) {
            throw new Error('No fue posible consultar los autores de los comentarios.');
        }

        perfilesComentarios = data || [];
    }

    const perfilesMap = new Map((perfiles || []).map(item => [item.id, item]));
    const categoriasMap = new Map(
        (categoriasResultado.data || []).map(item => [item.id, item])
    );
    const perfilesComentariosMap = new Map(
        perfilesComentarios.map(item => [item.id, item])
    );

    const publicacionesCompletas = registros.map(publicacion => {
        const comentariosPublicacion = listaComentarios
            .filter(item => item.publicacion_id === publicacion.id)
            .map(comentario => ({
                ...comentario,
                autor: perfilesComentariosMap.get(comentario.autor_id) || null
            }));

        const reaccionesPublicacion = listaReacciones.filter(
            item => item.publicacion_id === publicacion.id
        );

        return {
            ...publicacion,
            autor: perfilesMap.get(publicacion.autor_id) || null,
            categoria: categoriasMap.get(publicacion.categoria_id) || null,
            fotos: (fotos || []).filter(
                item => item.publicacion_id === publicacion.id
            ),
            comentarios: comentariosPublicacion,
            total_comentarios: comentariosPublicacion.length,
            reacciones: reaccionesPublicacion,
            total_reacciones: reaccionesPublicacion.length
        };
    });

    return {
        publicaciones: publicacionesCompletas,
        resumen: {
            total: registros.length,
            visibles: registros.filter(item => item.visible === true).length,
            ocultas: registros.filter(item => item.visible === false).length
        }
    };
};


// Consultar reportes de publicaciones.
const obtenerReportesPublicacionesAdmin = async (estado = null) => {
    const estadosValidos = ['pendiente', 'revisado', 'descartado'];

    if (estado && !estadosValidos.includes(estado)) {
        throw new Error('El estado del reporte no es válido.');
    }

    let consulta = supabaseAdmin
        .from('reportes_publicaciones')
        .select(`
            id,
            publicacion_id,
            reportante_id,
            motivo,
            descripcion,
            estado,
            creado_en,
            revisado_en,
            observaciones_admin,
            revisado_por
        `)
        .order('creado_en', { ascending: false });

    if (estado) {
        consulta = consulta.eq('estado', estado);
    }

    const { data: reportes, error } = await consulta;

    if (error) {
        console.error('Error al consultar reportes de publicaciones:', error.message);
        throw new Error('No fue posible consultar los reportes de publicaciones.');
    }

    const registros = reportes || [];

    if (!registros.length) {
        return {
            reportes: [],
            resumen: {
                total: 0,
                pendientes: 0,
                revisados: 0,
                descartados: 0
            }
        };
    }

    const publicacionesIds = [...new Set(registros.map(item => item.publicacion_id))];

    const perfilesIds = [...new Set([
        ...registros.map(item => item.reportante_id),
        ...registros.map(item => item.revisado_por)
    ].filter(Boolean))];

    const { data: publicaciones, error: errorPublicaciones } = await supabaseAdmin
        .from('publicaciones')
        .select(`
            id,
            autor_id,
            titulo,
            contenido,
            tipo,
            visible,
            creado_en
        `)
        .in('id', publicacionesIds);

    if (errorPublicaciones) {
        throw new Error('No fue posible consultar las publicaciones reportadas.');
    }

    const autoresIds = [...new Set(
        (publicaciones || []).map(item => item.autor_id).filter(Boolean)
    )];

    const todosPerfilesIds = [...new Set([...perfilesIds, ...autoresIds])];

    let perfiles = [];

    if (todosPerfilesIds.length) {
        const { data, error: errorPerfiles } = await supabaseAdmin
            .from('perfiles')
            .select('id, nombre, email, avatar_url')
            .in('id', todosPerfilesIds);

        if (errorPerfiles) {
            throw new Error('No fue posible consultar los usuarios relacionados con los reportes.');
        }

        perfiles = data || [];
    }

    const perfilesMap = new Map(perfiles.map(item => [item.id, item]));

    const reportesCompletos = registros.map(reporte => {
        const publicacion = (publicaciones || []).find(
            item => item.id === reporte.publicacion_id
        ) || null;

        return {
            ...reporte,
            reportante: perfilesMap.get(reporte.reportante_id) || null,
            administrador: perfilesMap.get(reporte.revisado_por) || null,
            publicacion: publicacion ? {
                ...publicacion,
                autor: perfilesMap.get(publicacion.autor_id) || null
            } : null
        };
    });

    return {
        reportes: reportesCompletos,
        resumen: {
            total: registros.length,
            pendientes: registros.filter(item => item.estado === 'pendiente').length,
            revisados: registros.filter(item => item.estado === 'revisado').length,
            descartados: registros.filter(item => item.estado === 'descartado').length
        }
    };
};


// Resolver un reporte de publicación.
const resolverReportePublicacionAdmin = async (
    reporteId,
    administradorId,
    estado,
    observaciones
) => {
    validarIdModeracion(reporteId);
    validarIdModeracion(administradorId);

    if (!['revisado', 'descartado'].includes(estado)) {
        throw new Error('La decisión del reporte no es válida.');
    }

    if (
        typeof observaciones !== 'string' ||
        !observaciones.trim()
    ) {
        throw new Error('Las observaciones administrativas son obligatorias.');
    }

    if (observaciones.trim().length > 1000) {
        throw new Error('Las observaciones no pueden superar los 1000 caracteres.');
    }

    const { data, error } = await supabaseAdmin.rpc(
        'resolver_reporte_publicacion_admin',
        {
            p_reporte_id: reporteId,
            p_administrador_id: administradorId,
            p_estado: estado,
            p_observaciones: observaciones.trim()
        }
    );

    if (error) {
        console.error('Error al resolver reporte de publicación:', error.message);
        throw new Error(error.message || 'No fue posible resolver el reporte.');
    }

    return data;
};

// Exportar funciones del servicio.
module.exports = {
    obtenerSolicitudesAdmin,
    obtenerDetalleSolicitudAdmin,
    aprobarSolicitudAdmin,
    obtenerUsuariosAdmin,
    transferirFotosSolicitudNegocio,
    rechazarSolicitudAdmin,
    eliminarUsuarioAdmin,
    obtenerNegociosAdmin,
    cambiarVisibilidadNegocioAdmin,
    eliminarNegocioAdmin,
    obtenerCategoriasAdmin,
    crearCategoriaAdmin,
    actualizarCategoriaAdmin,
    eliminarCategoriaAdmin,
    obtenerResenasAdmin,
    obtenerReportesResenasAdmin,
    resolverReporteResenaAdmin,
    obtenerPublicacionesComunidadAdmin,
    obtenerReportesPublicacionesAdmin,
    resolverReportePublicacionAdmin
};
