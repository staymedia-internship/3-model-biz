FROM php:8.2-apache
RUN apt-get update && apt-get install -y libpq-dev unzip git \
 && docker-php-ext-install pdo pdo_pgsql pgsql \
 && a2enmod rewrite headers
 RUN sed -i 's/AllowOverride None/AllowOverride All/' /etc/apache2/apache2.conf
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY backend/ /var/www/html/
WORKDIR /var/www/html
RUN composer install --no-dev --no-interaction