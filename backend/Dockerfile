FROM node:22

COPY package*.json ./

RUN npm ci

COPY prisma ./prisma
COPY prisma.config.ts ./
COPY src ./src

RUN npx prisma generate

CMD ["sh", "-c", "npx prisma migrate deploy && exec npm start"]