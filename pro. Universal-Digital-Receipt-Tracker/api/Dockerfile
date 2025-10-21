FROM node:20-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build
RUN npm i -g prisma && npx prisma generate

EXPOSE 4000
CMD [ "sh", "-c", "npx prisma migrate deploy && node dist/index.js" ]
