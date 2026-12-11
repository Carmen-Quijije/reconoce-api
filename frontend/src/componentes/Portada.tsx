import { Avatar } from '@mui/material';
import FavoriteBorderOutlinedIcon from '@mui/icons-material/FavoriteBorderOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import Marca from './Marca';

export default function Portada({ registro = false, recuperar = false }: { registro?: boolean; recuperar?: boolean }) {
    if (registro) {
        return (
            <aside className="portada-registro">
                <Marca clara />
                <div className="portada-registro-texto">
                    <span className="leyenda"><AutoAwesomeOutlinedIcon fontSize="small" /> AQUÍ, CADA PERSONA CUENTA</span>
                    <h1>Tu comunidad.<br />Tu lugar para<br />reconocer.</h1>
                    <p>Crea tu perfil y empieza a celebrar las acciones que nos inspiran a ser mejores.</p>
                </div>
                <div className="foto-registro" role="img" aria-label="Estudiantes compartiendo sus apuntes en el campus" />
                <p className="pie-registro"><FavoriteBorderOutlinedIcon /> Amabilidad, compañerismo y gratitud.<br />Eso también nos hace comunidad.</p>
            </aside>
        );
    }

    return (
        <aside className="portada-acceso">
            <div className="foto-campus" role="img" aria-label="Comunidad del Tecnológico Liceo Cristiano en el campus" />
            {!recuperar && (
                <div className="portada-acceso-texto">
                    <span className="leyenda"><AutoAwesomeOutlinedIcon fontSize="small" /> UNA COMUNIDAD QUE RECONOCE</span>
                    <h1>Los pequeños gestos<br />hacen la diferencia.</h1>
                    <p>Un espacio para agradecer, valorar y celebrar a quienes hacen especial nuestro tecnológico.</p>
                    <div className="gesto">
                        <Avatar src="/imagenes/pedro.svg" />
                        <span><strong>Hoy alguien hizo tu día mejor.</strong><small>Hazle saber cuánto lo valoras.</small></span>
                        <FavoriteBorderOutlinedIcon />
                    </div>
                </div>
            )}
        </aside>
    );
}
