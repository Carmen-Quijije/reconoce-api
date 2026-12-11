import type { FormEvent, MouseEvent } from 'react';
import type { Reconocimiento } from '../modelos';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { Avatar, Button, IconButton, Menu, MenuItem, TextField, InputAdornment, Badge, Alert } from '@mui/material';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import Marca from './Marca';
import { useSesion, useUsuario } from '../App';
import { limpiarSesion, obtenerJSON, mensajeError } from '../api';

export default function Layout() {
    const { setUsuario, avisar } = useSesion();
    const usuario = useUsuario();
    const [menu, setMenu] = useState<HTMLElement | null>(null);
    const [notificaciones, setNotificaciones] = useState<HTMLElement | null>(null);
    const [recibidos, setRecibidos] = useState<Reconocimiento[]>([]);
    const [cargandoAvisos, setCargandoAvisos] = useState(false);
    const [errorAvisos, setErrorAvisos] = useState('');
    const [buscar, setBuscar] = useState('');
    const [lateral, setLateral] = useState(false);
    const navegar = useNavigate();

    // Cierra la sesión en la API y elimina el token del navegador.
    async function cerrarSesion() {
        setMenu(null);
        try {
            await obtenerJSON('/auth/logout', { method: 'POST' });
            limpiarSesion();
            setUsuario(null);
            navegar('/login');
        } catch (err) {
            avisar(mensajeError(err));
        }
    }

    function buscarPersona(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        navegar('/muro' + (buscar.trim() ? '?buscar=' + encodeURIComponent(buscar.trim()) : ''));
    }

    async function abrirAvisos(evento: MouseEvent<HTMLButtonElement>) {
        setNotificaciones(evento.currentTarget);
        setCargandoAvisos(true);
        setErrorAvisos('');
        try {
            setRecibidos(await obtenerJSON<Reconocimiento[]>('/reconocimientos?vista=recibidos'));
        } catch (err) {
            setErrorAvisos(mensajeError(err));
        } finally {
            setCargandoAvisos(false);
        }
    }

    return (
        <div className="aplicacion">
            <header className="cabecera">
                <IconButton className="boton-menu" onClick={() => setLateral(!lateral)} aria-label="Abrir navegación"><MenuIcon /></IconButton>
                <Link to="/muro" className="enlace-marca"><Marca /></Link>
                <form onSubmit={buscarPersona} className="buscador">
                    <TextField
                        placeholder="Buscar personas de la comunidad"
                        value={buscar}
                        onChange={e => setBuscar(e.target.value)}
                        size="small"
                        fullWidth
                        slotProps={{
                            input: { startAdornment: <InputAdornment position="start"><SearchOutlinedIcon fontSize="small" /></InputAdornment> },
                            htmlInput: { 'aria-label': 'Buscar personas de la comunidad', maxLength: 100 }
                        }}
                    />
                </form>
                <div className="cuenta-cabecera">
                    <IconButton aria-label="Ver reconocimientos recibidos" onClick={abrirAvisos}><Badge color="primary"><NotificationsNoneOutlinedIcon /></Badge></IconButton>
                    <span className="separador-cabecera" />
                    <Button className="boton-cuenta" aria-label={'Abrir cuenta de ' + usuario.nombre} onClick={evento => setMenu(evento.currentTarget)} endIcon={<ExpandMoreIcon />}>
                        <Avatar src={usuario.fotoUrl || undefined}>{usuario.nombre[0]}</Avatar>
                        <span><strong>{usuario.nombre}</strong><small>{usuario.rol === 'admin' ? 'Administración' : 'Estudiante'}</small></span>
                    </Button>
                </div>
                <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
                    <MenuItem onClick={() => { setMenu(null); navegar('/perfil'); }}><PersonOutlineIcon fontSize="small" /> Mi perfil</MenuItem>
                    <MenuItem onClick={cerrarSesion}><LogoutOutlinedIcon fontSize="small" /> Cerrar sesión</MenuItem>
                </Menu>
                <Menu anchorEl={notificaciones} open={Boolean(notificaciones)} onClose={() => setNotificaciones(null)} slotProps={{ paper: { sx: { maxWidth: 350, p: 1 } } }}>
                    <div className="titulo-avisos">Lo que tu comunidad reconoce</div>
                    {cargandoAvisos && <MenuItem disabled>Cargando...</MenuItem>}
                    {errorAvisos && <Alert severity="error">{errorAvisos}</Alert>}
                    {!cargandoAvisos && !errorAvisos && recibidos.length === 0 && <MenuItem disabled>Aún no has recibido reconocimientos.</MenuItem>}
                    {recibidos.slice(0, 5).map(item => (
                        <MenuItem key={item.id} onClick={() => { setNotificaciones(null); navegar('/perfil'); }} sx={{ whiteSpace: 'normal' }}>
                            {item.autor.nombre} reconoció tu {item.cualidad.toLowerCase()}.
                        </MenuItem>
                    ))}
                </Menu>
            </header>
            <aside className={'barra-lateral' + (lateral ? ' abierta' : '')}>
                <small className="etiqueta-comunidad">MI COMUNIDAD</small>
                <nav onClick={() => setLateral(false)}>
                    <NavLink to="/muro"><GridViewOutlinedIcon /> Muro</NavLink>
                    <NavLink to="/perfil"><PersonOutlineIcon /> Mi perfil</NavLink>
                    {usuario.rol === 'admin' && <NavLink to="/administracion"><AdminPanelSettingsOutlinedIcon /> Cuentas</NavLink>}
                </nav>
                <div className="nota-lateral">
                    <AutoAwesomeOutlinedIcon />
                    <strong>Lo bueno merece ser reconocido.</strong>
                    <p>Un pequeño gesto puede hacer grande el día de alguien.</p>
                </div>
            </aside>
            {lateral && <button className="fondo-menu" aria-label="Cerrar navegación" onClick={() => setLateral(false)} />}
            <main className="contenido-principal"><Outlet /></main>
        </div>
    );
}
