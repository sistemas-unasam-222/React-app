# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

## Despliegue en Railway (Docker)

El frontend se empaqueta en una imagen Docker multi-stage (Node 22 → Nginx) y se sirve como SPA.

### Variables de entorno

| Variable        | Dónde se define        | Descripción                                              |
|-----------------|------------------------|----------------------------------------------------------|
| `VITE_API_URL`  | Build-time (Railway)   | URL base del backend, ej: `https://mi-backend.up.railway.app/api` |
| `VITE_SCORECARD_API_URL` | Build-time (Railway) | URL base explícita del backend Scorecard, ej: `https://mi-backend.up.railway.app/api/v1` |

> `VITE_API_URL` y `VITE_SCORECARD_API_URL` se inyectan **en tiempo de build** (Vite las reemplaza en el bundle). Si cambian, hay que redeployar.

### Pasos en Railway

1. Crear un nuevo proyecto → **Deploy from GitHub repo** → seleccionar este repo.
2. Railway detecta `railway.json` y usa el `Dockerfile`.
3. En **Variables**, agregar `VITE_API_URL` con la URL pública del backend y `VITE_SCORECARD_API_URL` con la URL base de la API (ej: `https://mi-backend.up.railway.app/api/v1`).
4. En **Settings → Networking**, generar un dominio público.
5. Deploy.

### Build local de la imagen

```bash
docker build \
  --build-arg VITE_API_URL=http://localhost:8080/api \
  --build-arg VITE_SCORECARD_API_URL=http://localhost:8081/api/v1 \
  -t frontend .
docker run --rm -p 8080:80 frontend
```

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
