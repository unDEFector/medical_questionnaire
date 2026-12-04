# Развёртывание инКлира на production-сервере

Инструкция описывает запуск на Ubuntu 22.04 с Docker Compose, nginx и сертификатом Let's Encrypt для домена `inklira.ru`.

После развёртывания:

- сайт доступен по адресу `https://inklira.ru`;
- API доступно по адресу `https://inklira.ru/api/v1`;
- проверка backend выполняется по адресу `https://inklira.ru/health`;
- HTTP автоматически перенаправляется на HTTPS;
- PostgreSQL, Redis, backend и frontend доступны только внутри Docker-сети;
- Swagger `/docs` и OpenAPI `/openapi.json` через production-nginx не публикуются.

> Не используйте приложение с реальными медицинскими данными до настройки резервного копирования, аудита доступа, защиты секретов и проведения проверки безопасности.

## 1. Что нужно подготовить

На сервере должны быть:

- Ubuntu 22.04;
- пользователь с правами `sudo`;
- публичный IP-адрес;
- свободные TCP-порты `80` и `443`;
- установленные Docker Engine и Docker Compose версии 2.24.4 или новее;
- домен `inklira.ru`, направленный на публичный IP сервера.

Порт `80` обязателен для первичного выпуска и последующего продления сертификата Let's Encrypt по HTTP-01. Порт `443` используется для HTTPS.

В панели DNS-провайдера создайте запись:

```text
Тип: A
Имя: @ (или inklira.ru)
Значение: публичный IP сервера
```

Запись `AAAA` добавляйте только при наличии настроенного публичного IPv6. Некорректная `AAAA`-запись может помешать выпуску сертификата.

Сейчас настроен только домен `inklira.ru`, без `www.inklira.ru`.

Дождитесь применения DNS и проверьте результат со своего компьютера или сервера:

```bash
getent hosts inklira.ru
```

Команда должна вернуть публичный IP нужного сервера.

## 2. Установка Docker и Docker Compose

Если Docker уже установлен, проверьте версии и перейдите к следующему разделу:

```bash
docker --version
docker compose version
```

Для чистой Ubuntu выполните установку из официального репозитория Docker:

```bash
sudo apt update
sudo apt install -y ca-certificates curl git openssl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
```

Добавьте репозиторий:

```bash
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
```

Установите и запустите Docker:

```bash
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
docker compose version
```

Добавьте текущего пользователя в группу `docker`, чтобы команды и скрипт Certbot могли работать без `sudo`:

```bash
sudo usermod -aG docker "$USER"
```

После этого завершите SSH-сессию и подключитесь заново. Проверьте доступ:

```bash
docker info
docker compose version
```

Группа `docker` даёт практически root-доступ к серверу. Добавляйте в неё только доверенных администраторов.

## 3. Настройка firewall

Если используется UFW, разрешите SSH, HTTP и HTTPS:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

Если сервер находится за облачным firewall или панелью провайдера, также откройте входящие TCP-порты `80` и `443` там.

Не открывайте наружу порты `3000`, `8000`, `5432` и `6379`: они не нужны для production-доступа.

Убедитесь, что системный nginx, Apache или другой процесс уже не занимает нужные порты:

```bash
sudo ss -ltnp | grep -E ':(80|443)\b'
```

До запуска проекта порты должны быть свободны.

## 4. Получение исходного кода

Склонируйте репозиторий и перейдите в его корень:

```bash
git clone <URL_РЕПОЗИТОРИЯ> medical_questionnaire
cd medical_questionnaire
```

Если код уже находится на сервере, просто перейдите в корень проекта. Все следующие команды нужно выполнять именно из каталога, содержащего `compose.yaml`.

## 5. Какие конфигурационные файлы нужны

### Создаётся вручную

В корне проекта необходимо создать только один обязательный локальный файл:

```text
.env.production
```

Он создаётся из шаблона:

```bash
cp deploy/production-settings.example .env.production
chmod 600 .env.production
```

Файл уже добавлен в `.gitignore`. Не коммитьте его, не отправляйте в чаты и не помещайте в Docker-образы.

### Создаются автоматически

Не нужно вручную создавать:

