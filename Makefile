COMPOSE = docker compose --env-file .env -f infra/docker-compose.yml

up:
	$(COMPOSE) up -d --build

cert:
	mkdir -p infra/nginx/certs
	openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
		-keyout infra/nginx/certs/server.key \
		-out infra/nginx/certs/server.crt \
		-subj "/CN=localhost" \
		-addext "subjectAltName=DNS:localhost,IP:127.0.0.1"

down:
	$(COMPOSE) down

rebuild:
	$(COMPOSE) up -d --build --force-recreate

logs:
	$(COMPOSE) logs -f

status:
	$(COMPOSE) ps

reset-db:
	$(COMPOSE) down -v
	$(COMPOSE) up -d --build