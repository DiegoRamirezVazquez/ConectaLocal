
const supabaseAdmin = require('../config/supabaseAdmin');

// ======================================================
// VERIFICACIONES DE ROLES Y PERMISOS
// ======================================================

// Verificar que el usuario autenticado sea trabajador.
const verificarTrabajador = async (trabajadorId) => {
    const { data, error } = await supabaseAdmin
        .from('perfiles')
        .select('id, rol')
        .eq('id', trabajadorId)
        .single();

    if (error || !data) {
        throw new Error('No se pudo verificar el perfil del trabajador.');
    }

    if (data.rol !== 'trabajador') {
        throw new Error('No tienes permisos para acceder a la mensajería.');
    }

    return data;
};

// Verificar que la conversación pertenezca a un negocio del trabajador.
const obtenerConversacionPropia = async (conversacionId, trabajadorId) => {
    await verificarTrabajador(trabajadorId);

    const { data: conversacion, error } = await supabaseAdmin
        .from('conversaciones')
        .select('id, negocio_id, usuario_id, actualizado_en')
        .eq('id', conversacionId)
        .maybeSingle();

    if (error) {
        throw new Error('Error al consultar la conversación.');
    }

    if (!conversacion) {
        throw new Error('La conversación no existe.');
    }

    const { data: negocio, error: errorNegocio } = await supabaseAdmin
        .from('negocios')
        .select('id, nombre')
        .eq('id', conversacion.negocio_id)
        .eq('propietario_id', trabajadorId)
        .maybeSingle();

    if (errorNegocio) {
        throw new Error('Error al verificar el negocio.');
    }

    if (!negocio) {
        throw new Error('No tienes acceso a esta conversación.');
    }

    return { conversacion, negocio };
};

// Verificar que el usuario autenticado tenga el rol de usuario.
const verificarUsuario = async (usuarioId) => {
    const { data, error } = await supabaseAdmin
        .from('perfiles')
        .select('id, rol')
        .eq('id', usuarioId)
        .single();

    if (error || !data) {
        throw new Error('No se pudo verificar el perfil del usuario.');
    }

    if (data.rol !== 'usuario') {
        throw new Error('No tienes permisos para acceder a la mensajería.');
    }

    return data;
};

// Verificar que la conversación pertenezca al usuario.
const obtenerConversacionUsuario = async (conversacionId, usuarioId) => {
    await verificarUsuario(usuarioId);

    const { data: conversacion, error } = await supabaseAdmin
        .from('conversaciones')
        .select('id, negocio_id, usuario_id, actualizado_en')
        .eq('id', conversacionId)
        .eq('usuario_id', usuarioId)
        .maybeSingle();

    if (error) {
        throw new Error('Error al consultar la conversación.');
    }

    if (!conversacion) {
        throw new Error('La conversación no existe o no tienes acceso.');
    }

    const { data: negocio, error: errorNegocio } = await supabaseAdmin
        .from('negocios')
        .select('id, nombre, propietario_id')
        .eq('id', conversacion.negocio_id)
        .maybeSingle();

    if (errorNegocio) {
        throw new Error('Error al consultar el negocio.');
    }

    if (!negocio) {
        throw new Error('El negocio de esta conversación no existe.');
    }

    return { conversacion, negocio };
};


// ======================================================
// RESUMEN OPTIMIZADO DE MENSAJES
// ======================================================

// Obtiene el último mensaje y la cantidad de mensajes no leídos
// mediante la función SQL de Supabase.
const obtenerResumenMensajes = async (conversacionIds, usuarioId) => {
    if (!conversacionIds || conversacionIds.length === 0) {
        return {
            ultimoMensajeMap: new Map(),
            mensajesNoLeidosMap: new Map()
        };
    }

    const { data, error } = await supabaseAdmin.rpc(
        'obtener_resumen_mensajes',
        {
            p_conversacion_ids: conversacionIds,
            p_usuario_id: usuarioId
        }
    );

    if (error) {
        console.error('Error al consultar resumen de mensajes:', error);
        throw new Error('No se pudo consultar el resumen de mensajes.');
    }

    const ultimoMensajeMap = new Map();
    const mensajesNoLeidosMap = new Map();

    (data || []).forEach(resumen => {
        ultimoMensajeMap.set(
            resumen.conversacion_id,
            resumen.ultimo_mensaje || null
        );

        mensajesNoLeidosMap.set(
            resumen.conversacion_id,
            Number(resumen.mensajes_no_leidos) || 0
        );
    });

    return {
        ultimoMensajeMap,
        mensajesNoLeidosMap
    };
};


