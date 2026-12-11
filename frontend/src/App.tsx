import type { Dispatch, SetStateAction } from 'react';
import type { Usuario, PerfilUsuario } from './modelos';
import { useEffect, useState, createContext, useContext } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router';
import { Alert, CircularProgress, Snackbar } from '@mui/material';
import { obtenerJSON, obtenerToken, limpiarSesion } from './api';
import Acceso from './paginas/Acceso';
import Registro from './paginas/Registro';
import Recuperar from './paginas/Recuperar';
import Muro from './paginas/Muro';
import Perfil from './paginas/Perfil';
import Administracion from './paginas/Administracion';
import Layout from './componentes/Layout';

interface SesionContexto {
    usuario: Usuario | null;
    setUsuario: Dispatch<SetStateAction<Usuario | null>>;
    avisar: (mensaje: string) => void;
}

const SesionContext = createContext<SesionContexto | null>(null);

export function useSesion() {
    const sesion = useContext(SesionContext);
    if (!sesion) throw new Error('La sesión debe utilizarse dentro de la aplicación.');
    return sesion;
}

export function useUsuario(): Usuario {
    const { usuario } = useSesion();
    if (!usuario) throw new Error('Se requiere una sesión activa.');
    return usuario;
}

function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState('');
  const navegar = useNavigate();

  // Recupera la sesión guardada al abrir la aplicación.
  useEffect(() => {
    let activo = true;
    if (!obtenerToken()) {
      setCargando(false);
      return;
    }
    obtenerJSON<PerfilUsuario>('/perfil')
      .then(datos => { if (activo) setUsuario(datos); })
      .catch(() => { if (activo) limpiarSesion(); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  useEffect(() => {
    // Limpia el usuario y vuelve al acceso cuando la API informa que la sesión venció.
    function vencerSesion() {
      setUsuario(null);
      setAviso('Tu sesión terminó. Vuelve a iniciar sesión.');
      navegar('/login');
    }
    window.addEventListener('sesion-vencida', vencerSesion);
    return () => window.removeEventListener('sesion-vencida', vencerSesion);
  }, [navegar]);

  if (cargando) return <div className="carga-pagina"><CircularProgress aria-label="Cargando sesión" /></div>;

  return (
    <SesionContext.Provider value={{ usuario, setUsuario, avisar: setAviso }}>
      <Routes>
        <Route path="/login" element={usuario ? <Navigate to="/muro" replace /> : <Acceso />} />
        <Route path="/registro" element={usuario ? <Navigate to="/muro" replace /> : <Registro />} />
        <Route path="/recuperar-contrasena" element={<Recuperar />} />
        <Route element={usuario ? <Layout /> : <Navigate to="/login" replace />}>
          <Route path="/muro" element={<Muro />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path="/administracion" element={usuario?.rol === 'admin' ? <Administracion /> : <Navigate to="/muro" replace />} />
        </Route>
        <Route path="*" element={<Navigate to={usuario ? '/muro' : '/login'} replace />} />
      </Routes>
      <Snackbar open={Boolean(aviso)} autoHideDuration={5000} onClose={() => setAviso('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="info" onClose={() => setAviso('')}>{aviso}</Alert>
      </Snackbar>
    </SesionContext.Provider>
  );
}

export default App;
