FROM nginx:1.29.8

WORKDIR /etc/nginx

RUN apt update && apt install -y \
    curl \
    nginx \
    mkcert \
    && mkdir -p certs \
    && mkcert -install && mkcert -cert-file certs/localhost.pem \
       -key-file certs/localhost-key.pem \
       localhost \
    && rm -rf /var/lib/apt/lists/*

COPY ./files/nginx.conf /etc/nginx/nginx.conf

EXPOSE 80 443