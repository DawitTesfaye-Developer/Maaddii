FROM serversideup/php:8.4-fpm

# Build steps need root to create/write inside root-owned directories
USER root

WORKDIR /var/www/html

# Install composer dependencies. The cache mount makes repeat builds ~10x faster.
# NOTE: no `|| true` — if composer install fails, the build MUST fail.
COPY composer.json composer.lock* ./
RUN --mount=type=cache,target=/root/.composer/cache \
    composer install \
        --no-interaction \
        --no-scripts \
        --no-dev \
        --prefer-dist \
        --optimize-autoloader

# Copy the application code
COPY . .

# Create writable Laravel directories and hand them to www-data
RUN mkdir -p \
        storage/app/public \
        storage/framework/cache/data \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs \
        bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache vendor \
    && chmod -R ug+rwX storage bootstrap/cache

# Run autoload dump as root (so it can write to vendor/), then drop privileges
RUN composer dump-autoload --optimize --no-dev

USER www-data

CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]