- `certbot/conf/` — сертификаты, ключи и параметры TLS;
- `certbot/www/` — файлы для ACME HTTP-01 challenge;
- `certbot/conf/options-ssl-nginx.conf` и `certbot/conf/ssl-dhparams.pem` — скрипт скачивает их из репозитория Certbot;
- Docker-тома PostgreSQL и Redis — Compose создаёт их при запуске;
- внутренние URL PostgreSQL, Redis, backend и frontend — Compose задаёт их автоматически.

Каталоги `certbot/conf/` и `certbot/www/` добавлены в `.gitignore`. Файлы внутри `certbot/conf/` содержат закрытые ключи: не копируйте их в Git и не делайте общедоступными.

### Не нужны для production в Docker

Не создавайте для этого сценария:

- `backend/.env`;
- `frontend/.env.local`;
- отдельный корневой `.env`;
- системную конфигурацию nginx в `/etc/nginx/`.

Production использует `.env.production`, `compose.yaml`, `compose.prod.yaml` и `nginx/nginx.conf` из репозитория.

## 6. Настройка `.env.production`

Откройте файл в редакторе:

```bash
nano .env.production
```

Пример содержимого:

```dotenv
HTTP_PORT=80
HTTPS_PORT=443
DATABASE__USER_NAME=medical_app
DATABASE__PASSWORD=<ДЛИННЫЙ_СЛУЧАЙНЫЙ_ПАРОЛЬ_POSTGRESQL>
DATABASE__DB_NAME=medical_questionnaire
APP__FRONTEND_URL=https://inklira.ru
AUTH__ADMIN_ID=A-000001
AUTH__ADMIN_PASSWORD=<ОТДЕЛЬНЫЙ_ДЛИННЫЙ_СЛУЧАЙНЫЙ_ПАРОЛЬ_АДМИНИСТРАТОРА>
AUTH__SESSION_TTL_HOURS=12
DEMO_DOCTOR_ID=D-00001
DEMO_DOCTOR_PASSWORD=<ПАРОЛЬ_ДЕМОНСТРАЦИОННОГО_ВРАЧА>
```

Для генерации двух независимых паролей дважды выполните:

```bash
openssl rand -hex 32
```

Назначение переменных:

| Переменная | Назначение |
| --- | --- |
| `HTTP_PORT` | Внешний HTTP-порт сервера. Для обычного выпуска Let's Encrypt оставьте `80`. |
| `HTTPS_PORT` | Внешний HTTPS-порт сервера. Рекомендуется `443`. |
| `DATABASE__USER_NAME` | Пользователь PostgreSQL, создаваемый при инициализации нового тома. |
| `DATABASE__PASSWORD` | Пароль PostgreSQL. |
| `DATABASE__DB_NAME` | Имя базы данных. |
| `APP__FRONTEND_URL` | Публичный URL сайта без завершающего `/`; также используется backend для CORS. |
| `AUTH__ADMIN_ID` | ID первичного администратора. |
| `AUTH__ADMIN_PASSWORD` | Начальный пароль первичного администратора. |
| `AUTH__SESSION_TTL_HOURS` | Срок действия серверной сессии в часах. |
| `DEMO_DOCTOR_ID` | ID врача для временного автоматического входа на главной странице. |
| `DEMO_DOCTOR_PASSWORD` | Пароль этого врача; используется только серверным маршрутом frontend и не попадает в браузерный код. |

`compose.prod.yaml` дополнительно и автоматически устанавливает:

- `APP__ENVIRONMENT=production`;
- `APP__SEED_DEMO_DATA=false`;
- `AUTH__BOOTSTRAP_DOCTOR_ENABLED=false`;
- `DATABASE__HOST=postgres`;
- `REDIS__HOST=redis`;
- `API_INTERNAL_URL=http://backend:8000` для frontend.

Демонстрационные врач и пациенты в production автоматически не создаются. Во временном режиме главная страница авторизует существующего врача `DEMO_DOCTOR_ID` через `/demo-auth`; обычная форма входа остаётся на `/login`.

> Параметры подключения PostgreSQL и начальный пароль администратора применяются к новой установке. Изменение `.env.production` не меняет пароль существующего пользователя PostgreSQL или администратора. Не меняйте эти значения на работающей установке без отдельной процедуры смены паролей: backend может потерять доступ к БД.