// ======================================================
// CONVERSACIONES DEL TRABAJADOR
// ======================================================

const obtenerConversacionesTrabajador = async (trabajadorId) => {
    await verificarTrabajador(trabajadorId);

    const { data: negocios, error: errorNegocios } = await supabaseAdmin
        .from('negocios')
        .select('id, nombre, creado_en')
        .eq('propietario_id', trabajadorId)
        .order('creado_en', { ascending: false });

    if (errorNegocios) {
        throw new Error('No se pudieron consultar tus negocios.');
    }

    if (!negocios || negocios.length === 0) {
        return [];
    }

    const negocioIds = negocios.map(negocio => negocio.id);

    const { data: conversaciones, error: errorConversaciones } =
        await supabaseAdmin
            .from('conversaciones')
            .select('id, negocio_id, usuario_id, actualizado_en')
            .in('negocio_id', negocioIds)
            .order('actualizado_en', { ascending: false });

    if (errorConversaciones) {
        throw new Error('No se pudieron consultar las conversaciones.');
    }

    const listaConversaciones = conversaciones || [];

    if (listaConversaciones.length === 0) {
        return negocios.map(negocio => ({
            id: negocio.id,
            nombre: negocio.nombre,
            conversaciones: []
        }));
    }

    const usuarioIds = [
        ...new Set(listaConversaciones.map(c => c.usuario_id))
    ];

    const conversacionIds = listaConversaciones.map(c => c.id);

    const { data: perfiles, error: errorPerfiles } = await supabaseAdmin
        .from('perfiles')
        .select('id, nombre, avatar_url')
        .in('id', usuarioIds);

    if (errorPerfiles) {
        throw new Error('No se pudieron consultar los perfiles.');
    }

    // Consultar resumen optimizado en Supabase.
    const {
        ultimoMensajeMap,
        mensajesNoLeidosMap
    } = await obtenerResumenMensajes(conversacionIds, trabajadorId);

    const perfilesMap = new Map(
        (perfiles || []).map(perfil => [perfil.id, perfil])
    );

    const negociosConActividad = negocios.map(negocio => {
        const conversacionesNegocio = listaConversaciones
            .filter(c => c.negocio_id === negocio.id)
            .map(conversacion => ({
                id: conversacion.id,
                usuario: perfilesMap.get(conversacion.usuario_id) || null,
                actualizado_en: conversacion.actualizado_en,
                ultimo_mensaje:
                    ultimoMensajeMap.get(conversacion.id) || null,
                mensajes_no_leidos:
                    mensajesNoLeidosMap.get(conversacion.id) || 0
            }));

        // Obtener la actividad más reciente de todas las conversaciones
        // pertenecientes a este negocio.
        const ultimaActividad = conversacionesNegocio.reduce(
            (fechaMasReciente, conversacion) => {
                const fechaMensaje = Date.parse(
                    conversacion.ultimo_mensaje?.creado_en || ''
                ) || 0;

                const fechaActualizacion = Date.parse(
                    conversacion.actualizado_en || ''
                ) || 0;

                return Math.max(
                    fechaMasReciente,
                    fechaMensaje,
                    fechaActualizacion
                );
            },
            Date.parse(negocio.creado_en || '') || 0
        );

        return {
            id: negocio.id,
            nombre: negocio.nombre,
            conversaciones: conversacionesNegocio,
            ultima_actividad: ultimaActividad
        };
    });

    // Los negocios con actividad más reciente aparecen primero.
    return negociosConActividad
        .sort((a, b) => b.ultima_actividad - a.ultima_actividad)
        .map(({ ultima_actividad, ...negocio }) => negocio);
};


