import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';

export default function Marca({ clara = false }: { clara?: boolean }) {
    return (
        <div className={'marca' + (clara ? ' marca-clara' : '')}>
            <span className="marca-icono"><MenuBookOutlinedIcon /></span>
            <span><strong>Reconoce</strong><small>TECNOLÓGICO LICEO CRISTIANO</small></span>
        </div>
    );
}
