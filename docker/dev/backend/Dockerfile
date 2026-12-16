FROM php:8.4-cli

# Informasi metadata tentang pembuat image Docker.
LABEL authors="ilhamrhmtkbr"

# Menentukan working directory di dalam container.
# Semua command berikutnya yang menggunakan path relatif akan berjalan dari /app.
WORKDIR "/app"

# Update daftar package dari repository Debian,
# kemudian install package/library yang dibutuhkan PHP dan Laravel.
RUN apt-get update && apt-get install -y \
    # Git digunakan untuk version control dan juga dibutuhkan
    # oleh Composer jika ada dependency yang diambil dari repository Git.
    git \
    # Curl digunakan untuk melakukan HTTP request dari dalam container.
    # Sering digunakan oleh Composer, script deployment, health check, dll.
    curl \
    # Library development untuk mendukung pemrosesan gambar PNG.
    # Dibutuhkan saat PHP GD extension dikompilasi dengan dukungan PNG.
    libpng-dev \
    # Library development untuk mendukung pemrosesan gambar JPEG.
    # Dibutuhkan oleh PHP GD agar bisa membaca/membuat gambar JPEG.
    libjpeg-dev \
    # Library development untuk font TrueType.
    # Dibutuhkan PHP GD agar mendukung font dan image processing berbasis FreeType.
    libfreetype6-dev \
    # Library development untuk format gambar WebP.
    # Digunakan PHP GD agar dapat memproses gambar WebP.
    libwebp-dev \
    # Library development ImageMagick.
    # Dibutuhkan ketika PECL imagick akan di-install dan dikompilasi.
    libmagickwand-dev \
    # Digunakan untuk membuat archive ZIP.
    # Juga berguna untuk Composer/dependency yang membutuhkan ZIP.
    zip \
    # Digunakan untuk mengekstrak file ZIP.
    unzip \
    # Library development OpenSSL.
    # Dibutuhkan oleh beberapa extension/library PHP yang membutuhkan
    # dukungan cryptography/SSL saat proses compilation.
    libssl-dev \
    # Library development untuk libcurl.
    # Dibutuhkan jika PHP/application membutuhkan extension atau library
    # yang berkomunikasi melalui HTTP/HTTPS menggunakan cURL.
    libcurl4-openssl-dev \
    # Library development International Components for Unicode (ICU).
    # Dibutuhkan oleh PHP intl extension untuk operasi seperti
    # locale, formatting angka/tanggal, collation, dan Unicode.
    libicu-dev \
    # Untuk Postgresql
    libpq-dev \
    # Library development untuk ZIP.
    # Dibutuhkan saat PHP ZIP extension dikompilasi.
    libzip-dev \
    # Library development Oniguruma.
    # Digunakan oleh PHP mbstring untuk pemrosesan string multibyte.
    libonig-dev \
    # Library development XML.
    # Dibutuhkan oleh PHP extension/library yang bekerja dengan XML.
    libxml2-dev \
    # Mengatur konfigurasi PHP GD sebelum extension GD dikompilasi.
    # --with-freetype  → dukungan font FreeType
    # --with-jpeg      → dukungan gambar JPEG
    # --with-webp      → dukungan gambar WebP
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    # Mengompilasi dan mengaktifkan PHP extensions yang dibutuhkan aplikasi.
    #
    # pdo_pgsql → koneksi database PostgreSQL menggunakan PDO
    # mbstring  → manipulasi string multibyte/UTF-8
    # bcmath    → operasi matematika presisi tinggi
    # gd        → image processing dasar
    # zip       → membaca/membuat file ZIP
    # opcache   → meningkatkan performa PHP dengan opcode caching
    # pcntl     → process/thread control, berguna untuk worker/CLI process
    && docker-php-ext-install pdo_pgsql mbstring bcmath gd zip opcache pcntl \
    # Menginstall extension PHP melalui PECL.
    #
    # imagick → image processing menggunakan ImageMagick
    # redis   → koneksi PHP ke Redis
    && pecl install imagick redis \
    # Mengaktifkan extension yang baru saja diinstall melalui PECL.
    && docker-php-ext-enable imagick redis \
    # Membersihkan package yang sudah tidak diperlukan,
    # membersihkan cache apt,
    # dan menghapus daftar repository package agar ukuran Docker image lebih kecil.
    && apt-get autoremove -y && apt-get clean && rm -rf /var/lib/apt/lists/*

# Mengambil executable Composer dari official Composer image
# tanpa perlu menginstall Composer secara manual menggunakan installer.
# Hasil akhirnya: /usr/bin/composer tersedia di container PHP.
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Menyalin konfigurasi PHP custom dari project ke dalam container.
# File ini biasanya berisi pengaturan seperti memory_limit,
# upload_max_filesize, post_max_size, timezone, error_reporting, dll.
COPY docker/dev/backend/php.ini /usr/local/etc/php/conf.d/99-custom.ini

# Menyalin script entrypoint dari project ke dalam container.
# Script ini akan dijalankan ketika container mulai dijalankan.
COPY docker/dev/backend/entrypoint.sh /usr/local/bin/entrypoint.sh

# Memberikan permission execute pada entrypoint script
# agar file tersebut bisa dijalankan sebagai program.
RUN chmod +x /usr/local/bin/entrypoint.sh

# Menentukan program utama yang dijalankan ketika container dimulai.
# Jadi setiap container backend start,
# /usr/local/bin/entrypoint.sh akan dieksekusi terlebih dahulu.
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]