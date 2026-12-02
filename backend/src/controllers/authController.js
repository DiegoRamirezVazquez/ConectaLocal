const { createClient } = require('@supabase/supabase-js');

const {
    crearSesion,
    crearTokenCSRF,
    revocarSesion
} = require('../services/sessionService');

const supabaseAdmin = require('../config/supabaseAdmin');

// ======================================================
// CREAR CLIENTE DE AUTENTICACIÓN
// ======================================================

const crearClienteAuth = () => {
    const supabaseUrl = process.env.SUPABASE_URL;

    const supabaseKey =
        process.env.SUPABASE_PUBLISHABLE_KEY ||
        process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
        throw new Error('Configuración de Supabase incompleta.');
    }

    return createClient(supabaseUrl, supabaseKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false
        }
    });
};


// ======================================================
// REGISTRO DE USUARIOS Y TRABAJADORES
// ======================================================

const register = async (req, res) => {
    try {
        const {
            nombre,
            email,
            password,
            rol,
            telefono
        } = req.body;

        // Validar campos obligatorios.
        if (
            typeof nombre !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            typeof rol !== 'string'
        ) {
            return res.status(400).json({
                codigo: 'DATOS_INVALIDOS',
                mensaje: 'Debes proporcionar nombre, correo, contraseña y rol.'
            });
        }

        const nombreLimpio = nombre.trim();
        const emailLimpio = email.trim().toLowerCase();

        // Validar nombre.
        if (nombreLimpio.length < 2 || nombreLimpio.length > 100) {
            return res.status(400).json({
                codigo: 'NOMBRE_INVALIDO',
                mensaje: 'El nombre debe tener entre 2 y 100 caracteres.'
            });
        }

        // Validar correo electrónico.
        const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpio);

        if (!emailValido) {
            return res.status(400).json({
                codigo: 'EMAIL_INVALIDO',
                mensaje: 'El correo electrónico no tiene un formato válido.'
            });
        }

        // Validar contraseña.
        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({
                codigo: 'PASSWORD_INVALIDO',
                mensaje: 'La contraseña debe tener entre 8 y 72 caracteres.'
            });
        }

        // El registro público solamente permite usuario o trabajador.
        // Nunca se permite crear administradores desde el registro.
        if (!['usuario', 'trabajador'].includes(rol)) {
            return res.status(400).json({
                codigo: 'ROL_INVALIDO',
                mensaje: 'El rol debe ser usuario o trabajador.'
            });
        }

        // Validar teléfono.
        let telefonoLimpio = null;

        if (telefono !== undefined && telefono !== null && telefono !== '') {
            if (
                typeof telefono !== 'string' ||
                !/^[0-9+\-\s]{7,20}$/.test(telefono.trim())
            ) {
                return res.status(400).json({
                    codigo: 'TELEFONO_INVALIDO',
                    mensaje: 'El teléfono no tiene un formato válido.'
                });
            }

            telefonoLimpio = telefono.trim();
        }

        const authClient = crearClienteAuth();

        // Crear cuenta en Supabase Auth.
        // El trigger handle_new_user() crea el perfil
        // y asigna el rol seleccionado durante el registro.
        const { data, error } = await authClient.auth.signUp({
            email: emailLimpio,
            password,
            options: {
                data: {
                    nombre: nombreLimpio,
                    telefono: telefonoLimpio,
                    tipo_cuenta: rol
                },
                emailRedirectTo: `${
                    process.env.FRONTEND_URL || 'http://localhost:9090'
                }/login`
            }
        });

        // Manejo de errores de Supabase.
        if (error) {
            const errorCode = error.code;
            const errorMessage = error.message?.toLowerCase() || '';

            // Correo ya registrado.
            if (
                errorCode === 'user_already_exists' ||
                errorMessage.includes('already registered') ||
                errorMessage.includes('already been registered')
            ) {
                return res.status(409).json({
                    codigo: 'EMAIL_REGISTRADO',
                    mensaje: 'Este correo electrónico ya está registrado.'
                });
            }

            // Límite de solicitudes.
            if (
                error.status === 429 ||
                errorCode === 'over_request_rate_limit'
            ) {
                console.error('RATE LIMIT SUPABASE REGISTER:', {
                    status: error.status,
                    code: error.code,
                    message: error.message
                });

                return res.status(429).json({
                    codigo: 'DEMASIADAS_SOLICITUDES',
                    mensaje: 'Demasiados intentos. Intenta más tarde.'
                });
            }

            console.error('Error de registro en Supabase:', error.message);

            return res.status(400).json({
                codigo: 'ERROR_REGISTRO',
                mensaje: 'No fue posible crear la cuenta.'
            });
        }

        // Verificar que Supabase haya creado la cuenta.
        if (!data.user) {
            return res.status(500).json({
                codigo: 'ERROR_REGISTRO',
                mensaje: 'Supabase no devolvió los datos de la cuenta creada.'
            });
        }

        // El perfil se crea con el rol seleccionado:
        // usuario o trabajador.
        // Los trabajadores no necesitan aprobación para acceder a su cuenta.
        // La aprobación administrativa corresponde al negocio.
        return res.status(201).json({
            mensaje: 'Cuenta creada. Confirma tu correo electrónico para iniciar sesión.',
            confirmacionCorreoRequerida: true,
            perfil: {
                id: data.user.id,
                nombre: nombreLimpio,
                email: emailLimpio,
                rol: rol,
                telefono: telefonoLimpio,
                avatarUrl: null,
                biografia: null,
                creadoEn: data.user.created_at
            }
        });

    } catch (error) {
        console.error('Error interno en registro:', error.message);

        return res.status(500).json({
            codigo: 'ERROR_INTERNO',
            mensaje: 'Error interno del servidor.'
        });
    }
};


