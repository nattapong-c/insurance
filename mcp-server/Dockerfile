FROM node:22-alpine
WORKDIR /app

COPY package.json yarn.lock* ./
RUN yarn install --frozen-lockfile || yarn install

COPY . .
RUN yarn build

EXPOSE 3003
CMD ["node", "dist/index.js"]