## 7. Проверка конфигурации перед запуском

Проверьте объединённую Compose-конфигурацию:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml config --quiet
```

Отсутствие вывода и нулевой код завершения означают, что конфигурация принята.

Соберите образы backend, frontend и nginx:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml build
```

Сборка frontend запускает ESLint, TypeScript, тесты и production-сборку Next.js. Если любой из этих этапов завершился ошибкой, сначала устраните её; запуск будет неполным.

## 8. Первый выпуск SSL и запуск

Перед выполнением скрипта ещё раз убедитесь, что:

- DNS `inklira.ru` указывает на этот сервер;
- порт `80` доступен из интернета;
- `.env.production` заполнен;
- сборка образов завершилась успешно.

Запустите первичный выпуск сертификата:

```bash
bash certbot/init-letsencrypt.sh
```

Скрипт автоматически:

1. переходит в корень проекта;
2. проверяет наличие Docker Compose и `.env.production`;
3. скачивает рекомендуемые параметры TLS;
4. создаёт временный самоподписанный сертификат, чтобы nginx мог запуститься;
5. запускает nginx вместе с необходимыми зависимостями;
6. удаляет временный сертификат;
7. запрашивает настоящий сертификат Let's Encrypt через webroot;
8. перезагружает nginx.

Скрипт предназначен для первичного выпуска, а не для планового продления. Не запускайте его повторно при уже работающем сертификате: это может привести к лишнему перевыпуску и ограничениям Let's Encrypt.

Если действующий сертификат уже находится в `certbot/conf/`, скрипт не нужен — достаточно обычного `up -d`.

После успешного выпуска запустите все сервисы, включая постоянный контейнер Certbot:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml up -d
```

Эта команда необходима даже после успешной работы скрипта: скрипт сам запускает nginx и его зависимости, но не запускает долгоживущий сервис автоматического продления `certbot`.

Проверьте состояние:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml ps
```

Для backend, frontend и nginx должен появиться статус `healthy`. PostgreSQL и Redis также имеют healthcheck. Certbot может отображаться как запущенный без статуса `healthy`, поскольку отдельный healthcheck для него не настроен.

## 9. Проверка production

Проверьте конфигурацию nginx:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml exec proxy-server-nginx nginx -t
```

Проверьте наличие сертификата:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml exec certbot certbot certificates
```

Проверьте HTTPS и backend:

```bash
curl -fsS https://inklira.ru/health
curl -I https://inklira.ru/
```

Проверьте перенаправление HTTP на HTTPS:

```bash
curl -I http://inklira.ru/
```

Ожидается ответ `301` с заголовком `Location: https://inklira.ru/...`.

Затем откройте `https://inklira.ru`: во временном демонстрационном режиме главная автоматически откроет кабинет врача `DEMO_DOCTOR_ID`. Эта учётная запись должна уже существовать. После отмены временного режима администратор входит через `/login`, используя `AUTH__ADMIN_ID` и начальный `AUTH__ADMIN_PASSWORD`; администратор может создать врача, а врач — создавать карточки пациентов.

Маршруты nginx:

| Внешний адрес | Назначение |
| --- | --- |
| `/` | Frontend на внутреннем `frontend:3000`. |
| `/api/` | Backend на внутреннем `backend:8000`. |
| `/health` | Проверка backend. |
| `/.well-known/acme-challenge/` | ACME challenge для Let's Encrypt по HTTP. |
| Остальные HTTP-запросы | Перенаправление на HTTPS. |

## 10. Просмотр логов

Последние сообщения всех сервисов:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml logs --tail=100
```

Логи отдельного сервиса:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml logs --tail=100 backend
```

Вместо `backend` можно указать `frontend`, `proxy-server-nginx`, `certbot`, `postgres` или `redis`.

Постоянный просмотр логов nginx и Certbot:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml logs -f proxy-server-nginx certbot
```

Остановить просмотр можно сочетанием `Ctrl+C`; контейнеры при этом продолжат работать.

Не публикуйте логи без предварительной проверки: они могут содержать идентификаторы пользователей, параметры запросов или другую чувствительную информацию.

## 11. Обновление приложения

Перед обновлением сделайте резервную копию БД. Затем получите новую версию кода, если развёртывание выполняется через Git:

```bash
git pull
```

Пересоберите и перезапустите сервисы:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml up -d --build
```

