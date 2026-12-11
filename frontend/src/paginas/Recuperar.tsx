import type { FormEvent } from 'react';
import type { RespuestaMensaje } from '../modelos';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Alert, Button } from '@mui/material';
import MailOutlineIcon from '@mui/icons-material/MailOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import VolunteerActivismOutlinedIcon from '@mui/icons-material/VolunteerActivismOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import Campo from '../componentes/Campo';
import Portada from '../componentes/Portada';
import { enviarJSON, mensajeError } from '../api';

export default function Recuperar() {
    const [parametros] = useSearchParams();
    const token = parametros.get('token');
    const [correo, setCorreo] = useState('');
    const [contrasena, setContrasena] = useState('');
    const [confirmacion, setConfirmacion] = useState('');
    const [error, setError] = useState('');
    const [respuesta, setRespuesta] = useState<RespuestaMensaje | null>(null);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        setRespuesta(null);
        setError('');
        setContrasena('');
        setConfirmacion('');
    }, [token]);

    // Solicita el enlace de recuperación o guarda la nueva contraseña.
    async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setError('');
        if (token && contrasena !== confirmacion) {
            setError('Las contraseñas no coinciden.');
            return;
        }
        setEnviando(true);
        try {
            const datos = token ? { token, contrasena, confirmacion } : { correo };
            setRespuesta(await enviarJSON<RespuestaMensaje>('/auth/' + (token ? 'restablecer-contrasena' : 'recuperar-contrasena'), 'POST', datos));
        } catch (err) {
            setError(mensajeError(err));
        } finally {
            setEnviando(false);
        }
    }

    return (
        <main className="autenticacion">
            <Portada recuperar />
            <section className="contenido-acceso">
                <p className="enlace-superior"><Link to="/login">Volver a iniciar sesión ↗</Link></p>
                <form className="form-acceso" onSubmit={manejarEnvio}>
                    <span className="icono-bienvenida"><VolunteerActivismOutlinedIcon /></span>
                    <h1>Recuperar contraseña</h1>
                    <p className="subtitulo">{token ? 'Ingresa tu nueva contraseña.' : 'Te enviaremos un enlace a tu correo institucional.'}</p>
                    {error && <Alert severity="error">{error}</Alert>}
                    {respuesta && <Alert severity="success">{respuesta.mensaje}</Alert>}
                    {respuesta?.enlaceLocal && <Alert severity="info">Modo de prueba local: <Link style={{ display: 'inline-block', fontWeight: 600 }} to={'/recuperar-contrasena' + new URL(respuesta.enlaceLocal).search}>abrir enlace de recuperación</Link>. Vence en 20 minutos.</Alert>}
                    {!(respuesta && token) && (
                        <>
                            {token ? (
                                <>
                                    <Campo titulo="Nueva contraseña" clave required placeholder="Nueva contraseña" autoComplete="new-password" value={contrasena} onChange={e => setContrasena(e.target.value)} inputProps={{ minLength: 8 }} />
                                    <Campo titulo="Confirmar contraseña" clave required placeholder="Confirma tu nueva contraseña" autoComplete="new-password" value={confirmacion} onChange={e => setConfirmacion(e.target.value)} inputProps={{ minLength: 8 }} />
                                </>
                            ) : <Campo titulo="Correo institucional" type="email" icono={<MailOutlineIcon />} required placeholder="Tu correo institucional" autoComplete="email" value={correo} onChange={e => setCorreo(e.target.value)} />}
                            <Button type="submit" fullWidth variant="contained" endIcon={<ArrowForwardIcon />} disabled={enviando}>{enviando ? 'Procesando...' : token ? 'Actualizar' : 'Enviar enlace'}</Button>
                        </>
                    )}
                    {respuesta && token && <Button component={Link} to="/login" variant="contained" fullWidth>Iniciar sesión</Button>}
                    <p className="privacidad"><VerifiedUserOutlinedIcon /> Un espacio exclusivo para nuestra comunidad.</p>
                </form>
            </section>
        </main>
    );
}
