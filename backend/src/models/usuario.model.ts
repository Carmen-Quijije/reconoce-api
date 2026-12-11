export interface Carrera {
    id: number;
    nombre: string;
}

export interface DatosUsuario {
    nombre: string;
    usuario: string;
    correo: string;
    carreraId: number;
}

export interface Usuario extends DatosUsuario {
    id: number;
    rol: 'usuario' | 'admin';
    fotoUrl: string | null;
    contrasena: string;
    suspendida: number;
    creadoEn: string;
}

export type NuevoUsuario = DatosUsuario & Pick<Usuario, 'fotoUrl' | 'contrasena'>;

export type UsuarioPublico = Omit<Usuario, 'correo' | 'contrasena' | 'suspendida'> & {
    suspendida: boolean;
};

export interface Perfil extends UsuarioPublico {
    correo: string;
    carrera: string;
    recibidos: number;
    enviados: number;
}

export type PerfilGuardado = Usuario & Pick<Perfil, 'carrera' | 'recibidos' | 'enviados'>;

export interface Estadisticas {
    reconocimientos: number;
    personas: number;
}

export interface Sesion {
    token: string;
    expiraEn: number;
    usuario: UsuarioPublico;
}
