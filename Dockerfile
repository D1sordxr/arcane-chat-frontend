FROM node:22-alpine AS build

WORKDIR /src

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ENV VITE_API_URL="" \
    VITE_WS_URL="" \
    VITE_MEDIA_BASE_URL=":8443/voices"

RUN npm run build

FROM nginxinc/nginx-unprivileged:1.28-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist /usr/share/nginx/html

USER 101:101

EXPOSE 8080 8081

ENTRYPOINT ["nginx", "-g", "daemon off;"]
