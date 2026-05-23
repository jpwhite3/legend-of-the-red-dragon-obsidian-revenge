# Legend of the Red Dragon - developer Makefile
# Thin wrappers around the npm scripts in package.json so you can run the
# whole dev loop without remembering each `npm run ...` invocation.
#
# Usage: `make` (or `make help`) to list targets.

SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DEFAULT_GOAL := help

NPM ?= npm
NPX ?= npx

# Run Playwright against a single project by default; override on the CLI:
#   make test-e2e PLAYWRIGHT_PROJECT=mobile-safari
PLAYWRIGHT_PROJECT ?= desktop-chromium

# ---------------------------------------------------------------------------
# Help
# ---------------------------------------------------------------------------

.PHONY: help
help: ## Show this help
	@awk 'BEGIN {FS = ":.*##"; printf "\nUsage: make \033[36m<target>\033[0m\n\nTargets:\n"} \
		/^[a-zA-Z0-9_.-]+:.*?##/ { printf "  \033[36m%-22s\033[0m %s\n", $$1, $$2 } \
		/^##@/ { printf "\n\033[1m%s\033[0m\n", substr($$0, 5) }' $(MAKEFILE_LIST)

##@ Setup

.PHONY: install
install: ## Install npm dependencies (clean, lockfile-faithful)
	$(NPM) ci

.PHONY: install-dev
install-dev: ## Install dependencies for local hacking (allows lockfile updates)
	$(NPM) install

.PHONY: prepare
prepare: ## Sync SvelteKit generated files (.svelte-kit)
	$(NPM) run prepare

.PHONY: playwright-install
playwright-install: ## Install Playwright browsers (run once after install)
	$(NPX) playwright install --with-deps

##@ Develop

.PHONY: dev
dev: ## Run Vite dev server (http://localhost:5173)
	$(NPM) run dev

.PHONY: build
build: ## Production build (adapter-static -> ./build)
	$(NPM) run build

.PHONY: preview
preview: ## Preview the production build locally
	$(NPM) run preview

.PHONY: preview-deploy
preview-deploy: ## Build + preview bound to 0.0.0.0:4173 (LAN testing)
	$(NPM) run preview:deploy

##@ Quality

.PHONY: check
check: ## svelte-check (types + Svelte diagnostics)
	$(NPM) run check

.PHONY: check-watch
check-watch: ## svelte-check in watch mode
	$(NPM) run check:watch

.PHONY: format
format: ## Prettier write (formats the repo)
	$(NPM) run format

.PHONY: format-check
format-check: ## Prettier check (no writes; CI-safe)
	$(NPM) run format:check

.PHONY: lint
lint: format-check check ## Format check + svelte-check (read-only quality gate)

##@ Test

.PHONY: test
test: ## Vitest unit tests (single run)
	$(NPM) test

.PHONY: test-watch
test-watch: ## Vitest in watch mode
	$(NPM) run test:watch

.PHONY: test-e2e
test-e2e: ## Playwright e2e (single project, override with PLAYWRIGHT_PROJECT=...)
	$(NPX) playwright test --project=$(PLAYWRIGHT_PROJECT)

.PHONY: test-e2e-all
test-e2e-all: ## Playwright e2e across every configured project
	$(NPM) run test:e2e

.PHONY: test-e2e-ui
test-e2e-ui: ## Playwright in interactive UI mode
	$(NPX) playwright test --ui

.PHONY: test-e2e-headed
test-e2e-headed: ## Playwright e2e with a visible browser window
	$(NPX) playwright test --project=$(PLAYWRIGHT_PROJECT) --headed

.PHONY: test-e2e-report
test-e2e-report: ## Open the most recent Playwright HTML report
	$(NPX) playwright show-report

.PHONY: test-all
test-all: check test test-e2e ## Run svelte-check, unit tests, and e2e (single project)

##@ Content

.PHONY: port-content
port-content: ## Re-run the LotGD content port script (scripts/port-content.mjs)
	$(NPM) run port:content

##@ CI / release

.PHONY: ci
ci: install lint test build test-e2e-all ## Mirror what CI runs (install, lint, unit, build, full e2e)

##@ Cleanup

.PHONY: clean
clean: ## Remove build artifacts and test reports
	rm -rf build dist .svelte-kit playwright-report test-results coverage

.PHONY: clean-all
clean-all: clean ## Also remove node_modules
	rm -rf node_modules
