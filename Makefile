COMPOSE = docker compose --env-file .env -f infra/docker-compose.yml

up: cert
	$(COMPOSE) up -d --build

cert:
	mkdir -p infra/nginx/certs
	@if [ ! -f infra/nginx/certs/server.crt ] || [ ! -f infra/nginx/certs/server.key ]; then \
		openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
			-keyout infra/nginx/certs/server.key \
			-out infra/nginx/certs/server.crt \
			-subj "/CN=localhost" \
			-addext "subjectAltName=DNS:localhost,IP:127.0.0.1"; \
	fi

down:
	$(COMPOSE) down

reset:
	$(COMPOSE) down -v

rebuild:
	$(COMPOSE) up -d --build --force-recreate

logs:
	$(COMPOSE) logs -f

status:
	$(COMPOSE) ps

seed:
	$(COMPOSE) exec backend node prisma/seed.js

.PHONY: up cert down rebuild logs status seed