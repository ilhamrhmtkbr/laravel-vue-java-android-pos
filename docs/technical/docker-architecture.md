# Docker Architecture — POS

> Dokumen ini menjelaskan **desain containerization** sistem menggunakan Docker — bagaimana tiap komponen dikemas sebagai container, bagaimana container-container tersebut berkomunikasi, dan bagaimana konfigurasi berbeda antara development dan production. Dokumen ini menjawab NFR-PD-01 pada [`non-functional-requirements.md`](../business/non-functional-requirements.md) dan menjadi dasar bagi [`cicd-flow.md`](cicd-flow.md).

---

## 1. Prinsip Desain Containerization

1. **Satu container, satu tanggung jawab** — tidak menggabungkan Nginx, PHP-CLI, dan PostgreSQL dalam satu container (kecuali untuk mode development all-in-one sederhana jika benar-benar diperlukan demo cepat).
2. **Image production seminimal mungkin (multi-stage build)** — dependency development (Xdebug, dll) tidak ikut masuk ke image production.
3. **Konfigurasi via environment variable**, bukan hardcoded di dalam image — image yang sama dapat dipakai di development, staging, maupun production hanya dengan mengubah environment variable.
4. **Container tidak menyimpan state penting** — data persisten (database, file upload) selalu menggunakan Docker Volume atau storage eksternal (S3), bukan disimpan di filesystem container yang bersifat sementara.

---

## 2. Struktur Container per Komponen

| Container | Image Dasar             | Tanggung Jawab |
|---|-------------------------|---|
| `nginx` | `nginx:1.25-alpine`     | Reverse proxy, static asset serving (build Vue) |
| `app` (Laravel) | `php:8.4-cli` (custom)  | Menjalankan PHP-CLI untuk Laravel API |
| `queue-worker` | Sama dengan image `app` | Menjalankan `php artisan queue:work` |
| `scheduler` | Sama dengan image `app` | Menjalankan `php artisan schedule:run` (via cron) |
| `postgres` | `postgres:16-alpine`    | Database utama |
| `redis` | `redis:7-alpine`        | Cache, session, queue broker |

**Alasan menggunakan image `app` yang sama untuk `queue-worker` dan `scheduler`:** Ketiganya menjalankan kode Laravel yang identik, hanya berbeda command yang dijalankan — menggunakan image yang sama menghindari duplikasi build dan memastikan konsistensi versi kode antar proses.

---

## 3. Dockerfile Backend (Multi-Stage Build)

```dockerfile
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
```

**Alasan multi-stage build:** Tahap `composer-build` yang membutuhkan tools composer lengkap **tidak ikut terbawa** ke image final — image production hanya berisi kode aplikasi dan dependency runtime, menghasilkan image yang lebih kecil dan permukaan serangan yang lebih sempit (sejalan dengan prinsip *least privilege* pada [`security-design.md`](security-design.md)).

---

## 4. Docker Compose — Development

```yaml
version: "3.8"
services:
  nginx:
    image: nginx:1.25-alpine
    ports: ["8000:80"]
    volumes:
      - ./nginx/dev.conf:/etc/nginx/conf.d/default.conf
      - ./pos-backend:/var/www/html
    depends_on: [app]

  app:
    build:
      context: ./pos-backend
      target: development   # stage terpisah dengan Xdebug aktif
    volumes:
      - ./pos-backend:/var/www/html   # bind mount untuk live-reload saat development
    environment:
      - APP_ENV=local
      - DB_HOST=postgres
      - REDIS_HOST=redis
    depends_on: [postgres, redis]

  queue-worker:
    build:
      context: ./pos-backend
      target: development
    command: php artisan queue:work --tries=3
    volumes:
      - ./pos-backend:/var/www/html
    depends_on: [postgres, redis]

  postgres:
    image: postgres:16-alpine
    environment:
      - POSTGRES_DB=pos_dev
      - POSTGRES_PASSWORD=secret_dev_only
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports: ["5432:5432"]   # terbuka untuk akses tools lokal (DBeaver, dsb.) saat development

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

volumes:
  postgres_data:
```

**Alasan `volumes` bind mount pada development:** Memungkinkan developer mengubah kode di mesin lokal dan langsung tercermin di container tanpa perlu rebuild image berulang kali, mempercepat siklus development.

---

## 5. Docker Compose — Production

