
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff, MapPin } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import CarruselComunidad from "../../components/CarruselComunidad/CarruselComunidad";
import "./Login.css";

const Login = () => {
const { login, loginLoading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  // Manejar el inicio de sesión.
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    console.log("LOGIN: handleSubmit ejecutado");

    try {
      const session = await login(email.trim(), password);

      console.log("LOGIN: respuesta exitosa", session);

      switch (session.perfil.rol) {
        case "administrador":
          navigate("/administrador");
          break;

        case "trabajador":
          navigate("/trabajador");
          break;

        default:
          navigate("/inicio");
          break;
      }
      } catch (err) {
        console.error("LOGIN: error recibido", err);

        if (err.codigo === "ERROR_CONEXION") {
            setError(err.message);
        } else if (err.status === 429) {
            setError("Demasiados intentos. Intenta nuevamente más tarde.");
        } else if (err.status >= 500) {
            setError(
                "Tenemos problemas en el servidor. Inténtalo nuevamente en unos momentos."
            );
        } else {
            setError(
                err.message || "No fue posible iniciar sesión. Inténtalo nuevamente."
            );
        }
    }
  };

  return (
    <main className="cl-login">
      <div className="cl-tarjeta">

        {/* Panel izquierdo: carrusel */}
        <aside className="cl-panel">
          <div className="cl-marca cl-marca-claro">
            <span className="cl-logo">
              <MapPin size={20} fill="currentColor" />
            </span>
            <span>ConectaLocal</span>
          </div>

          <CarruselComunidad />

          <p className="cl-panel-pie">
            Conecta con lo mejor de tu comunidad.
          </p>
        </aside>

        {/* Panel derecho: formulario */}
        <section className="cl-form-lado">
          <div className="cl-form-caja">

            <div className="cl-marca cl-marca-movil">
              <span className="cl-logo">
                <MapPin size={20} fill="currentColor" />
              </span>
              <span>ConectaLocal</span>
            </div>

            <header className="cl-encabezado">
              <h1>¡Qué gusto tenerte de vuelta!</h1>
              <p>
                Inicia sesión para conectar con los negocios de tu comunidad.
              </p>
            </header>

            {/* Mensaje de error */}
            {error && (
              <div className="cl-error" role="alert" aria-live="assertive">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="cl-campo">
                <label htmlFor="email">
                  Correo electrónico
                </label>

                <input
                  id="email"
                  type="email"
                  placeholder="ejemplo@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="cl-campo">
                <label htmlFor="password">
                  Contraseña
                </label>

                <div className="cl-password">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Ingresa tu contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="cl-ojo"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword
                        ? "Ocultar contraseña"
                        : "Mostrar contraseña"
                    }
                  >
                    {showPassword
                      ? <EyeOff size={20} />
                      : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="cl-boton"
                disabled={loginLoading}
            >
                {loginLoading ? "Iniciando sesión..." : "Iniciar sesión"}
            </button>
            </form>

            <p className="cl-pie">
              ¿Aún no tienes una cuenta?{" "}
              <Link to="/registro">Regístrate</Link>
            </p>

          </div>
        </section>

      </div>
    </main>
  );
};

export default Login;
