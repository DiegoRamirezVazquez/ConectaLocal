
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    UserRound,
    LockKeyhole,
    Eye,
    EyeOff,
    Save,
    X
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import {
    cambiarPasswordRequest
} from "../../services/authService";

import "./MiPerfil.css";

const MiPerfil = () => {
    const navigate = useNavigate();

    const {
        user,
        actualizarPerfil,
        logout
    } = useAuth();

    const [formulario, setFormulario] = useState({
        nombre: user?.nombre || "",
        telefono: user?.telefono || "",
        avatarUrl: user?.avatarUrl || "",
        biografia: user?.biografia || ""
    });

    const [guardando, setGuardando] = useState(false);
    const [mensaje, setMensaje] = useState("");
    const [error, setError] = useState("");

    const [password, setPassword] = useState({
        passwordActual: "",
        passwordNueva: "",
        confirmarPassword: ""
    });

    const [mostrarPasswords, setMostrarPasswords] = useState({
        actual: false,
        nueva: false,
        confirmar: false
    });

    const [cambiandoPassword, setCambiandoPassword] = useState(false);
    const [mensajePassword, setMensajePassword] = useState("");
    const [errorPassword, setErrorPassword] = useState("");

    // ACTUALIZAR CAMPOS DEL PERFIL
    const cambiarCampo = (e) => {
        const { name, value } = e.target;

        setFormulario((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // GUARDAR INFORMACIÓN PERSONAL
    const guardarPerfil = async (e) => {
        e.preventDefault();

        setMensaje("");
        setError("");

        if (formulario.nombre.trim().length < 2) {
            setError("El nombre debe tener al menos 2 caracteres.");
            return;
        }

        setGuardando(true);

        try {
            const respuesta = await actualizarPerfil({
                nombre: formulario.nombre,
                telefono: formulario.telefono,
                avatarUrl: formulario.avatarUrl,
                biografia: formulario.biografia
            });

            setFormulario({
                nombre: respuesta.perfil.nombre || "",
                telefono: respuesta.perfil.telefono || "",
                avatarUrl: respuesta.perfil.avatarUrl || "",
                biografia: respuesta.perfil.biografia || ""
            });

            setMensaje(
                "Tu información se actualizó correctamente."
            );

        } catch (err) {
            setError(
                err.message || "No fue posible guardar los cambios."
            );
        } finally {
            setGuardando(false);
        }
    };

    // CANCELAR CAMBIOS DEL PERFIL
    const cancelarCambios = () => {
        setFormulario({
            nombre: user?.nombre || "",
            telefono: user?.telefono || "",
            avatarUrl: user?.avatarUrl || "",
            biografia: user?.biografia || ""
        });

        setMensaje("");
        setError("");
    };

    // ACTUALIZAR CAMPOS DE CONTRASEÑA
    const cambiarCampoPassword = (e) => {
        const { name, value } = e.target;

        setPassword((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // MOSTRAR U OCULTAR CONTRASEÑAS
    const alternarVisibilidad = (campo) => {
        setMostrarPasswords((prev) => ({
            ...prev,
            [campo]: !prev[campo]
        }));
    };

    // CAMBIAR CONTRASEÑA Y CERRAR SESIÓN
    const actualizarPassword = async (e) => {
        e.preventDefault();

        setMensajePassword("");
        setErrorPassword("");

        if (
            !password.passwordActual ||
            !password.passwordNueva ||
            !password.confirmarPassword
        ) {
            setErrorPassword("Completa todos los campos.");
            return;
        }

        if (password.passwordNueva.length < 8) {
            setErrorPassword(
                "La contraseña debe tener al menos 8 caracteres."
            );
            return;
        }

        if (password.passwordNueva !== password.confirmarPassword) {
            setErrorPassword(
                "Las contraseñas nuevas no coinciden."
            );
            return;
        }

        if (password.passwordActual === password.passwordNueva) {
            setErrorPassword(
                "La nueva contraseña debe ser diferente a la actual."
            );
            return;
        }

        setCambiandoPassword(true);

        try {
            // Actualizar contraseña en el backend.
            const respuesta = await cambiarPasswordRequest({
                passwordActual: password.passwordActual,
                passwordNueva: password.passwordNueva
            });

            setMensajePassword(
                respuesta.mensaje ||
                "Contraseña actualizada correctamente."
            );

            setPassword({
                passwordActual: "",
                passwordNueva: "",
                confirmarPassword: ""
            });

            // Cerrar sesión y limpiar el estado de autenticación.
            await logout();

            // Redirigir directamente al Login.
            navigate("/login", {
                replace: true
            });

        } catch (err) {
            setErrorPassword(
                err.message ||
                "No fue posible cambiar la contraseña."
            );
        } finally {
            setCambiandoPassword(false);
        }
    };

    // COMPONENTE DE CAMPO DE CONTRASEÑA
    const campoPassword = (label, name, tipo) => (
        <div className="mp-campo" key={name}>
            <label htmlFor={name}>{label}</label>

            <div className="mp-password-input">
                <input
                    id={name}
                    name={name}
                    type={
                        mostrarPasswords[tipo]
                            ? "text"
                            : "password"
                    }
                    value={password[name]}
                    onChange={cambiarCampoPassword}
                    autoComplete="off"
                />

                <button
                    type="button"
                    onClick={() => alternarVisibilidad(tipo)}
                    aria-label="Mostrar u ocultar contraseña"
                >
                    {mostrarPasswords[tipo]
                        ? <EyeOff size={19} />
                        : <Eye size={19} />
                    }
                </button>
            </div>
        </div>
    );

    return (
        <section className="mp-contenedor">

            {/* ENCABEZADO */}
            <header className="mp-encabezado">
                <h1>Mi perfil</h1>

                <p>
                    Administra tu información personal y la seguridad
                    de tu cuenta.
                </p>
            </header>

            <div className="mp-grid">

                {/* INFORMACIÓN PERSONAL */}
                <article className="mp-tarjeta mp-personal">

                    <div className="mp-titulo-tarjeta">
                        <UserRound size={32} />

                        <div>
                            <h2>Información personal</h2>
                            <p>Actualiza tus datos de perfil.</p>
                        </div>
                    </div>

                    <form onSubmit={guardarPerfil}>

                        <div className="mp-campo">
                            <label htmlFor="nombre">
                                Nombre
                            </label>

                            <input
                                id="nombre"
                                name="nombre"
                                value={formulario.nombre}
                                onChange={cambiarCampo}
                                maxLength={100}
                                required
                            />
                        </div>

                        <div className="mp-campo">
                            <label htmlFor="rol">
                                Rol
                            </label>

                            <input
                                id="rol"
                                value={user?.rol || ""}
                                disabled
                            />

                            <small>
                                Este dato no se puede modificar.
                            </small>
                        </div>

                        <div className="mp-campo">
                            <label htmlFor="email">
                                Correo electrónico
                            </label>

                            <input
                                id="email"
                                type="email"
                                value={user?.email || ""}
                                disabled
                            />

                            <small>
                                Este dato no se puede modificar.
                            </small>
                        </div>

                        <div className="mp-campo">
                            <label htmlFor="telefono">
                                Teléfono
                            </label>

                            <input
                                id="telefono"
                                name="telefono"
                                value={formulario.telefono}
                                onChange={cambiarCampo}
                                placeholder="Ingresa tu teléfono"
                                maxLength={20}
                            />
                        </div>

                        <div className="mp-campo">
                            <label htmlFor="avatarUrl">
                                Avatar URL
                            </label>

                            <input
                                id="avatarUrl"
                                name="avatarUrl"
                                type="url"
                                value={formulario.avatarUrl}
                                onChange={cambiarCampo}
                                placeholder="https://ejemplo.com/avatar.png"
                            />
                        </div>

                        <div className="mp-campo">
                            <label htmlFor="biografia">
                                Biografía
                            </label>

                            <textarea
                                id="biografia"
                                name="biografia"
                                value={formulario.biografia}
                                onChange={cambiarCampo}
                                placeholder="Cuéntanos un poco sobre ti..."
                                rows={4}
                            />
                        </div>

                        {mensaje && (
                            <div className="mp-alerta mp-exito">
                                {mensaje}
                            </div>
                        )}

                        {error && (
                            <div className="mp-alerta mp-error">
                                {error}
                            </div>
                        )}

                        <div className="mp-acciones">

                            <button
                                type="button"
                                className="mp-btn mp-btn-secundario"
                                onClick={cancelarCambios}
                                disabled={guardando}
                            >
                                <X size={18} />
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                className="mp-btn mp-btn-principal"
                                disabled={guardando}
                            >
                                <Save size={18} />

                                {guardando
                                    ? "Guardando..."
                                    : "Guardar cambios"
                                }
                            </button>

                        </div>
                    </form>
                </article>

                {/* SEGURIDAD DE LA CUENTA */}
                <article className="mp-tarjeta mp-seguridad">

                    <div className="mp-titulo-tarjeta">
                        <LockKeyhole size={32} />

                        <div>
                            <h2>Seguridad de la cuenta</h2>

                            <p>
                                Cambia tu contraseña para mantener
                                tu cuenta segura.
                            </p>
                        </div>
                    </div>

                    <form onSubmit={actualizarPassword}>

                        {campoPassword(
                            "Contraseña actual",
                            "passwordActual",
                            "actual"
                        )}

                        {campoPassword(
                            "Nueva contraseña",
                            "passwordNueva",
                            "nueva"
                        )}

                        {campoPassword(
                            "Confirmar nueva contraseña",
                            "confirmarPassword",
                            "confirmar"
                        )}

                        {mensajePassword && (
                            <div className="mp-alerta mp-exito">
                                {mensajePassword}
                            </div>
                        )}

                        {errorPassword && (
                            <div className="mp-alerta mp-error">
                                {errorPassword}
                            </div>
                        )}

                        <div className="mp-acciones">

                            <button
                                type="submit"
                                className="mp-btn mp-btn-principal"
                                disabled={cambiandoPassword}
                            >
                                <LockKeyhole size={18} />

                                {cambiandoPassword
                                    ? "Actualizando..."
                                    : "Actualizar contraseña"
                                }
                            </button>

                        </div>
                    </form>
                </article>

            </div>
        </section>
    );
};

export default MiPerfil;