Проверьте состояние и работоспособность:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml ps
curl -fsS https://inklira.ru/health
```

Alembic-миграции выполняются автоматически при старте backend. Автоматического отката миграций нет, поэтому резервная копия и проверка новой версии на тестовом окружении обязательны.

При изменении `.env.production` примените конфигурацию командой `up -d`; простого `restart` недостаточно для изменения переменных окружения контейнеров.

## 12. Продление сертификата

Запущенный сервис `certbot` выполняет `certbot renew` каждые 12 часов. Let's Encrypt продлевает сертификат только тогда, когда это действительно требуется.

Проверить процедуру продления без перевыпуска production-сертификата:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml exec certbot certbot renew --dry-run
```

После ручного продления или для гарантированного применения уже обновлённых файлов перезагрузите nginx:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml exec proxy-server-nginx nginx -s reload
```

Текущая конфигурация Certbot не вызывает reload nginx автоматически после каждого успешного продления. Поэтому настройте регулярную перезагрузку nginx на сервере, например еженедельно через root-crontab:

```bash
sudo crontab -e
```

Добавьте строку, заменив путь на абсолютный путь к проекту:

```cron
10 4 * * 1 cd /absolute/path/medical_questionnaire && /usr/bin/docker compose --env-file .env.production -f compose.yaml -f compose.prod.yaml exec -T proxy-server-nginx nginx -s reload
```

Периодический reload не перевыпускает сертификат, а только заставляет nginx повторно прочитать уже обновлённые Certbot файлы. Проверяйте `certbot certificates` и логи `certbot`, чтобы не пропустить ошибку продления.

## 13. Данные, тома и резервное копирование

Compose создаёт именованные тома:

- `postgres_data` — данные PostgreSQL;
- `redis_data` — данные Redis, включая AOF при настроенном сохранении.

К именам томов Compose добавляет префикс проекта. Посмотреть фактические имена:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml config --volumes
```

Сертификаты и ACME-файлы находятся не в именованных томах, а в bind-монтированиях:

```text
./certbot/conf -> /etc/letsencrypt
./certbot/www  -> /var/www/certbot
```

Создавайте регулярные SQL-резервные копии PostgreSQL и храните их зашифрованными на другом сервере или в защищённом хранилище. Пример создания копии вне репозитория:

```bash
sudo install -d -m 700 /var/backups/medical-questionnaire
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml exec -T postgres \
  sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' | \
  sudo tee "/var/backups/medical-questionnaire/postgres-$(date +%F-%H%M%S).dump" > /dev/null
```

Эта команда создаёт только резервную копию PostgreSQL. Для полного плана восстановления также необходимо предусмотреть защищённое копирование Redis, `certbot/conf/`, `.env.production` и проверку восстановления на отдельном окружении.

Не выдавайте права `777` на `.env.production`, `certbot/conf/`, резервные копии или Docker-тома. Файлы в `certbot/` могут принадлежать root, поскольку ими управляют контейнеры; не меняйте владельца без необходимости.

## 14. Остановка и удаление

Остановить контейнеры без удаления данных:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml stop
```

Удалить контейнеры и сеть, но сохранить именованные тома PostgreSQL и Redis:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml down
```

