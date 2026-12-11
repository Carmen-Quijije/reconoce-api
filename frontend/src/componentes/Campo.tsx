import type { ReactNode, InputHTMLAttributes } from 'react';
import type { TextFieldProps } from '@mui/material';
import { IconButton, InputAdornment, TextField } from '@mui/material';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { useState, useId } from 'react';

type CampoProps = Omit<TextFieldProps, 'inputProps' | 'slotProps' | 'variant'> & {
    titulo: string;
    icono?: ReactNode;
    clave?: boolean;
    inputProps?: InputHTMLAttributes<HTMLInputElement>;
};

export default function Campo({ titulo, icono, clave = false, inputProps, ...props }: CampoProps) {
    const [visible, setVisible] = useState(false);
    const id = useId();

    return (
        <div className="campo">
            <label htmlFor={id}>{titulo}</label>
            <TextField
                {...props}
                id={id}
                fullWidth
                size="small"
                type={clave ? (visible ? 'text' : 'password') : props.type}
                slotProps={{
                    input: {
                        startAdornment: (icono || clave) ? <InputAdornment position="start">{icono || <LockOutlinedIcon />}</InputAdornment> : undefined,
                        endAdornment: clave ? (
                            <InputAdornment position="end">
                                <IconButton size="small" type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                                    {visible ? <VisibilityOutlinedIcon fontSize="small" /> : <VisibilityOffOutlinedIcon fontSize="small" />}
                                </IconButton>
                            </InputAdornment>
                        ) : undefined
                    },
                    htmlInput: { maxLength: clave ? 128 : 254, ...inputProps },
                    select: {
                        displayEmpty: true,
                        inputProps: { 'aria-label': titulo },
                        renderValue: props.value === '' ? () => 'Selecciona tu carrera' : undefined
                    }
                }}
            />
        </div>
    );
}