// ======================================================
// HISTORIAL DE MENSAJES DEL TRABAJADOR
// ======================================================

const obtenerMensajesConversacion = async (
    conversacionId,
    trabajadorId,
    antesDe = null
) => {
    const { conversacion, negocio } = await obtenerConversacionPropia(
        conversacionId,
        trabajadorId
    );

    let consulta = supabaseAdmin
        .from('mensajes')
        .select('id, conversacion_id, remitente_id, contenido, leido, creado_en')
        .eq('conversacion_id', conversacion.id)
        .order('creado_en', { ascending: false })
        .limit(51);

    if (antesDe) {
        consulta = consulta.lt('creado_en', antesDe);
    }

    const { data: resultados, error } = await consulta;

    if (error) {
        throw new Error('No se pudo consultar el historial de mensajes.');
    }

    const hayMas = (resultados || []).length > 50;
    const mensajes = (resultados || []).slice(0, 50).reverse();

    const remitenteIds = [
        ...new Set(mensajes.map(m => m.remitente_id))
    ];

    let perfiles = [];

    if (remitenteIds.length > 0) {
        const { data, error: errorPerfiles } = await supabaseAdmin
            .from('perfiles')
            .select('id, nombre, avatar_url')
            .in('id', remitenteIds);

        if (errorPerfiles) {
            throw new Error('No se pudieron consultar los remitentes.');
        }

        perfiles = data || [];
    }

    const perfilesMap = new Map(
        perfiles.map(p => [p.id, p])
    );

    return {
        conversacion: {
            id: conversacion.id,
            usuario_id: conversacion.usuario_id,
            negocio
        },
        mensajes: mensajes.map(mensaje => ({
            ...mensaje,
            remitente: perfilesMap.get(mensaje.remitente_id) || null,
            es_propio: mensaje.remitente_id === trabajadorId
        })),
        hayMas,
        siguienteCursor: hayMas ? mensajes[0]?.creado_en : null
    };
};


// ======================================================
// ENVIAR MENSAJES COMO TRABAJADOR
// ======================================================

const enviarMensajeTrabajador = async (
    conversacionId,
    trabajadorId,
    contenido
) => {
    const texto = typeof contenido === 'string'
        ? contenido.trim()
        : '';

    if (!texto) {
        throw new Error('El mensaje no puede estar vacío.');
    }

    if (texto.length > 2000) {
        throw new Error('El mensaje no puede superar los 2000 caracteres.');
    }

    const { conversacion } = await obtenerConversacionPropia(
        conversacionId,
        trabajadorId
    );

    const { data: mensaje, error } = await supabaseAdmin
        .from('mensajes')
        .insert({
            conversacion_id: conversacion.id,
            remitente_id: trabajadorId,
            contenido: texto
        })
        .select('id, conversacion_id, remitente_id, contenido, leido, creado_en')
        .single();

    if (error) {
        throw new Error('No se pudo enviar el mensaje.');
    }

    const { error: errorActualizacion } = await supabaseAdmin
        .from('conversaciones')
        .update({
            actualizado_en: new Date().toISOString()
        })
        .eq('id', conversacion.id);

    if (errorActualizacion) {
        throw new Error(
            'El mensaje se envió, pero no se pudo actualizar la conversación.'
        );
    }

    return {
        ...mensaje,
        es_propio: true
    };
};


// ======================================================
// MARCAR MENSAJES COMO LEÍDOS POR EL TRABAJADOR
// ======================================================

const marcarMensajesComoLeidos = async (
    conversacionId,
    trabajadorId
) => {
    const { conversacion } = await obtenerConversacionPropia(
        conversacionId,
        trabajadorId
    );

    const { data, error } = await supabaseAdmin
        .from('mensajes')
        .update({ leido: true })
        .eq('conversacion_id', conversacion.id)
        .neq('remitente_id', trabajadorId)
        .eq('leido', false)
        .select('id');

    if (error) {
        throw new Error('No se pudieron marcar los mensajes como leídos.');
    }

    return {
        actualizados: (data || []).length
    };
};


// ======================================================
// CONVERSACIONES DEL USUARIO
// ======================================================

