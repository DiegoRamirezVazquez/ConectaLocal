
const crypto = require('crypto');

const supabaseAdmin = require('../config/supabaseAdmin');

const BUCKET = 'fotos-negocios';

const TIPOS_PERMITIDOS = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
};

// CAMPOS QUE SE DEVOLVERÁN AL TRABAJADOR.
const CAMPOS_NEGOCIO = `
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
    solicitud_id,
    categoria:categorias (
        id,
        nombre,
        icono
    )
`;

// CONSULTAR LOS NEGOCIOS DEL TRABAJADOR AUTENTICADO.
const obtenerNegociosPropios = async (perfilId) => {
    const { data, error } = await supabaseAdmin
        .from('negocios')
        .select(CAMPOS_NEGOCIO)
        .eq('propietario_id', perfilId)
        .order('creado_en', { ascending: false });

    if (error) {
        console.error(
            'Error al consultar negocios del trabajador:',
            error.message
        );

        throw new Error(
            'No fue posible consultar tus negocios.'
        );
    }

    return data || [];
};


// CONSULTAR EL PERFIL PÚBLICO DE UN NEGOCIO.
const obtenerNegocioPublico = async (negocioId) => {
    const { data, error } = await supabaseAdmin
        .from('negocios')
        .select(`
            id,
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
            categoria:categorias (
                id,
                nombre,
                icono
            )
        `)
        .eq('id', negocioId)
        .maybeSingle();

    if (error) {
        console.error(
            'Error al consultar perfil público del negocio:',
            error.message
        );

        throw new Error(
            'No fue posible consultar el perfil del negocio.'
        );
    }

    return data;
};


// CONSULTAR TODOS LOS NEGOCIOS DISPONIBLES PARA EL DIRECTORIO PÚBLICO.
const obtenerNegociosPublicos = async () => {
    const { data, error } = await supabaseAdmin
        .from('negocios')
        .select(`
            id,
            nombre,
            descripcion,
            categoria_id,
            lat,
            lng,
            direccion,
            foto_principal_url,
            creado_en,
            categoria:categorias (
                id,
                nombre,
                icono
            )
        `)
        .order('creado_en', { ascending: false });

    if (error) {
        console.error(
            'Error al consultar directorio público:',
            error.message
        );

        throw new Error(
            'No fue posible consultar los negocios disponibles.'
        );
    }

    return data || [];
};




// OBTENER LA RUTA DE UNA FOTOGRAFÍA PÚBLICA DEL BUCKET.
const obtenerRutaFotoAnterior = (urlFoto) => {
    if (!urlFoto) return null;

    try {
        const url = new URL(urlFoto);

        const marcador = `/storage/v1/object/public/${BUCKET}/`;

        const posicion = url.pathname.indexOf(marcador);

        if (posicion === -1) return null;

        return decodeURIComponent(
            url.pathname.substring(posicion + marcador.length)
        );

    } catch (error) {
        return null;
    }
};

// ELIMINAR UNA FOTOGRAFÍA ANTERIOR.
const eliminarFotoAnterior = async (ruta) => {
    if (!ruta) return;

    const { error } = await supabaseAdmin.storage
        .from(BUCKET)
        .remove([ruta]);

    if (error) {
        console.error(
            'No fue posible eliminar la fotografía anterior:',
            error.message
        );
    }
};

// ACTUALIZAR LA FOTOGRAFÍA PRINCIPAL DE UN NEGOCIO.
const actualizarFotoPrincipalNegocio = async (
    negocioId,
    perfilId,
    archivo
) => {
    if (!negocioId || !perfilId) {
        throw new Error('Faltan datos para actualizar la fotografía.');
    }

    if (!archivo || !archivo.buffer || !Buffer.isBuffer(archivo.buffer)) {
        throw new Error('No se recibió una fotografía válida.');
    }

    if (archivo.size > 5 * 1024 * 1024) {
        throw new Error('La fotografía debe pesar máximo 5 MB.');
    }

    // Validar el contenido real de la imagen.
    const { fileTypeFromBuffer } = await import('file-type');

    const tipoReal = await fileTypeFromBuffer(archivo.buffer);

    if (!tipoReal || !TIPOS_PERMITIDOS[tipoReal.mime]) {
        throw new Error(
            'Solo se permiten fotografías JPG, PNG y WEBP.'
        );
    }

    const extension = TIPOS_PERMITIDOS[tipoReal.mime];

    // Verificar que el negocio pertenezca al trabajador.
    const { data: negocio, error: errorConsulta } = await supabaseAdmin
        .from('negocios')
        .select('id, foto_principal_url')
        .eq('id', negocioId)
        .eq('propietario_id', perfilId)
        .maybeSingle();

    if (errorConsulta) {
        console.error(
            'Error al verificar el negocio:',
            errorConsulta.message
        );

        throw new Error(
            'No fue posible verificar el negocio.'
        );
    }

    if (!negocio) {
        const error = new Error(
            'El negocio no existe o no te pertenece.'
        );

        error.codigo = 'NEGOCIO_NO_ENCONTRADO';

        throw error;
    }

    const rutaAnterior = obtenerRutaFotoAnterior(
        negocio.foto_principal_url
    );

    // Generar una ruta única para la nueva fotografía.
    const nombreUnico = crypto.randomUUID();

    const rutaNueva = `${negocioId}/${nombreUnico}.${extension}`;

    // Subir la fotografía a Supabase Storage.
    const { error: errorSubida } = await supabaseAdmin.storage
        .from(BUCKET)
        .upload(rutaNueva, archivo.buffer, {
            contentType: tipoReal.mime,
            upsert: false
        });

    if (errorSubida) {
        console.error(
            'Error al subir fotografía del negocio:',
            errorSubida.message
        );

        throw new Error(
            'No fue posible subir la fotografía.'
        );
    }

    // Obtener la URL pública.
    const { data: urlPublica } = supabaseAdmin.storage
        .from(BUCKET)
        .getPublicUrl(rutaNueva);

    const fotoPrincipalUrl = urlPublica.publicUrl;

    // Guardar la URL en la tabla negocios.
    const { data: negocioActualizado, error: errorActualizacion } =
        await supabaseAdmin
            .from('negocios')
            .update({
                foto_principal_url: fotoPrincipalUrl
            })
            .eq('id', negocioId)
            .eq('propietario_id', perfilId)
            .select('id, foto_principal_url')
            .maybeSingle();

    if (errorActualizacion || !negocioActualizado) {
        // Si falla la actualización, eliminar la nueva fotografía.
        await supabaseAdmin.storage
            .from(BUCKET)
            .remove([rutaNueva]);

        console.error(
            'Error al actualizar fotografía en negocios:',
            errorActualizacion?.message
        );

        throw new Error(
            'No fue posible guardar la fotografía del negocio.'
        );
    }

    // Eliminar la fotografía anterior después de actualizar la nueva.
    if (rutaAnterior && rutaAnterior !== rutaNueva) {
        await eliminarFotoAnterior(rutaAnterior);
    }

    return negocioActualizado;
};