// ======================================================
// INICIO DE SESIÓN
// ======================================================

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validar campos.
        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: 'Debes proporcionar un correo y una contraseña válidos.'
            });
        }

        const authClient = crearClienteAuth();

        // 1. Validar credenciales con Supabase Auth.
        const { data: authData, error: authError } =
            await authClient.auth.signInWithPassword({
                email: email.trim(),
                password
            });

        if (authError) {
            const errorCode = authError.code;
            const errorMessage = authError.message?.toLowerCase() || '';

            // Correo sin confirmar.
            if (
                errorCode === 'email_not_confirmed' ||
                errorMessage.includes('email not confirmed')
            ) {
                return res.status(403).json({
                    success: false,
                    message: 'Debes confirmar tu correo electrónico antes de iniciar sesión.'
                });
            }

            // Límite de solicitudes.
            if (
                authError.status === 429 ||
                errorCode === 'over_request_rate_limit'
            ) {
                console.error('RATE LIMIT SUPABASE LOGIN:', {
                    status: authError.status,
                    code: authError.code,
                    message: authError.message
                });

                return res.status(429).json({
                    codigo: 'DEMASIADAS_SOLICITUDES',
                    mensaje: 'Demasiados intentos. Intenta más tarde.'
                });
            }

            // Credenciales incorrectas.
            if (
                errorCode === 'invalid_credentials' ||
                errorMessage.includes('invalid login credentials')
            ) {
                return res.status(401).json({
                    success: false,
                    message: 'El correo electrónico o la contraseña son incorrectos.'
                });
            }

            console.error('Error de autenticación:', authError.message);

            return res.status(500).json({
                success: false,
                message: 'No fue posible iniciar sesión.'
            });
        }

        const { user, session } = authData;

        if (!user || !session) {
            return res.status(401).json({
                success: false,
                message: 'No se pudo establecer la sesión.'
            });
        }

        // 2. Recuperar el perfil del usuario desde Supabase.
        // El rol se obtiene de la tabla perfiles.
        const { data: perfil, error: perfilError } = await supabaseAdmin
            .from('perfiles')
            .select(`
                id,
                nombre,
                email,
                rol,
                telefono,
                avatar_url,
                biografia,
                creado_en
            `)
            .eq('id', user.id)
            .single();

        if (perfilError || !perfil) {
            console.error(
                'Error al consultar el perfil:',
                perfilError?.message
            );

            return res.status(500).json({
                success: false,
                message: 'No se pudo recuperar el perfil del usuario.'
            });
        }

        // 3. Guardar los tokens cifrados en el servidor.
        const accessTokenExpiraEn =
            session.expires_at ||
            Math.floor(Date.now() / 1000) + session.expires_in;

        const nuevaSesion = await crearSesion({
            perfilId: perfil.id,
            accessToken: session.access_token,
            refreshToken: session.refresh_token,
            accessTokenExpiraEn
        });

        // 4. Entregar únicamente el identificador de sesión
        // mediante una cookie segura.
        const esProduccion = process.env.NODE_ENV === 'production';

        const tiempoRestante = Math.max(
            0,
            new Date(nuevaSesion.expiraEn).getTime() - Date.now()
        );

        res.cookie('app_session', nuevaSesion.identificador, {
            httpOnly: true,
            secure: esProduccion,
            sameSite: esProduccion ? 'none' : 'lax',
            path: '/',
            maxAge: tiempoRestante
        });

        // 5. Devolver el perfil, incluyendo su rol.
        // Nunca se devuelven los tokens de Supabase.
        return res.status(200).json({
            success: true,
            message: 'Inicio de sesión exitoso.',
            perfil: {
                id: perfil.id,
                nombre: perfil.nombre,
                email: perfil.email,
                rol: perfil.rol,
                telefono: perfil.telefono,
                avatarUrl: perfil.avatar_url,
                biografia: perfil.biografia,
                creadoEn: perfil.creado_en
            }
        });

    } catch (error) {
        console.error('Error interno en login:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor.'
        });
    }
};