const obtenerConversacionesUsuario = async (usuarioId) => {
    await verificarUsuario(usuarioId);

    const { data: conversaciones, error } = await supabaseAdmin
        .from('conversaciones')
        .select('id, negocio_id, usuario_id, actualizado_en')
        .eq('usuario_id', usuarioId)
        .order('actualizado_en', { ascending: false });

    if (error) {
        throw new Error('No se pudieron consultar las conversaciones.');
    }

    if (!conversaciones || conversaciones.length === 0) {
        return [];
    }

    const negocioIds = [
        ...new Set(conversaciones.map(c => c.negocio_id))
    ];

    const conversacionIds = conversaciones.map(c => c.id);

    const { data: negocios, error: errorNegocios } = await supabaseAdmin
        .from('negocios')
        .select('id, nombre')
        .in('id', negocioIds);

    if (errorNegocios) {
        throw new Error('No se pudieron consultar los negocios.');
    }

    const negociosMap = new Map(
        (negocios || []).map(n => [n.id, n])
    );

    // Consultar resumen optimizado en Supabase.
    const {
        ultimoMensajeMap,
        mensajesNoLeidosMap
    } = await obtenerResumenMensajes(conversacionIds, usuarioId);

    return conversaciones.map(conversacion => ({
        id: conversacion.id,
        negocio: negociosMap.get(conversacion.negocio_id) || null,
        actualizado_en: conversacion.actualizado_en,
        ultimo_mensaje:
            ultimoMensajeMap.get(conversacion.id) || null,
        mensajes_no_leidos:
            mensajesNoLeidosMap.get(conversacion.id) || 0
    }));
};


// ======================================================
// CREAR O RECUPERAR CONVERSACIÓN DEL USUARIO
// ======================================================

const obtenerOCrearConversacionUsuario = async (negocioId, usuarioId) => {
    await verificarUsuario(usuarioId);

    const { data: negocio, error: errorNegocio } = await supabaseAdmin
        .from('negocios')
        .select('id, nombre, propietario_id')
        .eq('id', negocioId)
        .maybeSingle();

    if (errorNegocio) {
        throw new Error('Error al consultar el negocio.');
    }

    if (!negocio) {
        throw new Error('El negocio no existe.');
    }

    if (negocio.propietario_id === usuarioId) {
        throw new Error('No puedes iniciar una conversación con tu propio negocio.');
    }

    const { data: existente, error: errorExistente } = await supabaseAdmin
        .from('conversaciones')
        .select('id, negocio_id, usuario_id, actualizado_en')
        .eq('negocio_id', negocioId)
        .eq('usuario_id', usuarioId)
        .maybeSingle();

    if (errorExistente) {
        throw new Error('No se pudo consultar la conversación existente.');
    }

    if (existente) {
        return { ...existente, negocio, creada: false };
    }

    const { data: nueva, error: errorNueva } = await supabaseAdmin
        .from('conversaciones')
        .insert({
            negocio_id: negocioId,
            usuario_id: usuarioId
        })
        .select('id, negocio_id, usuario_id, actualizado_en')
        .single();

    if (errorNueva) {
        // Si dos solicitudes intentan crearla al mismo tiempo,
        // recuperar la conversación existente.
        const { data: recuperada, error: errorRecuperada } =
            await supabaseAdmin
                .from('conversaciones')
                .select('id, negocio_id, usuario_id, actualizado_en')
                .eq('negocio_id', negocioId)
                .eq('usuario_id', usuarioId)
                .maybeSingle();

        if (errorRecuperada || !recuperada) {
            throw new Error('No se pudo crear la conversación.');
        }

        return { ...recuperada, negocio, creada: false };
    }

    return { ...nueva, negocio, creada: true };
};


// ======================================================
// HISTORIAL DE MENSAJES DEL USUARIO
// ======================================================

