#!/bin/sh
set -e

# The bind mount at /data may be owned by root on the host.
# Fix ownership before dropping privileges.
chown -R agentuser:agentuser /data

exec su agentuser -s /bin/sh -c "$*"
