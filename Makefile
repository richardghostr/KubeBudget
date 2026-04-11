.PHONY: up down logs build ps k8s-apply k8s-delete k8s-ps rollout help

# ─── Local (docker-compose) ────────────────────────────────────────────────────
up:
	docker compose up --build

down:
	docker compose down -v

build:
	docker compose build

logs:
	@[ -z "$(svc)" ] && docker compose logs -f || docker compose logs -f $(svc)

ps:
	docker compose ps

# ─── Kubernetes ────────────────────────────────────────────────────────────────
k8s-apply:
	kubectl apply -f k8s/infra/
	kubectl apply -f k8s/config/
	kubectl apply -f k8s/monitoring/
	kubectl apply -f k8s/services/

k8s-delete:
	kubectl delete -f k8s/

k8s-ps:
	kubectl get pods,svc,ingress -n kubebudget

rollout:
	@[ -z "$(svc)" ] && echo "Usage: make rollout svc=auth-service" || \
	kubectl rollout restart deployment/$(svc) -n kubebudget

# ─── Utils ─────────────────────────────────────────────────────────────────────
help:
	@echo ""
	@echo "  make up              Start all services locally"
	@echo "  make down            Stop and remove volumes"
	@echo "  make logs svc=auth-service   Tail logs of one service"
	@echo "  make k8s-apply       Deploy everything to Kubernetes"
	@echo "  make k8s-ps          Show K8s pods/services/ingress"
	@echo "  make rollout svc=X   Rolling restart a K8s deployment"
	@echo ""