
const supabaseAdmin = require('../config/supabaseAdmin');

// CONSULTAR TODAS LAS RESEÑAS VISIBLES DE UN NEGOCIO.
const obtenerResenasNegocio = async (negocioId) => {
    const { data: negocio, error: errorNegocio } =
        await supabaseAdmin
            .from('negocios')
            .select('id')
            .eq('id', negocioId)
            .maybeSingle();

    if (errorNegocio) {
        console.error('Error al verificar negocio:', errorNegocio.message);
        throw new Error('No fue posible consultar el negocio.');
    }

    if (!negocio) {
        const error = new Error('El negocio no existe.');
        error.codigo = 'NEGOCIO_NO_ENCONTRADO';
        throw error;
    }

    const { data, error } = await supabaseAdmin
        .from('resenas')
        .select(`
            id,
            negocio_id,
            estrellas,
            comentario,
            creado_en,
            actualizado_en
        `)
        .eq('negocio_id', negocioId)
        .eq('visible', true)
        .order('creado_en', { ascending: false });

    if (error) {
        console.error('Error al consultar reseñas:', error.message);
        throw new Error('No fue posible consultar las reseñas.');
    }

    return data || [];
};


// CONSULTAR EL MURO GENERAL DE RESEÑAS VISIBLES.
const obtenerMuroResenas = async () => {
    const { data, error } = await supabaseAdmin
        .from('resenas')
        .select(`
            id,
            negocio_id,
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
        .eq('visible', true)
        .order('creado_en', { ascending: false });

    if (error) {
        console.error(
            'Error al consultar el muro de reseñas:',
            error.message
        );

        throw new Error(
            'No fue posible consultar las reseñas de la comunidad.'
        );
    }

    return (data || []).filter(
        (resena) => resena.negocio !== null
    );
};


// CONSULTAR LAS TRES RESEÑAS DESTACADAS Y EL PROMEDIO.
const obtenerResenasDestacadas = async (negocioId) => {
    const resenas = await obtenerResenasNegocio(negocioId);

    const resenaCincoEstrellas =
        resenas.find(resena => resena.estrellas === 5) || null;

    const resenaIntermedia =
        resenas.find(resena =>
            resena.estrellas >= 2 && resena.estrellas <= 4
        ) || null;

    const resenaUnaEstrella =
        resenas.find(resena => resena.estrellas === 1) || null;

    const promedio = resenas.length
        ? Number((
            resenas.reduce(
                (total, resena) => total + resena.estrellas,
                0
            ) / resenas.length
        ).toFixed(1))
        : 0;

    return {
        total: resenas.length,
        promedio,
        destacadas: {
            cinco_estrellas: resenaCincoEstrellas,
            intermedia: resenaIntermedia,
            una_estrella: resenaUnaEstrella
        }
    };
};


// VERIFICAR QUE EL NEGOCIO EXISTA.
const verificarNegocio = async (negocioId) => {
    const { data, error } = await supabaseAdmin
        .from('negocios')
        .select('id, propietario_id')
        .eq('id', negocioId)
        .maybeSingle();

    if (error) {
        console.error('Error al verificar negocio:', error.message);
        throw new Error('No fue posible verificar el negocio.');
    }

    if (!data) {
        const errorNegocio = new Error('El negocio no existe.');
        errorNegocio.codigo = 'NEGOCIO_NO_ENCONTRADO';
        throw errorNegocio;
    }

    return data;
};


// VALIDAR QUE EL USUARIO PUEDA PUBLICAR RESEÑAS.
const verificarPermisoResena = async (negocioId, perfilId) => {
    const negocio = await verificarNegocio(negocioId);

    if (negocio.propietario_id === perfilId) {
        const error = new Error(
            'No puedes publicar una reseña en tu propio negocio.'
        );

        error.codigo = 'PROPIETARIO_NO_PUEDE_RESENAR';
        throw error;
    }

    const { data: perfil, error } = await supabaseAdmin
        .from('perfiles')
        .select('id, rol')
        .eq('id', perfilId)
        .maybeSingle();

    if (error) {
        console.error('Error al verificar perfil:', error.message);
        throw new Error('No fue posible verificar tu perfil.');
    }

    if (!perfil || perfil.rol !== 'usuario') {
        const errorRol = new Error(
            'Solo los usuarios pueden publicar reseñas.'
        );

        errorRol.codigo = 'ROL_NO_AUTORIZADO';
        throw errorRol;
    }

    return negocio;
};


// CREAR UNA RESEÑA.
const crearResena = async (
    negocioId,
    perfilId,
    estrellas,
    comentario
) => {
    await verificarPermisoResena(negocioId, perfilId);

    const { data: existente, error: errorExistente } =
        await supabaseAdmin
            .from('resenas')
            .select('id')
            .eq('negocio_id', negocioId)
            .eq('autor_id', perfilId)
            .maybeSingle();

    if (errorExistente) {
        console.error(
            'Error al verificar reseña:',
            errorExistente.message
        );

        throw new Error('No fue posible verificar tu reseña.');
    }

    if (existente) {
        const error = new Error(
            'Ya has publicado una reseña para este negocio.'
        );

        error.codigo = 'RESENA_DUPLICADA';
        throw error;
    }

    const { data, error } = await supabaseAdmin
        .from('resenas')
        .insert({
            negocio_id: negocioId,
            autor_id: perfilId,
            estrellas,
            comentario
        })
        .select(`
            id,
            negocio_id,
            estrellas,
            comentario,
            creado_en,
            actualizado_en
        `)
        .single();

    if (error) {
        console.error('Error al crear reseña:', error.message);

        if (error.code === '23505') {
            const duplicada = new Error(
                'Ya has publicado una reseña para este negocio.'
            );

            duplicada.codigo = 'RESENA_DUPLICADA';
            throw duplicada;
        }

        throw new Error('No fue posible publicar la reseña.');
    }

    return data;
};


// ACTUALIZAR UNA RESEÑA PROPIA VISIBLE.
const actualizarResena = async (
    resenaId,
    perfilId,
    estrellas,
    comentario
) => {
    const { data, error } = await supabaseAdmin
        .from('resenas')
        .update({
            estrellas,
            comentario,
            actualizado_en: new Date().toISOString()
        })
        .eq('id', resenaId)
        .eq('autor_id', perfilId)
        .eq('visible', true)
        .select(`
            id,
            negocio_id,
            estrellas,
            comentario,
            creado_en,
            actualizado_en
        `)
        .maybeSingle();

    if (error) {
        console.error('Error al actualizar reseña:', error.message);
        throw new Error('No fue posible actualizar la reseña.');
    }

    if (!data) {
        const errorResena = new Error(
            'La reseña no existe, no está visible o no te pertenece.'
        );

        errorResena.codigo = 'RESENA_NO_ENCONTRADA';
        throw errorResena;
    }

    return data;
};


// ELIMINAR UNA RESEÑA PROPIA.
const eliminarResena = async (resenaId, perfilId) => {
    // No permitir eliminar reseñas que tengan reportes pendientes.
    const { data: reportesPendientes, error: errorReportes } =
        await supabaseAdmin
            .from('reportes_resenas')
            .select('id')
            .eq('resena_id', resenaId)
            .eq('estado', 'pendiente')
            .limit(1);

    if (errorReportes) {
        console.error(
            'Error al verificar reportes pendientes:',
            errorReportes.message
        );

        throw new Error('No fue posible verificar los reportes de la reseña.');
    }

    if (reportesPendientes && reportesPendientes.length > 0) {
        const error = new Error(
            'No puedes eliminar esta reseña porque tiene un reporte pendiente de revisión.'
        );

        error.codigo = 'RESENA_CON_REPORTE_PENDIENTE';
        throw error;
    }

    const { data, error } = await supabaseAdmin
        .from('resenas')
        .delete()
        .eq('id', resenaId)
        .eq('autor_id', perfilId)
        .select('id, negocio_id')
        .maybeSingle();

    if (error) {
        console.error('Error al eliminar reseña:', error.message);
        throw new Error('No fue posible eliminar la reseña.');
    }

    if (!data) {
        const errorResena = new Error(
            'La reseña no existe o no te pertenece.'
        );

        errorResena.codigo = 'RESENA_NO_ENCONTRADA';
        throw errorResena;
    }

    return data;
};


// CONSULTAR LA RESEÑA VISIBLE DEL USUARIO EN UN NEGOCIO.
const obtenerResenaPropia = async (negocioId, perfilId) => {
    const { data, error } = await supabaseAdmin
        .from('resenas')
        .select(`
            id,
            negocio_id,
            estrellas,
            comentario,
            creado_en,
            actualizado_en
        `)
        .eq('negocio_id', negocioId)
        .eq('autor_id', perfilId)
        .eq('visible', true)
        .maybeSingle();

    if (error) {
        console.error(
            'Error al consultar reseña propia:',
            error.message
        );

        throw new Error('No fue posible consultar tu reseña.');
    }

    return data;
};


// CREAR UN REPORTE DE RESEÑA.
const crearReporteResena = async (
    resenaId,
    perfilId,
    motivo,
    descripcion
) => {
    const { data: resena, error: errorResena } =
        await supabaseAdmin
            .from('resenas')
            .select('id, visible')
            .eq('id', resenaId)
            .eq('visible', true)
            .maybeSingle();

    if (errorResena) {
        console.error(
            'Error al verificar reseña reportada:',
            errorResena.message
        );

        throw new Error('No fue posible verificar la reseña.');
    }

    if (!resena) {
        const error = new Error(
            'La reseña no existe o ya no está disponible para reportarse.'
        );

        error.codigo = 'RESENA_NO_DISPONIBLE';
        throw error;
    }

    const { data, error } = await supabaseAdmin
        .from('reportes_resenas')
        .insert({
            resena_id: resenaId,
            usuario_id: perfilId,
            motivo,
            descripcion,
            estado: 'pendiente'
        })
        .select(`
            id,
            resena_id,
            usuario_id,
            motivo,
            descripcion,
            estado,
            fecha_reporte
        `)
        .single();

    if (error) {
        console.error(
            'Error al crear reporte de reseña:',
            error.message
        );

        if (error.code === '23505') {
            const errorDuplicado = new Error(
                'Ya has reportado esta reseña anteriormente.'
            );

            errorDuplicado.codigo = 'REPORTE_DUPLICADO';
            throw errorDuplicado;
        }

        throw new Error('No fue posible registrar el reporte.');
    }

    return data;
};


// CONSULTAR RESUMEN DE RESEÑAS DE TODOS LOS NEGOCIOS DEL TRABAJADOR.
const obtenerResumenResenasTrabajador = async (perfilId) => {
    const { data: negocios, error: errorNegocios } =
        await supabaseAdmin
            .from('negocios')
            .select('id, nombre, foto_principal_url')
            .eq('propietario_id', perfilId)
            .order('creado_en', { ascending: false });

    if (errorNegocios) {
        console.error(
            'Error al consultar negocios del trabajador:',
            errorNegocios.message
        );

        throw new Error('No fue posible consultar tus negocios.');
    }

    const listaNegocios = negocios || [];

    if (listaNegocios.length === 0) {
        return [];
    }

    const negociosIds = listaNegocios.map(
        negocio => negocio.id
    );

    const { data: resenas, error: errorResenas } =
        await supabaseAdmin
            .from('resenas')
            .select('negocio_id, estrellas')
            .in('negocio_id', negociosIds)
            .eq('visible', true);

    if (errorResenas) {
        console.error(
            'Error al consultar reseñas del trabajador:',
            errorResenas.message
        );

        throw new Error('No fue posible consultar las reseñas.');
    }

    const listaResenas = resenas || [];

    return listaNegocios.map(negocio => {
        const resenasNegocio = listaResenas.filter(
            resena => resena.negocio_id === negocio.id
        );

        const total = resenasNegocio.length;

        const promedio = total
            ? Number((
                resenasNegocio.reduce(
                    (suma, resena) => suma + resena.estrellas,
                    0
                ) / total
            ).toFixed(1))
            : 0;

        const cincoEstrellas = resenasNegocio.filter(
            resena => resena.estrellas === 5
        ).length;

        const dosACuatroEstrellas = resenasNegocio.filter(
            resena =>
                resena.estrellas >= 2 &&
                resena.estrellas <= 4
        ).length;

        const unaEstrella = resenasNegocio.filter(
            resena => resena.estrellas === 1
        ).length;

        return {
            id: negocio.id,
            nombre: negocio.nombre,
            foto_principal_url: negocio.foto_principal_url,
            calificacion_promedio: promedio,
            total_resenas: total,
            resenas_5_estrellas: cincoEstrellas,
            resenas_2_4_estrellas: dosACuatroEstrellas,
            resenas_1_estrella: unaEstrella
        };
    });
};


module.exports = {
    obtenerResenasNegocio,
    obtenerMuroResenas,
    obtenerResenasDestacadas,
    crearResena,
    actualizarResena,
    eliminarResena,
    obtenerResenaPropia,
    crearReporteResena,
    obtenerResumenResenasTrabajador
};
