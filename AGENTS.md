# Project overview

- This project collects, processes and visualizes VTuber-related YouTube data.
- The project consists of two main applications sharing a PostgreSQL database:
  - src/vtc/ — data collection, classification and processing.
  - src/api/ — FastAPI backend and web dashboard.

# Technology stack

- Backend language: Python.
- Database: PostgreSQL.
- Database interactions: explicit SQL and psycopg2.
- Database migrations: Alembic.
- Web backend: FastAPI.
- Templating: Jinja2.
- Frontend: vanilla JavaScript, HTML and Tailwind CSS.
- Containerization: Docker and Docker Compose.
- Reverse proxy: Nginx.

# Architecture

- Preserve the separation between data collection, processing and presentation.
- Keep the collector and web application independently operational.
- Follow existing architectural patterns unless there is a clear benefit to changing them.
- Respect existing naming conventions and project terminology.

# Dependencies

- Prefer existing project dependencies, utilities and abstractions over introducing new ones.
- Prefer the Python standard library when it provides a suitable solution.
- Do not introduce new dependencies, frameworks or external services without explicit permission.
- Do not upgrade, downgrade or replace existing dependencies without explicit permission.

# Database safety and integrity

- Never connect to or interact with the production database, including read-only operations.
- Do not assume the local database is a development database.
- Never delete, truncate or modify existing database records without explicit permission, except in isolated
  test databases.
- Preserve referential integrity and transaction atomicity.

# Database performance

- Assume that database tables may contain millions of records and ask for explicit permission before running
  any query that might take a long time.
- Consider query performance on large datasets.
- Consider existing indexes and query execution plans when optimizing SQL.

# Database analysis and token usage

- Do not load raw database datasets into the conversation context.
- Prefer programmatically generated summaries, aggregates and diagnostic information when investigating
  data-related issues.

# Data collection and processing

- Treat YouTube API quota as a limited resource and do not use it without explicit permission.
- Do not alter collection algorithms without explicit permission.
- Do not change classification algorithms, keyword matching or talent mapping logic without explicit permission.

# Web application

- Prefer precomputed analytics for computationally expensive charts.
- Consider the impact of backend changes on existing charts and frontend functionality.

# Security and credentials

- Never expose API keys, credentials or connection strings.
- Do not inspect secret values in environment files without explicit permission.
- Do not modify environment files without explicit permission.

# Infrastructure and execution

- Do not consume paid services or external API quotas without explicit permission.
- Do not execute production deployment or maintenance commands without explicit permission.
- Do not start, stop, rebuild or remove Docker containers, images or volumes without explicit permission.
- Do not run application entry points or scripts without first understanding their side effects.

# Testing and verification

- Use the existing project virtual environment where appropriate.
- Verify that tests cannot affect production data before executing them.
- Use isolated test databases for tests requiring database writes.
- Mock external API requests whenever practical.

# Development practices

- Do not automatically fix unrelated issues discovered during development. Report them separately.
- Distinguish between confirmed behavior and assumptions about the intended behavior.
