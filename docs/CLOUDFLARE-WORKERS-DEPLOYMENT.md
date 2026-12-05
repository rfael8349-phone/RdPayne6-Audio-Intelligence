# Despliegue gratuito del motor API en Cloudflare Workers

Esta alternativa sustituye el alojamiento de Render por un Worker ligero. No ejecuta Demucs localmente: autentica la sesión y envía el archivo a Replicate, que realiza la separación.

## Requisitos
- Cuenta de Cloudflare con Workers Free habilitado.
- Repositorio público GitHub: rfael8349-phone/RdPayne6-Audio-Intelligence.
- Token privado de Replicate.

## Conectar GitHub
1. Abrir Cloudflare Dashboard > Workers & Pages.
2. Elegir Create application > Workers > Connect to Git.
3. Autorizar GitHub y seleccionar el repositorio anterior.
4. Configurar el despliegue:
   - Root directory: /
   - Build command: npm install
   - Deploy command: npm run deploy:worker
   - Production branch: main
5. Guardar y desplegar.

El archivo wrangler.toml ya apunta a worker/index.js y activa nodejs_compat.

## Variables y secretos
En el Worker, abrir Settings > Variables and Secrets y añadir:

- Secret REPLICATE_API_TOKEN: token creado en Replicate.
- Secret AUDIO_INTELLIGENCE_ACCESS_CODE: código privado elegido por el propietario; no reutilizar contraseñas.
- Secret SESSION_SIGNING_SECRET: cadena aleatoria larga generada por un gestor de contraseñas.
- Variable ALLOWED_ORIGINS: https://rfael8349-phone.github.io

Guardar y volver a desplegar para aplicar los secretos.

## Conectar la aplicación
La URL será:
https://rdpayne6-audio-intelligence-api.<subdominio-de-cloudflare>.workers.dev

Copiar la URL real del Worker en la aplicación, introducir el mismo AUDIO_INTELLIGENCE_ACCESS_CODE y conectar.

## Límites y costes
- Workers Free tiene límites de CPU, solicitudes y tamaño de petición. El límite de petición documentado es 100 MB, pero el tiempo de CPU gratuito puede hacer que archivos grandes o el parseo multipart fallen. Empezar con una canción corta y un archivo pequeño.
- Replicate procesa y factura según el modelo y su uso. El alojamiento Worker puede permanecer dentro de la cuota gratuita, pero esto no hace gratuita la separación.
- No subir canciones sin marcar el consentimiento explícito de la aplicación.
- Nunca guardar tokens en GitHub ni compartirlos por chat.
- No se ha considerado desplegado ni probado el motor hasta que /health indique configured=true y una separación real de prueba termine correctamente.
