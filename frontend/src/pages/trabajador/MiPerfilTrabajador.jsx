
import { useEffect, useState } from "react";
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
import TrabajadorSidebar from "../../components/trabajador/TrabajadorSidebar";

import "./MiPerfilTrabajador.css";

const MiPerfilTrabajador = () => {
  const { user, actualizarPerfil, logout } = useAuth();
  const navigate = useNavigate();

  const [formulario, setFormulario] = useState({
    nombre: "",
    telefono: "",
    avatarUrl: "",
    biografia: ""
  });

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

  const [guardando, setGuardando] = useState(false);
  const [cambiandoPassword, setCambiandoPassword] = useState(false);

  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [mensajePassword, setMensajePassword] = useState("");
  const [errorPassword, setErrorPassword] = useState("");

  useEffect(() => {
    setFormulario({
      nombre: user?.nombre || "",
      telefono: user?.telefono || "",
      avatarUrl: user?.avatarUrl || "",
      biografia: user?.biografia || ""
    });
  }, [user]);

  const cambiarCampo = (e) => {
    const { name, value } = e.target;

    setFormulario((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const cambiarCampoPassword = (e) => {
    const { name, value } = e.target;

    setPassword((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const guardarPerfil = async (e) => {
    e.preventDefault();

    setMensaje("");
    setError("");

    if (formulario.nombre.trim().length < 2) {
      setError("El nombre debe contener al menos 2 caracteres.");
      return;
    }

    setGuardando(true);

    try {
      const respuesta = await actualizarPerfil({
        nombre: formulario.nombre.trim(),
        telefono: formulario.telefono.trim(),
        avatarUrl: formulario.avatarUrl.trim(),
        biografia: formulario.biografia.trim()
      });

      if (respuesta.perfil) {
        setFormulario({
          nombre: respuesta.perfil.nombre || "",
          telefono: respuesta.perfil.telefono || "",
          avatarUrl: respuesta.perfil.avatarUrl || "",
          biografia: respuesta.perfil.biografia || ""
        });
      }

      setMensaje(
        respuesta.mensaje || "Tu información se actualizó correctamente."
      );
    } catch (err) {
      setError(err.message || "No fue posible actualizar tu perfil.");
    } finally {
      setGuardando(false);
    }
  };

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

  const alternarVisibilidad = (campo) => {
    setMostrarPasswords((prev) => ({
      ...prev,
      [campo]: !prev[campo]
    }));
  };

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
        "La contraseña nueva debe tener al menos 8 caracteres."
      );
      return;
    }

    if (password.passwordNueva !== password.confirmarPassword) {
      setErrorPassword("Las contraseñas nuevas no coinciden.");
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
      const respuesta = await cambiarPasswordRequest({
        passwordActual: password.passwordActual,
        passwordNueva: password.passwordNueva
      });

      setMensajePassword(
        respuesta.mensaje || "Contraseña actualizada correctamente."
      );

      setPassword({
        passwordActual: "",
        passwordNueva: "",
        confirmarPassword: ""
      });

      // Cerrar la sesión después de mostrar la confirmación.
      setTimeout(async () => {
        await logout();
        navigate("/login", { replace: true });
      }, 1500);

    } catch (err) {
      setErrorPassword(
        err.message || "No fue posible cambiar la contraseña."
      );
    } finally {
      setCambiandoPassword(false);
    }
  };

  const campoPassword = (label, name, tipo) => (
    <div className="mp-campo" key={name}>
      <label htmlFor={`trabajador-${name}`}>{label}</label>

      <div className="mp-password-input">
        <input
          id={`trabajador-${name}`}
          name={name}
          type={mostrarPasswords[tipo] ? "text" : "password"}
          value={password[name]}
          onChange={cambiarCampoPassword}
          autoComplete="new-password"
          required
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
    <div className="mpw-layout">
      <TrabajadorSidebar />

      <main className="mpw-main">
        <section className="mp-contenedor">

          <header className="mp-encabezado">
            <span className="mpw-etiqueta">
              PANEL DE TRABAJADOR
            </span>

            <h1>Mi perfil</h1>

            <p>
              Administra tu información personal y la seguridad
              de tu cuenta de trabajador.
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
                  <label htmlFor="trabajador-nombre">
                    Nombre
                  </label>

                  <input
                    id="trabajador-nombre"
                    name="nombre"
                    value={formulario.nombre}
                    onChange={cambiarCampo}
                    maxLength={100}
                    required
                  />
                </div>

                <div className="mp-campo">
                  <label htmlFor="trabajador-rol">Rol</label>

                  <input
                    id="trabajador-rol"
                    value="Trabajador"
                    disabled
                  />

                  <small>Este dato no se puede modificar.</small>
                </div>

                <div className="mp-campo">
                  <label htmlFor="trabajador-email">
                    Correo electrónico
                  </label>

                  <input
                    id="trabajador-email"
                    type="email"
                    value={user?.email || ""}
                    disabled
                  />

                  <small>Este dato no se puede modificar.</small>
                </div>

                <div className="mp-campo">
                  <label htmlFor="trabajador-telefono">
                    Teléfono
                  </label>

                  <input
                    id="trabajador-telefono"
                    name="telefono"
                    value={formulario.telefono}
                    onChange={cambiarCampo}
                    placeholder="Ingresa tu teléfono"
                    maxLength={20}
                  />
                </div>

                <div className="mp-campo">
                  <label htmlFor="trabajador-avatarUrl">
                    Avatar URL
                  </label>

                  <input
                    id="trabajador-avatarUrl"
                    name="avatarUrl"
                    type="url"
                    value={formulario.avatarUrl}
                    onChange={cambiarCampo}
                    placeholder="https://ejemplo.com/avatar.png"
                  />
                </div>

                <div className="mp-campo">
                  <label htmlFor="trabajador-biografia">
                    Biografía
                  </label>

                  <textarea
                    id="trabajador-biografia"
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
                    {guardando ? "Guardando..." : "Guardar cambios"}
                  </button>
                </div>

              </form>
            </article>

            {/* SEGURIDAD */}
            <article className="mp-tarjeta">

              <div className="mp-titulo-tarjeta">
                <LockKeyhole size={32} />

                <div>
                  <h2>Seguridad de la cuenta</h2>
                  <p>Actualiza tu contraseña de acceso.</p>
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

                <small className="mpw-ayuda-password">
                  La contraseña debe contener al menos 8 caracteres.
                </small>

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
                    className="mp-btn mp-btn-principal mpw-btn-password"
                    disabled={cambiandoPassword}
                  >
                    <LockKeyhole size={18} />
                    {cambiandoPassword
                      ? "Actualizando..."
                      : "Cambiar contraseña"
                    }
                  </button>
                </div>

              </form>
            </article>

          </div>
        </section>
      </main>
    </div>
  );
};

export default MiPerfilTrabajador;