const obtenerMensajesConversacionUsuario = async (
    conversacionId,
    usuarioId,
    antesDe = null
) => {
    const { conversacion, negocio } = await obtenerConversacionUsuario(
        conversacionId,
        usuarioId
    );

    let consulta = supabaseAdmin
        .from('mensajes')
        .select('id, conversacion_id, remitente_id, contenido, leido, creado_en')
        .eq('conversacion_id', conversacion.id)
        .order('creado_en', { ascending: false })
        .limit(51);

    if (antesDe) {
        consulta = consulta.lt('creado_en', antesDe);
    }

    const { data: resultados, error } = await consulta;

    if (error) {
        throw new Error('No se pudo consultar el historial de mensajes.');
    }

    const hayMas = (resultados || []).length > 50;
    const mensajes = (resultados || []).slice(0, 50).reverse();

    const remitenteIds = [
        ...new Set(mensajes.map(m => m.remitente_id))
    ];

    let perfiles = [];

    if (remitenteIds.length > 0) {
        const { data, error: errorPerfiles } = await supabaseAdmin
            .from('perfiles')
            .select('id, nombre, avatar_url')
            .in('id', remitenteIds);

        if (errorPerfiles) {
            throw new Error('No se pudieron consultar los remitentes.');
        }

        perfiles = data || [];
    }

    const perfilesMap = new Map(
        perfiles.map(p => [p.id, p])
    );

    return {
        conversacion: {
            id: conversacion.id,
            usuario_id: conversacion.usuario_id,
            negocio
        },
        mensajes: mensajes.map(mensaje => ({
            ...mensaje,
            remitente: perfilesMap.get(mensaje.remitente_id) || null,
            es_propio: mensaje.remitente_id === usuarioId
        })),
        hayMas,
        siguienteCursor: hayMas ? mensajes[0]?.creado_en : null
    };
};


// ======================================================
// ENVIAR MENSAJES COMO USUARIO
// ======================================================

const enviarMensajeUsuario = async (
    conversacionId,
    usuarioId,
    contenido
) => {
    const texto = typeof contenido === 'string'
        ? contenido.trim()
        : '';

    if (!texto) {
        throw new Error('El mensaje no puede estar vacío.');
    }

    if (texto.length > 2000) {
        throw new Error('El mensaje no puede superar los 2000 caracteres.');
    }

    const { conversacion } = await obtenerConversacionUsuario(
        conversacionId,
        usuarioId
    );

    const { data: mensaje, error } = await supabaseAdmin
        .from('mensajes')
        .insert({
            conversacion_id: conversacion.id,
            remitente_id: usuarioId,
            contenido: texto
        })
        .select('id, conversacion_id, remitente_id, contenido, leido, creado_en')
        .single();

    if (error) {
        throw new Error('No se pudo enviar el mensaje.');
    }

    const { error: errorActualizacion } = await supabaseAdmin
        .from('conversaciones')
        .update({
            actualizado_en: new Date().toISOString()
        })
        .eq('id', conversacion.id);

    if (errorActualizacion) {
        throw new Error(
            'El mensaje se envió, pero no se pudo actualizar la conversación.'
        );
    }

    return {
        ...mensaje,
        es_propio: true
    };
};


// ======================================================
// MARCAR MENSAJES COMO LEÍDOS POR EL USUARIO
// ======================================================

const marcarMensajesComoLeidosUsuario = async (
    conversacionId,
    usuarioId
) => {
    const { conversacion } = await obtenerConversacionUsuario(
        conversacionId,
        usuarioId
    );

    const { data, error } = await supabaseAdmin
        .from('mensajes')
        .update({ leido: true })
        .eq('conversacion_id', conversacion.id)
        .neq('remitente_id', usuarioId)
        .eq('leido', false)
        .select('id');

    if (error) {
        throw new Error('No se pudieron marcar los mensajes como leídos.');
    }

    return {
        actualizados: (data || []).length
    };
};


// ======================================================
// EXPORTACIONES
// ======================================================

module.exports = {
    obtenerConversacionesTrabajador,
    obtenerMensajesConversacion,
    enviarMensajeTrabajador,
    marcarMensajesComoLeidos,

    obtenerConversacionesUsuario,
    obtenerOCrearConversacionUsuario,
    obtenerMensajesConversacionUsuario,
    enviarMensajeUsuario,
    marcarMensajesComoLeidosUsuario
};