// ======================================================
// RECUPERAR PERFIL DE LA SESIÓN ACTUAL
// ======================================================

const me = async (req, res) => {
    try {
        const { data: perfil, error } = await supabaseAdmin
            .from('perfiles')
            .select(`
                id,
                nombre,
                email,
                rol,
                telefono,
                avatar_url,
                biografia,
                creado_en
            `)
            .eq('id', req.usuario.id)
            .single();

        if (error || !perfil) {
            return res.status(404).json({
                success: false,
                codigo: 'PERFIL_NO_ENCONTRADO',
                mensaje: 'No fue posible recuperar tu perfil.'
            });
        }

        return res.status(200).json({
            success: true,
            perfil: {
                id: perfil.id,
                nombre: perfil.nombre,
                email: perfil.email,
                rol: perfil.rol,
                telefono: perfil.telefono,
                avatarUrl: perfil.avatar_url,
                biografia: perfil.biografia,
                creadoEn: perfil.creado_en
            }
        });

    } catch (error) {
        console.error('Error al recuperar perfil:', error.message);

        return res.status(500).json({
            success: false,
            mensaje: 'Error interno del servidor.'
        });
    }
};


// ======================================================
// GENERAR TOKEN CSRF
// ======================================================

const obtenerTokenCSRF = async (req, res) => {
    try {
        // req.sesionId es proporcionado por verificarToken.
        if (!req.sesionId) {
            return res.status(401).json({
                success: false,
                codigo: 'SESION_NO_VALIDA',
                mensaje: 'Debes iniciar sesión para obtener el token de seguridad.'
            });
        }

        const tokenCSRF = await crearTokenCSRF(req.sesionId);

        return res.status(200).json({
            success: true,
            csrfToken: tokenCSRF
        });

    } catch (error) {
        console.error('Error al generar token CSRF:', error.message);

        return res.status(500).json({
            success: false,
            codigo: 'ERROR_GENERAR_CSRF',
            mensaje: 'No fue posible generar el token de seguridad.'
        });
    }
};


// ======================================================
// CERRAR SESIÓN
// ======================================================

const logout = async (req, res) => {
    try {
        const identificador = req.cookies?.app_session;

        if (identificador) {
            await revocarSesion(identificador);
        }

        res.clearCookie('app_session', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            path: '/'
        });

        return res.status(200).json({
            success: true,
            mensaje: 'Sesión cerrada correctamente.'
        });

    } catch (error) {
        console.error('Error al cerrar sesión:', error.message);

        return res.status(500).json({
            success: false,
            mensaje: 'No fue posible cerrar la sesión.'
        });
    }
};


// ======================================================
// ACTUALIZAR INFORMACIÓN PERSONAL DEL PERFIL
// ======================================================

