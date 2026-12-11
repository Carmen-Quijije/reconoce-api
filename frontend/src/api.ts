import type { Sesion } from './modelos';

export function obtenerToken(): string | null {
    return sessionStorage.getItem('reconoce-token') || localStorage.getItem('reconoce-token');
}

// Guarda el token según la opción Recordarme.
export function guardarSesion(datos: Sesion, recordar: boolean): void {
    limpiarSesion();
    const almacen = recordar ? localStorage : sessionStorage;
    almacen.setItem('reconoce-token', datos.token);
}

export function limpiarSesion(): void {
    sessionStorage.removeItem('reconoce-token');
    localStorage.removeItem('reconoce-token');
}

export class ErrorApi extends Error {
    constructor(mensaje: string, public status: number) {
        super(mensaje);
    }
}

export function mensajeError(error: unknown): string {
    return error instanceof Error ? error.message : 'No se pudo completar la solicitud.';
}

// Consulta la API con el token y detecta sesiones vencidas.
export async function obtenerJSON<T = void>(ruta: string, opciones: RequestInit = {}): Promise<T> {
    const token = obtenerToken();
    const respuesta = await fetch('/api' + ruta, {
        ...opciones,
        headers: {
            ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
            ...(token ? { Authorization: 'Bearer ' + token } : {}),
            ...opciones.headers
        }
    });
    if (respuesta.status === 204) return undefined as T;
    const datos: unknown = await respuesta.json();
    if (!respuesta.ok) {
        const mensaje = typeof datos === 'object' && datos !== null && 'mensaje' in datos && typeof datos.mensaje === 'string'
            ? datos.mensaje : 'No se pudo completar la solicitud.';
        if (respuesta.status === 401 && token && !ruta.startsWith('/auth/')) {
            limpiarSesion();
            window.dispatchEvent(new Event('sesion-vencida'));
        }
        throw new ErrorApi(mensaje, respuesta.status);
    }
    return datos as T;
}

export function enviarJSON<T = void>(ruta: string, metodo: 'POST' | 'PUT' | 'PATCH', datos: unknown): Promise<T> {
    return obtenerJSON<T>(ruta, { method: metodo, body: JSON.stringify(datos) });
}

// Valida la imagen y la convierte en un formato que pueda enviarse a la API.
export function leerFoto(archivo: File | undefined): Promise<string> {
    return new Promise((resolve, reject) => {
        if (!archivo || !['image/jpeg', 'image/png'].includes(archivo.type)) {
            reject(new Error('Selecciona una imagen JPG o PNG.'));
            return;
        }
        if (archivo.size > 5 * 1024 * 1024) {
            reject(new Error('La foto debe pesar como máximo 5 MB.'));
            return;
        }
        const lector = new FileReader();
        lector.onload = () => {
            if (typeof lector.result === 'string') resolve(lector.result);
            else reject(new Error('No se pudo leer la foto.'));
        };
        lector.onerror = () => reject(new Error('No se pudo leer la foto.'));
        lector.readAsDataURL(archivo);
    });
}
