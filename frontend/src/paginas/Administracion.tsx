import type { Usuario } from '../modelos';
import { useEffect, useState } from 'react';
import { Alert, Avatar, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material';
import { enviarJSON, obtenerJSON, mensajeError } from '../api';
import { useSesion, useUsuario } from '../App';

export default function Administracion() {
    const { avisar } = useSesion();
    const usuario = useUsuario();
    const [usuarios, setUsuarios] = useState<Usuario[]>([]);
    const [buscar, setBuscar] = useState('');
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(true);
    const [accion, setAccion] = useState<{ persona: Usuario; tipo: 'suspender' | 'eliminar' } | null>(null);
    const [ocupado, setOcupado] = useState(false);
    const [errorAccion, setErrorAccion] = useState('');
    const [intento, setIntento] = useState(0);

    useEffect(() => {
        let activo = true;
        setCargando(true);
        setError('');
        obtenerJSON<Usuario[]>('/usuarios').then(datos => { if (activo) setUsuarios(datos); })
            .catch(err => { if (activo) setError(mensajeError(err)); })
            .finally(() => { if (activo) setCargando(false); });
        return () => { activo = false; };
    }, [intento]);

    function proponer(persona: Usuario, tipo: 'suspender' | 'eliminar') {
        setErrorAccion('');
        setAccion({ persona, tipo });
    }

    // Ejecuta la suspensión, reactivación o eliminación de la cuenta seleccionada.
    async function confirmar() {
        if (!accion) return;
        setOcupado(true);
        setErrorAccion('');
        try {
            const { persona, tipo } = accion;
            if (tipo === 'eliminar') {
                await obtenerJSON('/usuarios/' + persona.id, { method: 'DELETE' });
                setUsuarios(actual => actual.filter(item => item.id !== persona.id));
                avisar('La cuenta fue eliminada.');
            } else {
                const actualizada = await enviarJSON<Usuario>('/usuarios/' + persona.id + '/suspension', 'PATCH', { suspendida: !persona.suspendida });
                setUsuarios(actual => actual.map(item => item.id === persona.id ? actualizada : item));
                avisar(actualizada.suspendida ? 'La cuenta fue suspendida.' : 'La cuenta fue reactivada.');
            }
            setAccion(null);
        } catch (err) {
            setErrorAccion(mensajeError(err));
        } finally {
            setOcupado(false);
        }
    }

    const visibles = usuarios.filter(persona => [persona.nombre, persona.usuario].some(texto => texto.toLowerCase().includes(buscar.toLowerCase())));

    return (
        <div className="pagina-administracion">
            <div className="titulo-pagina"><h1>Cuentas de la comunidad</h1><p>Administra el acceso y cuida nuestro espacio de reconocimiento.</p></div>
            <TextField label="Buscar por nombre o usuario" size="small" value={buscar} onChange={e => setBuscar(e.target.value)} fullWidth sx={{ mb: 3 }} />
            {cargando && <div className="cargando"><CircularProgress aria-label="Cargando cuentas" /></div>}
            {error && <Alert severity="error" action={<Button onClick={() => setIntento(actual => actual + 1)}>Reintentar</Button>}>{error}</Alert>}
            {!cargando && !error && !visibles.length && <div className="tarjeta vacio">No encontramos cuentas con ese nombre.</div>}
            {!cargando && !error && visibles.map(persona => (
                <article className="tarjeta fila-cuenta" key={persona.id}>
                    <Avatar src={persona.fotoUrl || undefined}>{persona.nombre[0]}</Avatar>
                    <div><strong>{persona.nombre}</strong><small>@{persona.usuario}</small></div>
                    <Chip size="small" label={persona.rol === 'admin' ? 'Administración' : persona.suspendida ? 'Suspendida' : 'Activa'} color={persona.suspendida ? 'warning' : 'default'} />
                    {persona.id !== usuario.id && persona.rol !== 'admin' && <div className="acciones-cuenta"><Button onClick={() => proponer(persona, 'suspender')}>{persona.suspendida ? 'Reactivar' : 'Suspender'}</Button><Button color="error" onClick={() => proponer(persona, 'eliminar')}>Eliminar</Button></div>}
                </article>
            ))}
            <Dialog open={Boolean(accion)} onClose={() => !ocupado && setAccion(null)}>
                <DialogTitle>{accion?.tipo === 'eliminar' ? 'Eliminar cuenta' : accion?.persona.suspendida ? 'Reactivar cuenta' : 'Suspender cuenta'}</DialogTitle>
                <DialogContent>
                    {errorAccion && <Alert severity="error">{errorAccion}</Alert>}
                    <p>{accion?.persona.nombre}</p>
                    {accion?.tipo === 'eliminar' ? 'Se eliminarán la cuenta, sus publicaciones y sus reacciones. Esta acción no se puede deshacer.' : accion?.persona.suspendida ? 'La persona podrá volver a iniciar sesión.' : 'La persona perderá el acceso y sus sesiones actuales se cerrarán.'}
                </DialogContent>
                <DialogActions><Button disabled={ocupado} onClick={() => setAccion(null)}>Cancelar</Button><Button disabled={ocupado} onClick={confirmar} color={accion?.tipo === 'eliminar' ? 'error' : 'primary'}>Confirmar</Button></DialogActions>
            </Dialog>
        </div>
    );
}