const actualizarPerfil = async (req, res) => {
    try {
        const {
            nombre,
            telefono,
            avatarUrl,
            biografia
        } = req.body;

        // Validar tipos de datos.
        if (
            typeof nombre !== 'string' ||
            (telefono !== null && telefono !== undefined && typeof telefono !== 'string') ||
            (avatarUrl !== null && avatarUrl !== undefined && typeof avatarUrl !== 'string') ||
            (biografia !== null && biografia !== undefined && typeof biografia !== 'string')
        ) {
            return res.status(400).json({
                codigo: 'DATOS_INVALIDOS',
                mensaje: 'Verifica la información ingresada.'
            });
        }

        const nombreLimpio = nombre.trim();
        const telefonoLimpio = telefono?.trim() || null;
        const avatarLimpio = avatarUrl?.trim() || null;
        const biografiaLimpia = biografia?.trim() || null;

        // Validar nombre.
        if (nombreLimpio.length < 2 || nombreLimpio.length > 100) {
            return res.status(400).json({
                codigo: 'NOMBRE_INVALIDO',
                mensaje: 'El nombre debe tener entre 2 y 100 caracteres.'
            });
        }

        // Validar teléfono.
        if (
            telefonoLimpio &&
            !/^[0-9+\-\s]{7,20}$/.test(telefonoLimpio)
        ) {
            return res.status(400).json({
                codigo: 'TELEFONO_INVALIDO',
                mensaje: 'El teléfono no tiene un formato válido.'
            });
        }

        // Validar URL del avatar.
        if (avatarLimpio) {
            try {
                const url = new URL(avatarLimpio);

                if (!['http:', 'https:'].includes(url.protocol)) {
                    throw new Error('Protocolo no permitido');
                }

            } catch {
                return res.status(400).json({
                    codigo: 'AVATAR_INVALIDO',
                    mensaje: 'Ingresa una URL válida para el avatar.'
                });
            }
        }

        // Actualizar únicamente el perfil del usuario autenticado.
        const { data: perfil, error } = await supabaseAdmin
            .from('perfiles')
            .update({
                nombre: nombreLimpio,
                telefono: telefonoLimpio,
                avatar_url: avatarLimpio,
                biografia: biografiaLimpia
            })
            .eq('id', req.usuario.id)
            .select(`
                id,
                nombre,
                email,
                rol,
                telefono,
                avatar_url,
                biografia,
                creado_en
            `)
            .single();

        if (error || !perfil) {
            console.error('Error al actualizar perfil:', error?.message);

            return res.status(500).json({
                codigo: 'ERROR_ACTUALIZAR_PERFIL',
                mensaje: 'No fue posible actualizar tu perfil.'
            });
        }

        return res.status(200).json({
            success: true,
            mensaje: 'Tu perfil se actualizó correctamente.',
            perfil: {
                id: perfil.id,
                nombre: perfil.nombre,
                email: perfil.email,
                rol: perfil.rol,
                telefono: perfil.telefono,
                avatarUrl: perfil.avatar_url,
                biografia: perfil.biografia,
                creadoEn: perfil.creado_en
            }
        });

    } catch (error) {
        console.error('Error al actualizar perfil:', error.message);

        return res.status(500).json({
            mensaje: 'Error interno del servidor.'
        });
    }
};


// ======================================================
// CAMBIAR CONTRASEÑA
// ======================================================

const cambiarPassword = async (req, res) => {
    try {
        const {
            passwordActual,
            passwordNueva
        } = req.body;

        // Validar campos.
        if (
            typeof passwordActual !== 'string' ||
            typeof passwordNueva !== 'string' ||
            !passwordActual ||
            !passwordNueva
        ) {
            return res.status(400).json({
                codigo: 'DATOS_INVALIDOS',
                mensaje: 'Debes completar todos los campos.'
            });
        }

        // Validar nueva contraseña.
        if (passwordNueva.length < 8 || passwordNueva.length > 72) {
            return res.status(400).json({
                codigo: 'PASSWORD_INVALIDO',
                mensaje: 'La nueva contraseña debe tener entre 8 y 72 caracteres.'
            });
        }

        if (passwordActual === passwordNueva) {
            return res.status(400).json({
                codigo: 'PASSWORD_IGUAL',
                mensaje: 'La nueva contraseña debe ser diferente a la actual.'
            });
        }

        // Verificar la contraseña actual con Supabase Auth.
        const authClient = crearClienteAuth();

        const { error: errorLogin } =
            await authClient.auth.signInWithPassword({
                email: req.usuario.email,
                password: passwordActual
            });

        if (errorLogin) {
            return res.status(401).json({
                codigo: 'PASSWORD_ACTUAL_INCORRECTA',
                mensaje: 'La contraseña actual es incorrecta.'
            });
        }

        // Actualizar la contraseña de la cuenta autenticada.
        const { error: errorCambio } =
            await supabaseAdmin.auth.admin.updateUserById(
                req.usuario.id,
                { password: passwordNueva }
            );

        if (errorCambio) {
            console.error('Error al cambiar contraseña:', errorCambio.message);

            return res.status(500).json({
                codigo: 'ERROR_CAMBIAR_PASSWORD',
                mensaje: 'No fue posible actualizar la contraseña.'
            });
        }

        return res.status(200).json({
            success: true,
            mensaje: 'Tu contraseña se actualizó correctamente.'
        });

    } catch (error) {
        console.error('Error al cambiar contraseña:', error.message);

        return res.status(500).json({
            mensaje: 'Error interno del servidor.'
        });
    }
};


// ======================================================
// EXPORTAR CONTROLADORES
// ======================================================

module.exports = {
    register,
    login,
    me,
    logout,
    obtenerTokenCSRF,
    actualizarPerfil,
    cambiarPassword
};