FROM php:8.4-cli AS php-base
WORKDIR /app

RUN apt-get update && apt-get install -y \
    bash \
    git \
    curl \
    libpng-dev \
    libjpeg-dev \
    libfreetype6-dev \
    libwebp-dev \
    libmagickwand-dev \
    zip \
    unzip \
    libssl-dev \
    libcurl4-openssl-dev \
    libicu-dev \
    libzip-dev \
    libonig-dev \
    libxml2-dev \
    && docker-php-ext-configure gd \
        --with-freetype \
        --with-jpeg \
        --with-webp \
    && docker-php-ext-install \
        pdo_pgsql \
        mbstring \
        bcmath \
        gd \
        zip \
        opcache \
        pcntl \
        sockets \
    && pecl install imagick redis \
    && docker-php-ext-enable imagick redis \
    && apt-get autoremove -y \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*


FROM php-base AS composer-build
WORKDIR /app
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-scripts --prefer-dist --optimize-autoloader

FROM php-base AS production

WORKDIR /app

RUN if ! id -u ilhamrhmtkbr > /dev/null 2>&1; then \
        groupadd -g 1000 ilhamrhmtkbr && \
        useradd \
            -u 1000 \
            -g ilhamrhmtkbr \
            -m \
            -s /bin/bash \
            ilhamrhmtkbr; \
    fi

COPY backend/ /app/
COPY --from=composer-build /app/vendor /app/vendor

RUN mkdir -p \
        /app/storage/app/public \
        /app/storage/framework/views \
        /app/storage/framework/cache \
        /app/storage/framework/sessions \
        /app/storage/logs \
        /app/bootstrap/cache \
    && chown -R ilhamrhmtkbr:ilhamrhmtkbr \
        /app \
    && chmod -R 755 \
        /app \
    && chmod -R 775 \
        /app/storage \
        /app/bootstrap/cache

COPY docker/prod/backend/php.ini /usr/local/etc/php/conf.d/99-custom.ini

USER ilhamrhmtkbr

RUN php artisan optimize

CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]