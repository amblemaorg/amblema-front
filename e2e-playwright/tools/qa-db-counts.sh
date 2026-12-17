#!/usr/bin/env bash
# Print "<collection> <total> <isDeleted:false>" for every non-empty collection of amblema_qa.
# Empty ones are skipped: mongoengine creates some collections lazily, so their first appearance
# after a backend restart is not a write made by the read-only suite.
# Reads the Mongo credentials from the amblema---db .env (override with AMBLEMA_DB_ENV).
set -euo pipefail
ENV_FILE="${AMBLEMA_DB_ENV:-$(dirname "$0")/../../../amblema---db/.env}"
user=$(grep '^MONGO_INITDB_ROOT_USERNAME=' "$ENV_FILE" | cut -d= -f2-)
pass=$(grep '^MONGO_INITDB_ROOT_PASSWORD=' "$ENV_FILE" | cut -d= -f2-)
docker exec amblema_mongodb mongo --quiet -u "$user" -p "$pass" --authenticationDatabase admin amblema_qa \
  --eval 'db.getCollectionNames().sort().forEach(c => { const n = db[c].count(); if (n > 0) print(c + " " + n + " " + db[c].count({isDeleted: false})); })' \
  | grep -v '^{"t":'  # drop mongod log lines the shell sometimes interleaves
