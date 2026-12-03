# ---- Etapa 1: build del frontend ----
FROM node:22-alpine AS build
WORKDIR /app

# Instala dependencias primero para aprovechar la caché de capas
COPY package*.json ./
RUN npm ci

# Copia el resto del código y compila
COPY . .
# VITE_API_URL se inyecta en build-time (Railway la pasa como build arg)
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
# VITE_SCORECARD_API_URL también se inyecta en build-time para apuntar al backend real
ARG VITE_SCORECARD_API_URL
ENV VITE_SCORECARD_API_URL=$VITE_SCORECARD_API_URL
RUN npm run build

# ---- Etapa 2: servidor estático ----
FROM nginx:1.27-alpine
# Como plantilla (templates/*.template): al arrancar se genera
# conf.d/default.conf con el puerto de la variable PORT que inyecta Railway
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

# Puerto por defecto si la plataforma no define PORT (por ejemplo, docker run local)
ENV PORT=80
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