```yaml
services:
  pos-server:
    image: nginx:1.28-alpine
    container_name: pos-server
    ports:
      - "80:80"
    volumes:
      - type: bind
        source: ./server/nginx-ngrok.conf
        target: /etc/nginx/nginx.conf
        read_only: true
    depends_on:
      pos-backend:
        condition: service_started
    networks:
      - pos_net
    restart: unless-stopped
    mem_limit: 128m
    mem_reservation: 64m
    cpus: 0.25

  pos-backend:
    build:
      context: ../../
      dockerfile: docker/dev/backend/Dockerfile
    image: dev-backend-api-pos:1
    container_name: pos-backend
    volumes:
      - type: bind
        source: ../../backend
        target: /app
    depends_on:
      pos-db:
        condition: service_healthy
      pos-cache:
        condition: service_healthy
    networks:
      - pos_net
    expose:
      - "8000"
    restart: unless-stopped
    mem_limit: 512m
    mem_reservation: 256m
    cpus: 0.50


  pos-frontend:
    image: node:24-alpine
    container_name: pos-frontend
    working_dir: /app
    volumes:
      - type: bind
        source: ../../frontend
        target: /app
    depends_on:
      pos-backend:
        condition: service_started
    networks:
      - pos_net
    ports:
      - "5173:5173"
    command:
      - npm
      - run
      - dev
      - --host
      - 0.0.0.0
    restart: unless-stopped
    mem_limit: 512m
    mem_reservation: 256m
    cpus: 0.50


  pos-db:
    image: postgres:17-alpine
    container_name: pos-db
    environment:
      POSTGRES_DB: pos
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: secret
    volumes:
      - type: volume
        source: pos_data
        target: /var/lib/postgresql/data
      - type: bind
        source: ./postgres/init
        target: /docker-entrypoint-initdb.d
        read_only: true
      - type: tmpfs
        target: /tmp
        tmpfs:
          size: 134217728
    networks:
      - pos_net
    healthcheck:
      test:
        [
          "CMD-SHELL",
          "pg_isready -U postgres -d pos"
        ]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 10s
    restart: unless-stopped
    mem_limit: 512m
    mem_reservation: 256m
    cpus: 0.50


  pos-cache:
    image: redis:8-alpine
    container_name: pos-cache
    command:
      - redis-server
      - --appendonly
      - "yes"
    volumes:
      - type: volume
        source: pos_cache_data
        target: /data
    networks:
      - pos_net
    healthcheck:
      test:
        [
          "CMD",
          "redis-cli",
          "ping"
        ]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 5s
    restart: unless-stopped
    mem_limit: 128m
    mem_reservation: 64m
    cpus: 0.25


  ngrok:
    image: ngrok/ngrok:3
    container_name: pos-ngrok
    depends_on:
      pos-server:
        condition: service_started
    environment:
      NGROK_AUTHTOKEN: ${NGROK_AUTHTOKEN}
    command:
      - http
      - pos-server:80
    networks:
      - pos_net
    restart: unless-stopped
    mem_limit: 128m
    mem_reservation: 64m
    cpus: 0.10

volumes:
  pos_data:
    name: pos_data
  pos_cache_data:
    name: pos_cache_data
  frontend_node_modules:
    name: pos_frontend_node_modules

networks:
  pos_net:
    name: pos_net
    driver: bridge
```

**Perbedaan kunci Development vs Production:**

| Aspek | Development | Production |
|---|---|---|
| Source code | Bind mount (live reload) | Baked ke dalam image (immutable) |
| Xdebug | Aktif | Tidak diinstal sama sekali |
| Port database/Redis | Terekspos ke host untuk debugging | Tidak terekspos ke luar container network |
| Restart policy | Manual | `restart: always` untuk resiliensi (NFR-AV-03) |
| Image | Dibangun lokal | Ditarik dari container registry hasil CI/CD |

---

## 6. Container Networking

```
┌─────────────────────────────────────────────┐
│           Docker Network: pos_network       │
│                                             │
│  nginx ──▶ app ──▶ postgres                 │
│              │                              │
│              └───▶ redis                    │
│                                             │
│  queue-worker ──▶ postgres, redis           │
│  scheduler ──▶ postgres, redis              │
└─────────────────────────────────────────────┘
```

Seluruh container berkomunikasi melalui **Docker bridge network internal** menggunakan nama service sebagai hostname (mis. `postgres`, `redis`) — tidak melalui IP publik/host, mendukung isolasi jaringan sesuai [`security-design.md`](security-design.md#6-keamanan-level-container--infrastruktur).

---

## 7. Health Check Container

```yaml
app:
  healthcheck:
    test: ["CMD", "curl", "-f", "http://localhost:9000/health"]
    interval: 30s
    timeout: 5s
    retries: 3
```

Mendukung NFR-OB-02 pada [`non-functional-requirements.md`](../business/non-functional-requirements.md) — orkestrator (Docker Compose/deployment tooling) dapat mendeteksi container yang tidak sehat dan melakukan restart otomatis.

---

## 8. Traceability

| Aspek Docker | Terkait Dokumen |
|---|---|
| Topologi infrastruktur fisik | [`deployment-architecture.md`](deployment-architecture.md) |
| Build & push image otomatis | [`cicd-flow.md`](cicd-flow.md) |
| Keamanan container | [`security-design.md`](security-design.md) |
| Struktur kode yang di-build | [`folder-structure.md`](folder-structure.md) |

---

**Sebelumnya:** [`deployment-architecture.md`](deployment-architecture.md) — Deployment Architecture
**Selanjutnya:** [`cicd-flow.md`](cicd-flow.md) — CI/CD Flow
