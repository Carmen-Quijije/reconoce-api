import type { FormEvent } from 'react';
import type { Carrera, Reconocimiento, TipoReaccion } from '../modelos';
import { useState } from 'react';
import { Alert, Avatar, Button, Chip, IconButton, Menu, MenuItem, Rating, Dialog, DialogTitle, DialogContent, DialogActions, TextField } from '@mui/material';
import FavoriteBorderOutlinedIcon from '@mui/icons-material/FavoriteBorderOutlined';
import FavoriteIcon from '@mui/icons-material/Favorite';
import StarBorderRoundedIcon from '@mui/icons-material/StarBorderRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import { enviarJSON, obtenerJSON, mensajeError } from '../api';
import { useUsuario } from '../App';

interface TarjetaProps {
    item: Reconocimiento;
    carreras: Carrera[];
    perfil?: boolean;
    onActualizar: (item: Reconocimiento) => void;
    onEliminar: (id: number) => void;
}

export default function TarjetaReconocimiento({ item, carreras, perfil = false, onActualizar, onEliminar }: TarjetaProps) {
    const usuario = useUsuario();
    const [menu, setMenu] = useState<HTMLElement | null>(null);
    const [editar, setEditar] = useState(false);
    const [eliminar, setEliminar] = useState(false);
    const [mensaje, setMensaje] = useState(item.mensaje);
    const [cualidad, setCualidad] = useState(item.cualidad);
    const [ocupado, setOcupado] = useState(false);
    const [error, setError] = useState('');
    const propio = item.autorId === usuario.id;
    const carrera = carreras.find(c => c.id === item.autor.carreraId)?.nombre || '';
    const fecha = new Intl.DateTimeFormat('es-EC', { day: 'numeric', month: 'short' }).format(new Date(item.creadoEn));

    // Envía la reacción y actualiza los contadores de la tarjeta.
    async function reaccionar(tipo: TipoReaccion, datos: { activa: boolean } | { valor: number }) {
        setOcupado(true);
        setError('');
        try {
            onActualizar(await enviarJSON<Reconocimiento>('/reconocimientos/' + item.id + '/' + tipo, 'PUT', datos));
        } catch (err) {
            setError(mensajeError(err));
        } finally {
            setOcupado(false);
        }
    }

    async function guardar(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setOcupado(true);
        setError('');
        try {
            onActualizar(await enviarJSON<Reconocimiento>('/reconocimientos/' + item.id, 'PATCH', { mensaje, cualidad }));
            setEditar(false);
        } catch (err) {
            setError(mensajeError(err));
        } finally {
            setOcupado(false);
        }
    }

    async function confirmarEliminar() {
        setOcupado(true);
        setError('');
        try {
            await obtenerJSON('/reconocimientos/' + item.id, { method: 'DELETE' });
            setEliminar(false);
            onEliminar(item.id);
        } catch (err) {
            setError(mensajeError(err));
        } finally {
            setOcupado(false);
        }
    }

    return (
        <article className="tarjeta reconocimiento">
            <div className="autor-reconocimiento">
                <Avatar src={item.autor.fotoUrl || undefined}>{item.autor.nombre[0]}</Avatar>
                <div><strong>{item.autor.nombre}</strong><small>{carrera} · {fecha}{item.editadoEn ? ' · Editado' : ''}</small></div>
                {propio && <IconButton size="small" aria-label="Opciones del reconocimiento" onClick={e => setMenu(e.currentTarget)}><MoreHorizIcon /></IconButton>}
            </div>
            <div className="destinatario-reconocimiento">
                <Avatar src={item.destinatario.fotoUrl || undefined}>{item.destinatario.nombre[0]}</Avatar>
                <span>reconoce a <strong>{item.destinatario.nombre}</strong></span>
            </div>
            <p className="mensaje-reconocimiento">{item.mensaje}</p>
            <div className="detalle-reconocimiento">
                <Chip size="small" icon={<AutoAwesomeOutlinedIcon />} label={item.cualidad} />
                {perfil && <small>{item.valoraciones ? item.valoracion?.toFixed(1) + ' de 5 · ' + item.valoraciones + ' valoraciones' : 'Aún sin valoraciones'}</small>}
            </div>
            {error && !editar && !eliminar && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
            <div className="reacciones">
                <Button size="small" startIcon={item.meGustaActivo ? <FavoriteIcon /> : <FavoriteBorderOutlinedIcon />} disabled={ocupado} onClick={() => reaccionar('me-gusta', { activa: !item.meGustaActivo })} aria-pressed={item.meGustaActivo}>Me gusta · {item.meGusta}</Button>
                {perfil ? (
                    <div className="valoracion">
                        <small>{propio ? 'Valoración de la comunidad' : 'Tu valoración'}</small>
                        <Rating name={'valoracion-' + item.id} value={propio ? item.valoracion || 0 : item.miValoracion} precision={propio ? 0.5 : 1} readOnly={propio} disabled={ocupado} size="small" getLabelText={valor => valor + (valor === 1 ? ' estrella' : ' estrellas')} onChange={(evento, valor) => reaccionar('valoracion', { valor: valor || 0 })} />
                    </div>
                ) : (
                    <Button className="sumarse" size="small" disabled={ocupado || propio} onClick={() => reaccionar('estrella', { activa: !item.estrellaActiva })} aria-pressed={item.estrellaActiva}>
                        <span>{propio ? 'Se sumaron' : item.estrellaActiva ? 'Te sumaste' : 'Súmate al reconocimiento'}</span>
                        {item.estrellaActiva ? <StarRoundedIcon /> : <StarBorderRoundedIcon />}
                        <small>{item.estrellas} {item.estrellas === 1 ? 'persona' : 'personas'}</small>
                    </Button>
                )}
            </div>
            <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
                <MenuItem onClick={() => { setMenu(null); setError(''); setMensaje(item.mensaje); setCualidad(item.cualidad); setEditar(true); }}>Editar reconocimiento</MenuItem>
                <MenuItem onClick={() => { setMenu(null); setError(''); setEliminar(true); }} sx={{ color: 'error.main' }}>Eliminar reconocimiento</MenuItem>
            </Menu>
            <Dialog open={editar} onClose={() => !ocupado && setEditar(false)} fullWidth maxWidth="sm">
                <form onSubmit={guardar}>
                    <DialogTitle>Editar reconocimiento</DialogTitle>
                    <DialogContent>
                        {error && <Alert severity="error">{error}</Alert>}
                        <TextField label="Tu reconocimiento" multiline minRows={4} fullWidth required value={mensaje} onChange={e => setMensaje(e.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} sx={{ mt: 2 }} helperText={mensaje.length + ' / 500'} />
                        <TextField select label="Cualidad" fullWidth value={cualidad} onChange={e => setCualidad(e.target.value)} sx={{ mt: 2 }}>
                            {['Amabilidad', 'Compañerismo', 'Generosidad', 'Compromiso', 'Ética'].map(valor => <MenuItem key={valor} value={valor}>{valor}</MenuItem>)}
                        </TextField>
                    </DialogContent>
                    <DialogActions><Button onClick={() => setEditar(false)} disabled={ocupado}>Cancelar</Button><Button type="submit" variant="contained" disabled={ocupado}>Guardar cambios</Button></DialogActions>
                </form>
            </Dialog>
            <Dialog open={eliminar} onClose={() => !ocupado && setEliminar(false)}>
                <DialogTitle>¿Eliminar este reconocimiento?</DialogTitle>
                <DialogContent>{error && <Alert severity="error">{error}</Alert>}Se eliminará la publicación y sus reacciones. Esta acción no se puede deshacer.</DialogContent>
                <DialogActions><Button onClick={() => setEliminar(false)} disabled={ocupado}>Cancelar</Button><Button color="error" onClick={confirmarEliminar} disabled={ocupado}>Eliminar</Button></DialogActions>
            </Dialog>
        </article>
    );
}