Не выполняйте следующую команду при обычном обновлении или перезапуске:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml down -v
```

Флаг `-v` необратимо удаляет Docker-тома с данными PostgreSQL и Redis. Каталог `certbot/conf/` этой командой не удаляется, но его также не следует удалять без отдельной необходимости.

## 15. Диагностика типичных проблем

### `failed to bind host port 0.0.0.0:80/tcp: address already in use`

Docker не может назначить nginx внешний порт `80`, потому что его уже занимает другой процесс. Аналогичная ошибка может возникнуть для порта `443`. Это не ошибка сборки и не ошибка внутренней сети Docker.

Найдите процессы и Docker-контейнеры, которые занимают оба нужных порта:

```bash
sudo ss -ltnp | grep -E ':(80|443)\b'
docker ps --filter publish=80 --format 'table {{.ID}}\t{{.Names}}\t{{.Ports}}'
docker ps --filter publish=443 --format 'table {{.ID}}\t{{.Names}}\t{{.Ports}}'
sudo systemctl status nginx apache2
```

Если порт занимает системный nginx или Apache и на нём не размещены другие нужные сайты, остановите соответствующий сервис и отключите его автозапуск:

```bash
sudo systemctl disable --now nginx
```

или:

```bash
sudo systemctl disable --now apache2
```

Не останавливайте системный веб-сервер без проверки, если он обслуживает другие сайты: сначала перенесите их или настройте общий внешний reverse proxy.

Если порт занимает старый, более не нужный Docker-контейнер, подставьте его ID или имя из вывода `docker ps`:

```bash
docker update --restart=no <CONTAINER>
docker stop <CONTAINER>
```

Эти команды не удаляют контейнер и его данные, но отключают автоматический перезапуск и освобождают порт. Не останавливайте контейнер, если он используется другим работающим приложением.

После устранения конфликта проверьте, что команда больше ничего не выводит, и повторите запуск:

```bash
sudo ss -ltnp | grep -E ':(80|443)\b'
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml up -d
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml ps
```

Не меняйте `HTTP_PORT=80` и `HTTPS_PORT=443` на произвольные значения для обычного production-запуска: HTTP-01 Let's Encrypt и стандартный HTTPS рассчитаны на эти внешние порты. Нестандартные порты допустимы только при отдельно настроенном внешнем reverse proxy и соответствующем пробросе трафика.

### Let's Encrypt не может выпустить сертификат

Проверьте:

- `getent hosts inklira.ru` возвращает IP именно этого сервера;
- нет неправильной `AAAA`-записи;
- входящий TCP-порт `80` открыт в UFW и облачном firewall;
- порт не занят другим веб-сервером;
- `http://inklira.ru/.well-known/acme-challenge/...` не перенаправляется на HTTPS до завершения challenge;
- в логах Certbot нет ошибок DNS, timeout или rate limit.

Не повторяйте выпуск много раз подряд. Для тестирования можно временно установить `staging=1` в `certbot/init-letsencrypt.sh`, но staging-сертификат не будет доверенным в браузере. Перед production-запуском верните `staging=0`.

### nginx не запускается

Проверьте синтаксис и логи:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml exec proxy-server-nginx nginx -t
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml logs --tail=100 proxy-server-nginx
```

Если nginx сообщает об отсутствии `/etc/letsencrypt/live/inklira.ru/fullchain.pem` или `privkey.pem` при самом первом запуске, выполните первичный скрипт Certbot. Не повторяйте скрипт при существующем действующем сертификате без необходимости.

### Ошибка 502 Bad Gateway

Проверьте состояние backend и frontend:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml ps
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml logs --tail=100 backend frontend
```

nginx должен обращаться к внутренним именам `backend:8000` и `frontend:3000`. Это Docker DNS-имена, а не публичные URL.

### Backend не подключается к PostgreSQL после смены `.env.production`

На существующем томе пароль PostgreSQL не меняется автоматически. Верните исходные параметры подключения либо выполните отдельную контролируемую смену пароля в PostgreSQL и только затем обновите `.env.production`.

### После изменения переменных настройки не применились

Выполните пересоздание затронутых контейнеров:

```bash
docker compose --env-file .env.production \
  -f compose.yaml -f compose.prod.yaml up -d
```

Простой `docker compose restart` не обновляет переменные окружения.

## 16. Если требуется другой домен

До выпуска сертификата синхронно измените:

1. `server_name` и пути `/etc/letsencrypt/live/...` в `nginx/nginx.conf`;
2. массив `domains` в `certbot/init-letsencrypt.sh`;
3. `APP__FRONTEND_URL` в `.env.production`;
4. DNS-запись нового домена.

Для `example.org` публичный URL должен быть `https://example.org`, а сертификаты будут расположены в `/etc/letsencrypt/live/example.org/`.

Если используются нестандартные внешние порты, их необходимо учитывать в публичном URL и сетевом пробросе. Для стандартной работы Let's Encrypt и HTTPS рекомендуется оставить `80` и `443`.
