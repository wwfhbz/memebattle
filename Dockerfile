FROM node:24-bookworm-slim
WORKDIR /app
COPY docs ./docs
COPY server.cjs ./
RUN mkdir /data && chown node:node /data
USER node
ENV HOST=0.0.0.0 PORT=3000 DB_FILE=/data/battle.sqlite
EXPOSE 3000
CMD ["node","server.cjs"]
