# 🇪🇨 LocalAI — Marketing con IA para negocios locales

App web que genera posts listos para **Instagram**, **WhatsApp** y **Facebook** usando inteligencia artificial local (LM Studio), pensada para dueños de negocios pequeños en Latinoamérica.

## ¿Cómo funciona?

1. Describe tu negocio en pocas palabras
2. Elige la red social
3. La IA genera 3 variantes de post con emojis y hashtags
4. Copia y pega en tu red social favorita

## Stack

- **Frontend**: React + Vite
- **Backend**: Node.js + Express
- **IA (texto)**: Modelo local en LM Studio (por defecto `deepseek-r1-distill-qwen-7b`)
- **IA (imagen)**: Gemini 2.5 Flash Image (`gemini-2.5-flash-image`)
- **Voz local**: detección automática de ciudad (Quito, Guayaquil, Cuenca, Ambato, Loja, Manabí) con modismos locales
- **Deploy**: Railway

## Ejecutar localmente

```bash
# Instalar dependencias
npm install
npm install --prefix client

# Configurar variables para LM Studio (Windows PowerShell)
# Asegurate de tener LM Studio levantado con Local Server en el puerto 1234
$env:LMSTUDIO_BASE_URL="http://127.0.0.1:1234/v1"
$env:LMSTUDIO_MODEL="deepseek-r1-distill-qwen-7b"

# Iniciar en desarrollo
npm run dev:server   # Terminal 1
npm run dev:client   # Terminal 2 (desde /client)
```

## Variables de entorno

- `LMSTUDIO_BASE_URL`: URL base del servidor OpenAI-compatible de LM Studio.
- `LMSTUDIO_MODEL`: nombre exacto del modelo cargado en LM Studio.
- `GEMINI_API_KEY`: API key de Google AI Studio para generación de imagen (opcional — si no está, la app genera solo texto).
- `GEMINI_IMAGE_MODEL`: modelo de imagen Gemini (por defecto `gemini-2.5-flash-image`).

Valores por defecto usados por el backend:

- `LMSTUDIO_BASE_URL=http://127.0.0.1:1234/v1`
- `LMSTUDIO_MODEL=deepseek-r1-distill-qwen-7b`
- `GEMINI_IMAGE_MODEL=gemini-2.5-flash-image-preview`

Obtén tu `GEMINI_API_KEY` gratis en https://aistudio.google.com/apikey

## Deploy en Railway

1. Conecta este repo en Railway
2. Si usas un endpoint de inferencia remoto compatible con OpenAI, configura `LMSTUDIO_BASE_URL` y `LMSTUDIO_MODEL` en Settings > Variables
3. Railway ejecuta automáticamente `npm run build && npm start`

## Proyecto presentado en BUILD IA UIO 🇪🇨