#!/bin/sh
# Wait for MySQL to be ready, then run migrations and start server
echo "Waiting for MySQL at $DB_HOST:${DB_PORT:-3306}..."
MAX_RETRIES=30
RETRY=0
while [ $RETRY -lt $MAX_RETRIES ]; do
    python -c "
import MySQLdb
try:
    MySQLdb.connect(
        host='${DB_HOST:-localhost}',
        port=int('${DB_PORT:-3306}'),
        user='${DB_USER:-ecommerce}',
        passwd='${DB_PASSWORD:-ecommerce_pass_123}',
        db='${DB_NAME:-test}'
    )
    print('MySQL is ready!')
    exit(0)
except Exception as e:
    print(f'MySQL not ready: {e}')
    exit(1)
" && break
    RETRY=$((RETRY + 1))
    echo "  Retry $RETRY/$MAX_RETRIES..."
    sleep 2
done

if [ $RETRY -eq $MAX_RETRIES ]; then
    echo "ERROR: MySQL not available after $MAX_RETRIES retries"
    exit 1
fi

echo "Running migrations..."
python manage.py migrate --noinput

echo "Starting server..."
python manage.py runserver 0.0.0.0:8000
