import { Card, CardContent, Skeleton, Stack } from '@mui/material';

export default function EsqueletoTarjetas({ cantidad = 2 }: { cantidad?: number }) {
    return <Stack spacing={2} role="status" aria-label="Cargando reconocimientos">
        {Array.from({ length: cantidad }, (_, i) => <Card key={i} variant="outlined">
            <CardContent>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2 }}>
                    <Skeleton variant="circular" width={40} height={40} />
                    <Stack sx={{ flex: 1 }}><Skeleton width="45%" /><Skeleton width="30%" /></Stack>
                </Stack>
                <Skeleton /><Skeleton /><Skeleton width="60%" />
            </CardContent>
        </Card>)}
    </Stack>;
}
