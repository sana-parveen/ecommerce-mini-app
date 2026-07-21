#!/bin/sh
set -e

echo "Waiting for database..."
until node -e "
const { Client } = require('pg');
const client = new Client({ connectionString: process.env.DATABASE_URL });
client.connect()
  .then(() => client.end().then(() => process.exit(0)))
  .catch(() => process.exit(1));
" 2>/dev/null; do
  sleep 2
done

echo "Running migrations..."
node -e "
const { AppDataSource } = require('./dist/database/data-source');
AppDataSource.initialize()
  .then(ds => ds.runMigrations())
  .then(() => AppDataSource.destroy())
  .then(() => console.log('Migrations complete'))
  .catch(err => { console.error(err); process.exit(1); });
"

echo "Running seed..."
node dist/database/seed.js

echo "Starting API..."
exec node dist/main.js
