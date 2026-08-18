.DEFAULT_GOAL := dev

.PHONY: help install dev build typecheck lint test

help:
	@echo "Available commands:"
	@echo "  make install   Install workspace dependencies"
	@echo "  make dev       Start the web and API services"
	@echo "  make build     Build all workspaces"
	@echo "  make typecheck Run TypeScript checks"
	@echo "  make lint      Run lint checks"
	@echo "  make test      Run workspace tests"

install:
	npm install

dev:
	npm run dev

build:
	npm run build

typecheck:
	npm run typecheck

lint:
	npm run lint

test:
	npm run test
