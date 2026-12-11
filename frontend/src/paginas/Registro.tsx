import type { FormEvent, ChangeEvent } from 'react';
import type { Carrera } from '../modelos';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Alert, Avatar, Button, Checkbox, FormControlLabel, MenuItem, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutlined';
import AlternateEmailIcon from '@mui/icons-material/AlternateEmail';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { enviarJSON, obtenerJSON, leerFoto, mensajeError } from '../api';
import Campo from '../componentes/Campo';
import Portada from '../componentes/Portada';
import { useSesion } from '../App';

interface FormularioRegistro {
    nombre: string;
    correo: string;
    usuario: string;
    carreraId: number | '';
    contrasena: string;
    aceptaTerminos: boolean;
    fotoUrl: string | null;
}

export default function Registro() {
    const [datos, setDatos] = useState<FormularioRegistro>({ nombre: '', correo: '', usuario: '', carreraId: '', contrasena: '', aceptaTerminos: false, fotoUrl: null });
    const [carreras, setCarreras] = useState<Carrera[]>([]);
    const [error, setError] = useState('');
    const [enviando, setEnviando] = useState(false);
    const [terminos, setTerminos] = useState(false);
    const [codigo, setCodigo] = useState('');
    const [correoEnviado, setCorreoEnviado] = useState('');
    const [enviandoCodigo, setEnviandoCodigo] = useState(false);
    const [informacion, setInformacion] = useState('');
    const navegar = useNavigate();
    const { avisar } = useSesion();

    useEffect(() => {
        obtenerJSON<Carrera[]>('/carreras').then(setCarreras).catch(err => setError(mensajeError(err)));
    }, []);

    function cambiar<K extends keyof FormularioRegistro>(campo: K, valor: FormularioRegistro[K]) {
        setDatos(actual => ({ ...actual, [campo]: valor }));
    }

    async function seleccionarFoto(evento: ChangeEvent<HTMLInputElement>) {
        try {
            cambiar('fotoUrl', await leerFoto(evento.target.files?.[0]));
            setError('');
        } catch (err) {
            setError(mensajeError(err));
        }
        evento.target.value = '';
    }

    // Envía los datos y el código institucional para crear la cuenta.
    async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setError('');
        setEnviando(true);
        try {
            await enviarJSON('/auth/registrar', 'POST', { ...datos, codigo, carreraId: Number(datos.carreraId) });
            avisar('Tu cuenta está lista. Ya puedes iniciar sesión.');
            navegar('/login');
        } catch (err) {
            setError(mensajeError(err));
        } finally {
            setEnviando(false);
        }
    }

    // Solicita el código de verificación para el correo ingresado.
    async function enviarCodigo() {
        setError('');
        setEnviandoCodigo(true);
        try {
            const respuesta = await enviarJSON<{ mensaje: string; codigoLocal?: string }>('/auth/codigo-registro', 'POST', { correo: datos.correo });
            setCorreoEnviado(datos.correo.trim().toLowerCase());
            setCodigo('');
            setInformacion(respuesta.mensaje + (respuesta.codigoLocal ? ` Código de desarrollo local: ${respuesta.codigoLocal}` : ''));
        } catch (err) { setError(mensajeError(err)); }
        finally { setEnviandoCodigo(false); }
    }

    return (
        <main className="autenticacion registro">
            <Portada registro />
            <section className="contenido-registro">
                <p className="enlace-superior">¿Ya eres parte? <Link to="/login">Iniciar sesión ↗</Link></p>
                <form onSubmit={manejarEnvio} className="form-registro">
                    <h1>Crea tu cuenta</h1>
                    <p className="subtitulo">Nos alegra que te sumes al Tecnológico Liceo Cristiano.</p>
                    <p className="ayuda-registro">Completa tus datos. La foto de perfil es opcional.</p>
                    {error && <Alert severity="error">{error}</Alert>}
                    <Campo titulo="Nombre completo" icono={<PersonOutlineIcon />} placeholder="Tu nombre y apellido" required autoComplete="name" value={datos.nombre} onChange={e => cambiar('nombre', e.target.value)} inputProps={{ maxLength: 100 }} />
                    <Campo titulo="Correo institucional" type="email" icono={<MailOutlineIcon />} placeholder="nombre@tecnologicoliceocristiano.edu.ec" required autoComplete="email" value={datos.correo} onChange={e => cambiar('correo', e.target.value)} />
                    <small className="ayuda-campo">Usa el correo que te asignó el tecnológico.</small>
                    <Button type="button" variant="outlined" onClick={enviarCodigo} disabled={enviandoCodigo || !/^[^\s@]+@tecnologicoliceocristiano\.edu\.ec$/i.test(datos.correo.trim())}>{enviandoCodigo ? 'Enviando código...' : correoEnviado ? 'Reenviar código' : 'Enviar código de verificación'}</Button>
                    {informacion && <Alert severity="info">{informacion}</Alert>}
                    <Campo titulo="Código del correo institucional" required value={codigo} onChange={e => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))} autoComplete="one-time-code" placeholder="Ingresa los 6 dígitos" inputProps={{ inputMode: 'numeric', pattern: '[0-9]{6}', maxLength: 6 }} />
                    <div className="dos-columnas">
                        <Campo titulo="Nombre de usuario" icono={<AlternateEmailIcon />} placeholder="Elige tu usuario" required autoComplete="username" value={datos.usuario} onChange={e => cambiar('usuario', e.target.value)} inputProps={{ minLength: 8, maxLength: 20, pattern: '[a-zA-Z0-9._-]{8,20}' }} />
                        <Campo titulo="Carrera" select required value={datos.carreraId} onChange={e => cambiar('carreraId', Number(e.target.value))}>
                            <MenuItem value="" disabled>Selecciona tu carrera</MenuItem>
                            {carreras.map(carrera => <MenuItem key={carrera.id} value={carrera.id}>{carrera.nombre}</MenuItem>)}
                        </Campo>
                    </div>
                    <div className="campo">
                        <label>Foto de perfil</label>
                        <div className="subir-foto">
                            <Avatar src={datos.fotoUrl || undefined}><PhotoCameraOutlinedIcon /></Avatar>
                            <span><strong>Que tu comunidad te reconozca</strong><small>JPG o PNG · Máximo 5 MB</small></span>
                            <Button component="label" variant="outlined" endIcon={<FileUploadOutlinedIcon />}>Subir foto<input type="file" hidden accept="image/png,image/jpeg" onChange={seleccionarFoto} /></Button>
                        </div>
                    </div>
                    <Campo titulo="Contraseña" clave placeholder="Crea una contraseña segura" required autoComplete="new-password" value={datos.contrasena} onChange={e => cambiar('contrasena', e.target.value)} inputProps={{ minLength: 8 }} />
                    <small className="ayuda-campo">Usa al menos 8 caracteres, una letra y un número.</small>
                    <div className="aceptacion">
                        <FormControlLabel control={<Checkbox size="small" required checked={datos.aceptaTerminos} onChange={e => cambiar('aceptaTerminos', e.target.checked)} />} label="Acepto las normas de convivencia y la política de privacidad." />
                        <button className="enlace-texto" type="button" onClick={() => setTerminos(true)}>Leer condiciones</button>
                    </div>
                    <Button type="submit" fullWidth variant="contained" endIcon={<ArrowForwardIcon />} disabled={enviando}>{enviando ? 'Creando cuenta...' : 'Crear mi cuenta'}</Button>
                </form>
            </section>
            <Dialog open={terminos} onClose={() => setTerminos(false)}>
                <DialogTitle>Convivencia y privacidad</DialogTitle>
                <DialogContent><p>Publica agradecimientos auténticos y respetuosos. No compartas información sensible de otras personas ni contenido ofensivo.</p><p>Tu nombre, usuario, carrera, foto y reconocimientos son visibles para quienes inician sesión en la comunidad. El correo institucional se utiliza para tu cuenta y su recuperación.</p><p>Puedes modificar tu perfil y eliminar tus publicaciones. Para solicitar la eliminación de tu cuenta o resolver un problema, comunícate con la administración del tecnológico.</p></DialogContent>
                <DialogActions><Button onClick={() => setTerminos(false)}>Entendido</Button></DialogActions>
            </Dialog>
        </main>
    );
}
