import type { ChangeEvent, FormEvent } from 'react';
import type { Carrera, PerfilUsuario } from '../modelos';
import { useEffect, useState } from 'react';
import { Alert, Avatar, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem } from '@mui/material';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import Campo from './Campo';
import { enviarJSON, leerFoto, mensajeError } from '../api';

interface EditarPerfilProps {
    abierto: boolean;
    perfil: PerfilUsuario;
    carreras: Carrera[];
    onCerrar: () => void;
    onGuardar: (persona: PerfilUsuario) => void;
}

export default function EditarPerfil({ abierto, perfil, carreras, onCerrar, onGuardar }: EditarPerfilProps) {
    const [datos, setDatos] = useState(perfil);
    const [error, setError] = useState('');
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        if (abierto) {
            setDatos(perfil);
            setError('');
        }
    }, [abierto, perfil]);

    function cambiar<K extends keyof PerfilUsuario>(campo: K, valor: PerfilUsuario[K]) {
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

    // Guarda los cambios del perfil y actualiza los datos de la pantalla.
    async function guardar(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setEnviando(true);
        setError('');
        try {
            const actualizada = await enviarJSON<PerfilUsuario>('/perfil', 'PATCH', {
                nombre: datos.nombre, usuario: datos.usuario, correo: datos.correo,
                carreraId: Number(datos.carreraId), fotoUrl: datos.fotoUrl
            });
            onGuardar(actualizada);
            onCerrar();
        } catch (err) {
            setError(mensajeError(err));
        } finally {
            setEnviando(false);
        }
    }

    return (
        <Dialog open={abierto} onClose={() => !enviando && onCerrar()} fullWidth maxWidth="sm">
            <form onSubmit={guardar}>
                <DialogTitle>Editar mi perfil</DialogTitle>
                <DialogContent className="editar-perfil">
                    {error && <Alert severity="error">{error}</Alert>}
                    <div className="foto-editar">
                        <Avatar src={datos.fotoUrl || undefined} sx={{ width: 70, height: 70 }}>{datos.nombre[0]}</Avatar>
                        <Button component="label" startIcon={<PhotoCameraOutlinedIcon />}>Cambiar foto<input hidden type="file" accept="image/jpeg,image/png" onChange={seleccionarFoto} /></Button>
                        <Button onClick={() => cambiar('fotoUrl', null)} disabled={!datos.fotoUrl}>Quitar foto</Button>
                    </div>
                    <Campo titulo="Nombre completo" required value={datos.nombre} onChange={e => cambiar('nombre', e.target.value)} inputProps={{ maxLength: 100 }} />
                    <Campo titulo="Nombre de usuario" required value={datos.usuario} onChange={e => cambiar('usuario', e.target.value)} inputProps={{ minLength: 8, maxLength: 20 }} />
                    <Campo titulo="Correo institucional" required type="email" value={datos.correo} onChange={e => cambiar('correo', e.target.value)} />
                    <Campo titulo="Carrera" select required value={datos.carreraId} onChange={e => cambiar('carreraId', Number(e.target.value))}>
                        {carreras.map(carrera => <MenuItem key={carrera.id} value={carrera.id}>{carrera.nombre}</MenuItem>)}
                    </Campo>
                </DialogContent>
                <DialogActions><Button onClick={onCerrar} disabled={enviando}>Cancelar</Button><Button type="submit" variant="contained" disabled={enviando}>{enviando ? 'Guardando...' : 'Guardar cambios'}</Button></DialogActions>
            </form>
        </Dialog>
    );
}
