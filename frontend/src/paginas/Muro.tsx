import type { FormEvent } from 'react';
import type { Carrera, Usuario, Reconocimiento, Estadisticas } from '../modelos';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Alert, Autocomplete, Avatar, Button, MenuItem, TextField, Tabs, Tab } from '@mui/material';
import EsqueletoTarjetas from '../componentes/EsqueletoTarjetas';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutlined';
import { useSesion, useUsuario } from '../App';
import { enviarJSON, obtenerJSON, mensajeError } from '../api';
import TarjetaReconocimiento from '../componentes/TarjetaReconocimiento';
import NotasComunidad from '../componentes/NotasComunidad';

export default function Muro() {
    const { avisar } = useSesion();
    const usuario = useUsuario();
    const [parametros] = useSearchParams();
    const buscar = parametros.get('buscar') || '';
    const [vista, setVista] = useState('todos');
    const [orden, setOrden] = useState('recientes');
    const [usuarios, setUsuarios] = useState<Usuario[]>([]);
    const [carreras, setCarreras] = useState<Carrera[]>([]);
    const [items, setItems] = useState<Reconocimiento[]>([]);
    const [estadisticas, setEstadisticas] = useState<Estadisticas | null>(null);
    const [destinatario, setDestinatario] = useState<Usuario | null>(null);
    const [mensaje, setMensaje] = useState('');
    const [cualidad, setCualidad] = useState('Amabilidad');
    const [error, setError] = useState('');
    const [errorFormulario, setErrorFormulario] = useState('');
    const [cargando, setCargando] = useState(true);
    const [enviando, setEnviando] = useState(false);
    const [intento, setIntento] = useState(0);

    // Carga las personas, carreras, publicaciones y estadísticas según los filtros.
    useEffect(() => {
        let activo = true;
        setCargando(true);
        setError('');
        Promise.all([
            obtenerJSON<Usuario[]>('/usuarios'), obtenerJSON<Carrera[]>('/carreras'),
            obtenerJSON<Reconocimiento[]>('/reconocimientos?vista=' + vista + '&buscar=' + encodeURIComponent(buscar)),
            obtenerJSON<Estadisticas>('/estadisticas')
        ]).then(([personas, listaCarreras, publicaciones, totales]) => {
            if (!activo) return;
            setUsuarios(personas.filter(persona => persona.id !== usuario.id && !persona.suspendida));
            setCarreras(listaCarreras);
            setItems(publicaciones);
            setEstadisticas(totales);
        }).catch(err => { if (activo) setError(mensajeError(err)); })
          .finally(() => { if (activo) setCargando(false); });
        return () => { activo = false; };
    }, [vista, buscar, usuario.id, intento]);

    // Publica el reconocimiento y vuelve a cargar el muro.
    async function publicar(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        if (!destinatario) {
            setErrorFormulario('Selecciona a la persona que quieres reconocer.');
            return;
        }
        setEnviando(true);
        setErrorFormulario('');
        try {
            await enviarJSON('/reconocimientos', 'POST', { destinatarioId: destinatario.id, mensaje, cualidad });
            setMensaje('');
            setDestinatario(null);
            setIntento(actual => actual + 1);
            avisar('Tu reconocimiento ya es parte de nuestra comunidad.');
        } catch (err) {
            setErrorFormulario(mensajeError(err));
        } finally {
            setEnviando(false);
        }
    }

    function actualizar(item: Reconocimiento) {
        setItems(actuales => actuales.map(actual => actual.id === item.id ? item : actual));
    }

    const ordenados = [...items].sort((a, b) => orden === 'anteriores' ? a.creadoEn.localeCompare(b.creadoEn) : b.creadoEn.localeCompare(a.creadoEn));

    return (
        <div className="pagina-muro">
            <div className="titulo-pagina"><h1>Lo bueno de nuestra comunidad</h1><p>Agradece un gesto. Celebra a alguien. Inspira a los demás.</p></div>
            <div className="columnas-muro">
                <section>
                    <form className="tarjeta formulario-reconocimiento" onSubmit={publicar}>
                        <h2>¿A quién quieres reconocer hoy?</h2>
                        {errorFormulario && <Alert severity="error">{errorFormulario}</Alert>}
                        <label htmlFor="destinatario">Para</label>
                        <Autocomplete
                            id="destinatario" options={usuarios} value={destinatario} onChange={(evento, valor) => setDestinatario(valor)}
                            getOptionLabel={persona => persona.nombre + '  @' + persona.usuario}
                            isOptionEqualToValue={(a, b) => a.id === b.id}
                            noOptionsText="No encontramos personas"
                            renderOption={(props, persona) => { const { key, ...resto } = props; return <li key={key} {...resto}><Avatar src={persona.fotoUrl || undefined} sx={{ width: 25, height: 25, mr: 1 }}>{persona.nombre[0]}</Avatar>{persona.nombre} <small className="usuario-opcion">@{persona.usuario}</small></li>; }}
                            renderInput={params => <TextField {...params} placeholder="Busca a alguien de tu comunidad" size="small" />}
                        />
                        <label htmlFor="mensaje">Tu reconocimiento</label>
                        <TextField id="mensaje" placeholder="Cuéntanos qué hizo especial esta persona..." multiline minRows={3} fullWidth value={mensaje} required onChange={e => setMensaje(e.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} />
                        <div className="contador-mensaje">{mensaje.length} / 500</div>
                        <div className="pie-publicar">
                            <span><PeopleOutlineIcon /> Visible para la comunidad</span>
                            <TextField select size="small" value={cualidad} onChange={e => setCualidad(e.target.value)} slotProps={{ htmlInput: { 'aria-label': 'Cualidad a reconocer' } }} aria-label="Cualidad a reconocer" className="selector-cualidad">
                                {['Amabilidad', 'Compañerismo', 'Generosidad', 'Compromiso', 'Ética'].map(valor => <MenuItem key={valor} value={valor}>{valor}</MenuItem>)}
                            </TextField>
                            <Button type="submit" variant="contained" endIcon={<AutoAwesomeOutlinedIcon />} disabled={enviando || cargando}>{enviando ? 'Publicando...' : 'Publicar reconocimiento'}</Button>
                        </div>
                    </form>
                    <div className="filtros">
                        <Tabs value={vista} onChange={(evento, valor) => setVista(valor)}><Tab value="todos" label="Todos los reconocimientos" /><Tab value="carrera" label="Mi carrera" /></Tabs>
                        <select aria-label="Orden de reconocimientos" value={orden} onChange={e => setOrden(e.target.value)}><option value="recientes">Más recientes</option><option value="anteriores">Más antiguos</option></select>
                    </div>
                    {buscar && <p className="resultado-busqueda">Reconocimientos de personas que coinciden con «{buscar}»</p>}
                    {cargando && <EsqueletoTarjetas cantidad={2} />}
                    {error && <Alert severity="error" action={<Button onClick={() => setIntento(actual => actual + 1)}>Reintentar</Button>}>{error}</Alert>}
                    {!cargando && !error && !items.length && <div className="tarjeta vacio"><AutoAwesomeOutlinedIcon /><h3>{buscar ? 'No encontramos reconocimientos' : 'El próximo agradecimiento puede ser tuyo'}</h3><p>{buscar ? 'Prueba con otro nombre o usuario.' : 'Reconoce a alguien y comparte lo bueno de tu comunidad.'}</p></div>}
                    {!cargando && !error && ordenados.map(item => <TarjetaReconocimiento key={item.id} item={item} carreras={carreras} onActualizar={actualizar} onEliminar={() => setIntento(actual => actual + 1)} />)}
                    <p className="pie-muro">Cada reconocimiento construye una mejor comunidad.</p>
                </section>
                <NotasComunidad estadisticas={estadisticas} />
            </div>
        </div>
    );
}
