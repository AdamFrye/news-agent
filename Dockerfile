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

# Install the `news` wrapper on PATH so `docker exec news-agent news trigger` works
COPY scripts/news /usr/local/bin/news
RUN chmod +x /usr/local/bin/news

# Create the data dir for the SQLite database and hand both it and the app
# to our user. A bind mount at /data inherits this ownership on first use.
RUN mkdir -p /data \
    && chown -R agentuser:agentuser /app /data

# Expose the API + frontend port
EXPOSE 8080

# Switch to the non-privileged user
USER agentuser

# The command to run when the container starts
ENTRYPOINT ["python", "-m", "src.main"]