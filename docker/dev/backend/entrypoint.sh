#!/bin/sh

# Jalankan composer install (sekali saja jika belum ada vendor/autoload.php)
if [ ! -f /app/vendor/autoload.php ]; then
  echo "🔧 Running composer install..."
  composer install
else
  echo "✅ Vendor already installed. Skipping composer install."
fi

exec sh -c "php artisan optimize:clear && php artisan serve --host=0.0.0.0 --port=8080"