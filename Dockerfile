# --- Stage 1: Build the React frontend ---
FROM node:20-alpine AS frontend-build
WORKDIR /build
COPY src/frontend/package.json src/frontend/package-lock.json ./
RUN npm ci
COPY src/frontend/ ./
RUN npm run build

# --- Stage 2: Python application ---
FROM python:3.11-slim

# Set the working directory inside the container
WORKDIR /app

# Stream stdout/stderr straight to docker logs instead of buffering it
ENV PYTHONUNBUFFERED=1

# Create a non-privileged user to run the app
RUN adduser --disabled-password --gecos "" agentuser

# Copy only requirements first to leverage Docker layer caching
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the application package
COPY src/ ./src/
# We copy a default config, but we'll override it with a volume in Compose
COPY config.yaml .

COPY scripts/entrypoint.sh /usr/local/bin/entrypoint.sh
COPY scripts/news /usr/local/bin/news
RUN chmod +x /usr/local/bin/entrypoint.sh /usr/local/bin/news

# Copy the built frontend from the Node stage
COPY --from=frontend-build /build/dist ./src/static

# Create the data dir for the SQLite database
RUN mkdir -p /data \
    && chown -R agentuser:agentuser /app /data

# Expose the API + frontend port
EXPOSE 8080

# Entrypoint fixes /data ownership (bind mount may be root-owned), then drops to agentuser
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["python", "-m", "src.backend.main"]
