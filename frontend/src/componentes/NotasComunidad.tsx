import type { Estadisticas } from '../modelos';
import VolunteerActivismOutlinedIcon from '@mui/icons-material/VolunteerActivismOutlined';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';
import FavoriteBorderOutlinedIcon from '@mui/icons-material/FavoriteBorderOutlined';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';

interface NotasProps {
    estadisticas?: Estadisticas | null;
    perfil?: boolean;
    cualidades?: string[];
}

export default function NotasComunidad({ estadisticas, perfil = false, cualidades = [] }: NotasProps) {
    if (perfil) {
        return (
            <aside className="nota-amarilla huella">
                <WorkspacePremiumOutlinedIcon />
                <h3>Tu huella en la comunidad</h3>
                <p>Estas son las cualidades que otros destacan de ti.</p>
                {cualidades.length ? cualidades.map(cualidad => <small key={cualidad}><AutoAwesomeOutlinedIcon /> {cualidad}</small>) : <p>Tu próxima buena acción puede inspirar un reconocimiento.</p>}
            </aside>
        );
    }

    return (
        <aside className="notas-comunidad">
            <div className="nota-azul">
                <h3><VolunteerActivismOutlinedIcon /> Juntos sumamos</h3>
                <p>Así se vive la gratitud en nuestro tecnológico.</p>
                <div className="estadisticas">
                    <div><strong>{estadisticas?.reconocimientos ?? '—'}</strong><small>reconocimientos</small></div>
                    <div><strong>{estadisticas?.personas ?? '—'}</strong><small>personas valoradas</small></div>
                </div>
                <small>En lo que va de este mes</small>
            </div>
            <div className="nota-amarilla">
                <WbSunnyOutlinedIcon />
                <h3>Tu gratitud deja huella</h3>
                <p>Sé auténtico y específico. Reconoce esa acción que marcó la diferencia para ti.</p>
                <small><FavoriteBorderOutlinedIcon /> Aquí nos tratamos con respeto.</small>
            </div>
        </aside>
    );
}
