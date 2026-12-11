import type { FormEvent } from 'react';
import type { Sesion } from '../modelos';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Alert, Button, Checkbox, FormControlLabel } from '@mui/material';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import VolunteerActivismOutlinedIcon from '@mui/icons-material/VolunteerActivismOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import { enviarJSON, guardarSesion, mensajeError } from '../api';
import { useSesion } from '../App';
import Campo from '../componentes/Campo';
import Portada from '../componentes/Portada';

export default function Acceso() {
    const [identificador, setIdentificador] = useState('');
    const [contrasena, setContrasena] = useState('');
    const [recordarme, setRecordarme] = useState(false);
    const [error, setError] = useState('');
    const [enviando, setEnviando] = useState(false);
    const { setUsuario } = useSesion();
    const navegar = useNavigate();

    // Inicia sesión con usuario o correo y guarda el token recibido.
    async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setError('');
        setEnviando(true);
        try {
            const datos = await enviarJSON<Sesion>('/auth/login', 'POST', { identificador, contrasena, recordarme });
            guardarSesion(datos, recordarme);
            setUsuario(datos.usuario);
            navegar('/muro');
        } catch (err) {
            setError(mensajeError(err));
        } finally {
            setEnviando(false);
        }
    }

    return (
        <main className="autenticacion">
            <Portada />
            <section className="contenido-acceso">
                <p className="enlace-superior">¿Aún no tienes cuenta? <Link to="/registro">Crear una cuenta ↗</Link></p>
                <form className="form-acceso" onSubmit={manejarEnvio}>
                    <span className="icono-bienvenida"><VolunteerActivismOutlinedIcon /></span>
                    <h1>Qué bueno verte de nuevo</h1>
                    <p className="subtitulo">Ingresa y descubre lo bueno de tu comunidad.</p>
                    {error && <Alert severity="error" role="alert">{error}</Alert>}
                    <Campo titulo="Usuario o correo institucional" icono={<PersonOutlineIcon />} placeholder="Tu usuario o correo institucional" value={identificador} onChange={e => setIdentificador(e.target.value)} required autoComplete="username" />
                    <Campo titulo="Contraseña" clave placeholder="Ingresa tu contraseña" value={contrasena} onChange={e => setContrasena(e.target.value)} required autoComplete="current-password" />
                    <div className="opciones-acceso">
                        <FormControlLabel control={<Checkbox checked={recordarme} onChange={e => setRecordarme(e.target.checked)} size="small" />} label="Recordarme" />
                        <Link to="/recuperar-contrasena">Olvidé mi contraseña</Link>
                    </div>
                    <Button type="submit" variant="contained" fullWidth endIcon={<ArrowForwardIcon />} disabled={enviando}>{enviando ? 'Ingresando...' : 'Iniciar sesión'}</Button>
                    <p className="privacidad"><VerifiedUserOutlinedIcon /> Un espacio exclusivo para nuestra comunidad.</p>
                </form>
            </section>
        </main>
    );
}
