import {
    createContext,
    useContext,
    useEffect,
    useState
} from 'react';

import {
    loginRequest,
    getCurrentUserRequest,
    logoutRequest,
    actualizarPerfilRequest
} from '../services/authService';


const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);

    // Solo controla la recuperación inicial de la sesión.
    const [loading, setLoading] = useState(true);

    // Controla exclusivamente el inicio de sesión.
    const [loginLoading, setLoginLoading] = useState(false);

    // Recuperar la sesión al cargar la aplicación.
    useEffect(() => {
        const recuperarSesion = async () => {
            try {
                const data = await getCurrentUserRequest();
                setUser(data.perfil);

            } catch (error) {
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        recuperarSesion();
    }, []);

    // INICIAR SESIÓN.
    const login = async (email, password) => {
        setLoginLoading(true);

        try {
            const data = await loginRequest(email, password);

            setUser(data.perfil);

            return {
                perfil: data.perfil
            };
        } finally {
            setLoginLoading(false);
        }
    };

    // CERRAR SESIÓN.
    const logout = async () => {
        try {
            await logoutRequest();
        } catch (error) {
            console.warn(
                "La sesión del servidor ya no estaba activa:",
                error.message
            );
        } finally {
            // Limpiar siempre el estado local.
            setUser(null);
        }
    };

    const actualizarPerfil = async (datos) => {
    const respuesta = await actualizarPerfilRequest(datos);
        setUser(respuesta.perfil);
        return respuesta;
    };

    return (
        <AuthContext.Provider
            value={{
                session: user ? { perfil: user } : null,
                user,
                loading,
                loginLoading,
                isAuthenticated: Boolean(user),
                login,
                logout,
                actualizarPerfil
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            'useAuth debe utilizarse dentro de AuthProvider.'
        );
    }

    return context;
};
