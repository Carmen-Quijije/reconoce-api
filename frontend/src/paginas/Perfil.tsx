import type { PerfilUsuario, Carrera, Reconocimiento } from '../modelos';
import { useEffect, useState } from 'react';
import { Alert, Avatar, Button, CircularProgress, Tabs, Tab } from '@mui/material';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import { obtenerJSON, mensajeError } from '../api';
import { useSesion } from '../App';
import TarjetaReconocimiento from '../componentes/TarjetaReconocimiento';
import NotasComunidad from '../componentes/NotasComunidad';
import EditarPerfil from '../componentes/EditarPerfil';

export default function Perfil() {
    const { setUsuario, avisar } = useSesion();
    const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
    const [carreras, setCarreras] = useState<Carrera[]>([]);
    const [recibidos, setRecibidos] = useState<Reconocimiento[]>([]);
    const [enviados, setEnviados] = useState<Reconocimiento[]>([]);
    const [vista, setVista] = useState('recibidos');
    const [orden, setOrden] = useState('recientes');
    const [editar, setEditar] = useState(false);
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(true);
    const [intento, setIntento] = useState(0);

    // Carga el perfil y sus reconocimientos recibidos y enviados.
    useEffect(() => {
        let activo = true;
        setCargando(true);
        setError('');
        Promise.all([obtenerJSON<PerfilUsuario>('/perfil'), obtenerJSON<Carrera[]>('/carreras'), obtenerJSON<Reconocimiento[]>('/reconocimientos?vista=recibidos'), obtenerJSON<Reconocimiento[]>('/reconocimientos?vista=enviados')])
            .then(([persona, listaCarreras, listaRecibidos, listaEnviados]) => {
                if (!activo) return;
                setPerfil(persona);
                setCarreras(listaCarreras);
                setRecibidos(listaRecibidos);
                setEnviados(listaEnviados);
            })
            .catch(err => { if (activo) setError(mensajeError(err)); })
            .finally(() => { if (activo) setCargando(false); });
        return () => { activo = false; };
    }, [intento]);

    function actualizar(item: Reconocimiento) {
        setRecibidos(actuales => actuales.map(actual => actual.id === item.id ? item : actual));
        setEnviados(actuales => actuales.map(actual => actual.id === item.id ? item : actual));
    }

    function guardar(persona: PerfilUsuario) {
        setPerfil(persona);
        setUsuario(persona);
        setIntento(actual => actual + 1);
        avisar('Tu perfil fue actualizado.');
    }

    if (cargando) return <div className="cargando"><CircularProgress aria-label="Cargando perfil" /></div>;
    if (error) return <Alert severity="error" action={<Button onClick={() => setIntento(actual => actual + 1)}>Reintentar</Button>}>{error}</Alert>;
    if (!perfil) return null;

    const items = [...(vista === 'recibidos' ? recibidos : enviados)].sort((a, b) => orden === 'anteriores' ? a.creadoEn.localeCompare(b.creadoEn) : b.creadoEn.localeCompare(a.creadoEn));
    const cualidades = [...new Set(recibidos.map(item => item.cualidad))];
    const desde = new Intl.DateTimeFormat('es-EC', { month: 'long', year: 'numeric' }).format(new Date(perfil.creadoEn));

    return (
        <div className="pagina-perfil">
            <section className="tarjeta resumen-perfil">
                <div className="banner-perfil"><small>ORGULLO DE PERTENECER</small><h2>Las buenas acciones nos conectan.</h2><AutoAwesomeOutlinedIcon /></div>
                <div className="identidad-perfil">
                    <Avatar src={perfil.fotoUrl || undefined}>{perfil.nombre[0]}</Avatar>
                    <div><h1>{perfil.nombre} <VerifiedOutlinedIcon /></h1><p>@{perfil.usuario} · {perfil.rol === 'admin' ? 'Administración' : 'Estudiante'}</p><small><SchoolOutlinedIcon /> {perfil.carrera}</small></div>
                    <Button variant="outlined" endIcon={<EditOutlinedIcon />} onClick={() => setEditar(true)}>Editar perfil</Button>
                </div>
                <div className="totales-perfil">
                    <span><strong>{perfil.recibidos}</strong> reconocimientos recibidos</span>
                    <span><strong>{perfil.enviados}</strong> reconocimientos enviados</span>
                    <small><CalendarMonthOutlinedIcon /> Desde {desde}</small>
                </div>
            </section>
            <div className="columnas-perfil">
                <section>
                    <Tabs value={vista} onChange={(evento, valor) => setVista(valor)} className="pestanas-perfil"><Tab label={'Recibidos · ' + perfil.recibidos} value="recibidos" /><Tab label={'Enviados · ' + perfil.enviados} value="enviados" /></Tabs>
                    <div className="cabecera-lista-perfil"><h2>{vista === 'recibidos' ? 'Lo que tu comunidad valora de ti' : 'Lo que valoras de tu comunidad'}</h2><select aria-label="Orden de reconocimientos" value={orden} onChange={e => setOrden(e.target.value)}><option value="recientes">Más recientes</option><option value="anteriores">Más antiguos</option></select></div>
                    {!items.length && <div className="tarjeta vacio"><AutoAwesomeOutlinedIcon /><h3>{vista === 'recibidos' ? 'Tu historia de gratitud está comenzando' : 'Aún no has enviado reconocimientos'}</h3><p>{vista === 'recibidos' ? 'Aquí aparecerán los reconocimientos de tu comunidad.' : 'Publica tu primer agradecimiento desde el muro.'}</p></div>}
                    {items.map(item => <TarjetaReconocimiento key={item.id} item={item} carreras={carreras} perfil onActualizar={actualizar} onEliminar={() => setIntento(actual => actual + 1)} />)}
                </section>
                <aside className="notas-perfil">
                    <div className="tarjeta sobre-mi"><h3>Sobre mí</h3><dl><dt>NOMBRE COMPLETO</dt><dd>{perfil.nombre}</dd><dt>CORREO INSTITUCIONAL</dt><dd>{perfil.correo}</dd><dt>CARRERA</dt><dd>{perfil.carrera}</dd><dt>INSTITUCIÓN</dt><dd>Tecnológico Liceo Cristiano</dd></dl></div>
                    <NotasComunidad perfil cualidades={cualidades} />
                </aside>
            </div>
            <EditarPerfil abierto={editar} perfil={perfil} carreras={carreras} onCerrar={() => setEditar(false)} onGuardar={guardar} />
        </div>
    );
}
