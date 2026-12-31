FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY public ./public
COPY src ./src
COPY tsconfig.json .env.production ./
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 DATA_DIR=/data
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force && mkdir /data && chgrp 0 /data && chmod 0770 /data
COPY --from=build /app/build ./build
COPY education.cjs server.cjs login.cjs sso.cjs github.cjs seed.json ./
USER 1001:0
EXPOSE 8080
CMD ["node","server.cjs"]
