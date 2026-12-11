declare module 'nodemailer' {
    interface OpcionesSmtp {
        host?: string;
        port: number;
        secure: boolean;
        connectionTimeout?: number;
        greetingTimeout?: number;
        socketTimeout?: number;
        auth?: { user: string; pass?: string };
    }

    interface MensajeCorreo {
        from?: string;
        to: string;
        subject: string;
        text: string;
    }

    interface Transporte {
        verify(): Promise<true>;
        close(): void;
        sendMail(mensaje: MensajeCorreo): Promise<unknown>;
    }

    const nodemailer: {
        createTransport(opciones: OpcionesSmtp): Transporte;
    };
    export default nodemailer;
}
