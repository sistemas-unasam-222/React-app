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
RUN npm run build

# ---- Etapa 2: servidor estático ----
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
