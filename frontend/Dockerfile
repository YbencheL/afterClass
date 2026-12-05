FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ENV VITE_API_BASE_URL=/api

RUN npm run build && npm install -g serve

EXPOSE 80
CMD ["serve", "-s", "dist", "-l", "80"]