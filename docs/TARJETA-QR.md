# Tarjeta QR y gafete colgante

Cada corredor tiene una tarjeta con su QR, nombre, usuario y frase. Quien la escanea (o abre el enlace) llega a `/seguir/:codigo` y puede seguirlo con un toque.

## Rutas de la app web

- `/mi-qr`: gafete colgante en 3D con la tarjeta, botones para compartir, copiar el enlace y descargar la tarjeta en PNG, generar un código nuevo y un lector de QR (cámara con BarcodeDetector cuando el navegador lo tiene, o escribir o pegar el código o enlace). Se entra desde el perfil (botón "Mi QR"). No se agregó a la barra inferior.
- `/seguir/:codigo`: muestra la tarjeta del dueño del código y el botón "Seguir a ...". Sin sesión, la ruta protegida guarda el destino y vuelve a ella tras entrar.

## Backend (migración 058)

- `profiles.qr_code`: código único de 10 caracteres.
- `perfil_por_qr(p_codigo)`: perfil público (anon y authenticated).
- `seguir_por_qr(p_codigo)`: sigue al dueño del código y devuelve su id. Falla si el código no existe o es el propio.
- `regenerar_qr()`: genera un código nuevo; el enlace anterior deja de funcionar.

## Gafete 3D

Implementación propia en `apps/web/src/contexts/comunidad/ui/qr/Gafete3D.tsx` con `@react-three/fiber`, `@react-three/rapier` (licencia MIT) y `meshline` (licencia MIT), siguiendo la técnica que Vercel describió para su tarjeta colgante: una cuerda de cuerpos rígidos unidos con juntas de cuerda, la tarjeta colgada de una junta esférica, la cinta dibujada con MeshLine sobre una curva Catmull-Rom que pasa por las juntas y arrastre con un cuerpo cinemático. No se copió código de react-bits (su licencia incluye Commons Clause).

- El componente se carga con `lazy()` porque Rapier trae su propio WebAssembly.
- Sin WebGL o con movimiento reducido se muestra la tarjeta en 2D (`TarjetaQR.tsx`) con un balanceo suave.
- El QR se genera con `uqr` (licencia MIT), en SVG para la tarjeta 2D y en canvas para la textura 3D y la descarga.