// ACTUALIZAR LOS DATOS GENERALES DE UN NEGOCIO.
const actualizarDatosNegocio = async (negocioId, perfilId, datos) => {
    if (!negocioId || !perfilId) {
        throw new Error('Faltan datos para actualizar el negocio.');
    }

    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
        throw new Error('Los datos enviados no son válidos.');
    }

    // Solo se permite modificar estos campos.
    const camposTexto = [
        'nombre',
        'descripcion',
        'direccion',
        'telefono',
        'whatsapp',
        'email',
        'sitio_web',
        'horario'
    ];

    const camposPermitidos = [
        ...camposTexto,
        'lat',
        'lng'
    ];

    const datosActualizados = {};

    // Validar y preparar los campos de texto.
    camposTexto.forEach((campo) => {
        if (Object.prototype.hasOwnProperty.call(datos, campo)) {
            const valor = datos[campo];

            if (
                valor !== null &&
                typeof valor !== 'string'
            ) {
                throw new Error(`El campo ${campo} debe ser texto.`);
            }

            datosActualizados[campo] =
                typeof valor === 'string'
                    ? valor.trim() || null
                    : null;
        }
    });

    // El nombre no puede quedar vacío.
    if (
        Object.prototype.hasOwnProperty.call(datosActualizados, 'nombre') &&
        !datosActualizados.nombre
    ) {
        throw new Error('El nombre del negocio es obligatorio.');
    }

    // Validar las coordenadas.
    ['lat', 'lng'].forEach((campo) => {
        if (Object.prototype.hasOwnProperty.call(datos, campo)) {
            const valor = datos[campo];

            if (valor === null || valor === '') {
                datosActualizados[campo] = null;
                return;
            }

            const numero = Number(valor);

            if (!Number.isFinite(numero)) {
                throw new Error(`La coordenada ${campo} no es válida.`);
            }

            if (campo === 'lat' && (numero < -90 || numero > 90)) {
                throw new Error('La latitud debe estar entre -90 y 90.');
            }

            if (campo === 'lng' && (numero < -180 || numero > 180)) {
                throw new Error('La longitud debe estar entre -180 y 180.');
            }

            datosActualizados[campo] = numero;
        }
    });

    // Rechazar campos que no están autorizados.
    const camposRecibidos = Object.keys(datos);

    const campoNoPermitido = camposRecibidos.find(
        (campo) => !camposPermitidos.includes(campo)
    );

    if (campoNoPermitido) {
        throw new Error(`No está permitido modificar el campo ${campoNoPermitido}.`);
    }

    if (Object.keys(datosActualizados).length === 0) {
        throw new Error('No se recibieron datos para actualizar.');
    }

    // Verificar que el negocio pertenezca al trabajador.
    const { data: negocioExistente, error: errorConsulta } =
        await supabaseAdmin
            .from('negocios')
            .select('id')
            .eq('id', negocioId)
            .eq('propietario_id', perfilId)
            .maybeSingle();

    if (errorConsulta) {
        console.error(
            'Error al verificar el negocio:',
            errorConsulta.message
        );

        throw new Error('No fue posible verificar el negocio.');
    }

    if (!negocioExistente) {
        const error = new Error(
            'El negocio no existe o no te pertenece.'
        );

        error.codigo = 'NEGOCIO_NO_ENCONTRADO';
        throw error;
    }

    // Actualizar únicamente los campos permitidos.
    const { data: negocioActualizado, error: errorActualizacion } =
        await supabaseAdmin
            .from('negocios')
            .update(datosActualizados)
            .eq('id', negocioId)
            .eq('propietario_id', perfilId)
            .select(CAMPOS_NEGOCIO)
            .maybeSingle();

    if (errorActualizacion || !negocioActualizado) {
        console.error(
            'Error al actualizar los datos del negocio:',
            errorActualizacion?.message
        );

        throw new Error('No fue posible guardar los cambios del negocio.');
    }

    return negocioActualizado;
};


module.exports = {
    obtenerNegociosPropios,
    obtenerNegocioPublico,
    obtenerNegociosPublicos,
    actualizarFotoPrincipalNegocio,
    actualizarDatosNegocio
};
