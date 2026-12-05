# Studio Booking Platform

Microservices backend for booking studios. Owners list studios, users book and pay for them, admins manage everything.

---

## 1. Important details (read this first)

### Working rules
- **Default Java on this machine is 8. The project needs Java 17.** Java 17 is at `C:\JAVA_17\jdk-17.0.12`.
- Build in PowerShell by pointing `JAVA_HOME` at JDK 17 for that command only:
  ```powershell
  $env:JAVA_HOME='C:\JAVA_17\jdk-17.0.12'; $env:Path="$env:JAVA_HOME\bin;$env:Path"; mvn -q package -DskipTests
  ```
  Run it from `backend/`. Without this you get `class file has wrong version 61.0, should be 52.0`.
- **Do not start servers from the PowerShell tool.** To check code, just compile with the command above.
- **Bob edits files with the editing tools only and does not run PowerShell commands.** Build and run commands in this README are for you to run.
- Reference project for the config server style: `C:\SpringBoot\TasProject\TasB2BProjects\TasB2BConfigServer\tasb2bconfigserver` (outside the workspace; a temporary copy in the workspace has since been deleted). It uses `@EnableConfigServer`, the `native` profile, a fixed external folder, per-profile files (`application-b2b.properties` and others) and a log file path. The studio config server follows the same approach. Differences: ours adds Eureka registration, health probes and Prometheus metrics (and an optional login, switched off for now), and takes its folder from an environment variable.
- Never copy real passwords from the reference's properties files into this project. They contain database credentials.
- **Requirements source:** `studio_booking_platform_requirements.pdf` (in the folder above this project) is the design to follow. The ER diagram `entity_relation.png` in the same folder disagrees with it (SELLER instead of OWNER, bigint instead of UUID, "venue" instead of "studio"). Decision: follow the PDF, with one deliberate exception: **primary keys are `Long` (`BIGSERIAL`) instead of UUID**, at the user's request (this matches the ER diagram). Ids in JSON and URLs are therefore numbers, and the `sub` claim of the JWT is the numeric user id as a string.

### Tech stack
| Item | Value |
|---|---|
| Java | 17 |
| Spring Boot | 3.5.16 |
| Spring Cloud | 2025.0.3 |
| Build | Maven multi-module (`backend/pom.xml`) |
| Group / package | `com.studiobooking` |
| Payments | Razorpay |

### Modules and ports
| Module | Port | Purpose |
|---|---|---|
| `discovery-server` | 8761 | Eureka service registry |
| `config-server` | 8888 | Serves properties files from an external folder to all services |
| `api-gateway` | 8080 | Single entry point: JWT check, role rules, routing |
| `auth-service` | 8081 | Register, login, OTP, refresh tokens, profile, admin user management; issues JWTs |
| `studio-service` | 8082 | Studios, images, categories, amenities, public search, admin moderation |
| `booking-service` | 8083 | Bookings: hold, payment hand-off, confirm, cancel, complete, owner dashboard and calendar |
| `payment-service` | not built | Payments, Razorpay webhook, refunds |
| `frontend` (React + Vite) | 5173 (dev) | Website, owner dashboard and admin panel. See section 4. |

### Secrets and environment variables
**The JWT key and the database password are now in the config files (development values).** They are no longer environment variables:

| Secret | Where it is | Dev value | Used by |
|---|---|---|---|
| `app.jwt.secret` (HS256 key, at least 32 characters) | `config-repo/application.properties` | `dev-only-studio-booking-jwt-secret-key-change-for-production` | api-gateway (verifies), auth-service (signs). One value in the shared file, so the two cannot differ. |
| `spring.datasource.password` | `config-repo/auth-service.properties` and `config-repo/studio-service.properties` | `root` | auth-service, studio-service. Must equal the password in `CREATE USER studio_app`. |

Rules for these values:
- They are **for local development only**. Before any shared or real environment, change them and keep the real values out of git: put the file in an external folder and point `CONFIG_SEARCH_LOCATIONS` at it. A file in `config-repo/` that is committed to git exposes the key.
- Anyone who can read the JWT key can forge a token for any user, including ADMIN.
- To change the database password: change it with `ALTER USER studio_app WITH PASSWORD '...'` **and** in both service files above, then restart both services. To change the JWT key: change it once in `application.properties`, then restart auth-service and api-gateway (existing tokens stop working).
- **The config server has no security for now** (every endpoint is open, no username or password). Anyone who can reach port 8888 can read these values, so keep it on localhost only. See the to-do list to turn it back on.
- The old variables `JWT_SECRET`, `AUTH_DB_PASSWORD` and `STUDIO_DB_PASSWORD` are no longer read. Ignore them if they are still set.

### Environment variables
| Variable | Used by | Notes |
|---|---|---|
| `BOOTSTRAP_ADMIN_EMAIL`, `_PHONE`, `_PASSWORD`, `_NAME` | auth-service | Optional. Creates the first ADMIN at startup if all of email, phone and password are set (password at least 8 characters). Remove them after the first start. |
| `CONFIG_SERVER_URL` | every client service | Optional. Default `http://localhost:8888`. |
| `CONFIG_SEARCH_LOCATIONS` | config-server | Optional. External folder(s) with properties files. Default `file:./config-repo/`. |
| `EUREKA_URL` | config-server | Optional. Default `http://localhost:8761/eureka/`. |

### Startup order
1. `config-server`. It logs Eureka connection errors until step 2 is up, then registers on its own.
2. `discovery-server`. It fetches its config from the config server, so it cannot start first.
3. `auth-service`, `studio-service` and `booking-service` (all need PostgreSQL with the shared `studio_booking` database). Any order. booking-service and studio-service call each other at run time, so a slot list or a new hold needs both up.
4. `api-gateway`, then the other services.

### First run on your machine (checklist)
Nothing here has been run yet, so do these in order.

**1. Install:** JDK 17 (`C:\JAVA_17\jdk-17.0.12`), Maven, PostgreSQL 14 or newer (default port 5432), Node.js 18 or newer with npm.

**2. Create the database.** All services share **one database, one schema (`public`) and one login**. Open `psql` as the `postgres` superuser (or pgAdmin's query tool) and run the following. The password `root` is for local development only. If you choose another one, change it in the SQL below **and** in `spring.datasource.password` in `config-repo/auth-service.properties` and `config-repo/studio-service.properties` (see "Secrets and environment variables"). The user must **own** the database, so Flyway can create tables in the `public` schema (PostgreSQL 15+ blocks this for non-owners). No extensions are needed.
```sql
CREATE USER studio_app WITH PASSWORD 'root';
CREATE DATABASE studio_booking OWNER studio_app;
```
Flyway then creates the tables on the first start. Because the services share the schema, each has its **own Flyway history table** (`flyway_history_auth`, `flyway_history_studio`), and the table names must stay unique across services:
- auth-service `V1__auth_schema.sql`: users, roles, user_roles, refresh_tokens, otp_codes.
- studio-service `V1__studio_schema.sql`, `V2__availability_and_pricing.sql`, and `V3__studio_image_blob.sql`: categories, amenities, studios, studio_images (with BLOB storage support), studio_categories, studio_amenities, availability_rules, blocked_slots, pricing_rules.
- booking-service `V1__booking_schema.sql`: bookings (history table `flyway_history_booking`). It runs `CREATE EXTENSION IF NOT EXISTS btree_gist`, which the database owner `studio_app` may do on PostgreSQL 13 or newer. If it fails, run `CREATE EXTENSION btree_gist;` once in `studio_booking` as `postgres`.

You create no tables by hand. If an earlier attempt already ran Flyway (`V1` was rewritten in place), reset first (run it connected to the `postgres` database, not `studio_booking`):
```sql
DROP DATABASE studio_booking;
CREATE DATABASE studio_booking OWNER studio_app;
```
There is no database for config-server, discovery-server or api-gateway. payment-service does not exist yet; when built it will use the same database and the same pattern (its own history table, unique table names). Trade-off of one shared schema: services can read each other's tables, so keep them in their own tables only.

**3. Build** (from `backend/`, JDK 17, unit tests included):
```powershell
$env:JAVA_HOME='C:\JAVA_17\jdk-17.0.12'; $env:Path="$env:JAVA_HOME\bin;$env:Path"; mvn -q package
```

**4. Environment variables.** None are required. The JWT key and the database password are in the config files (see "Secrets and environment variables" in section 1), and the config server has no login for now. Set JDK 17 in each terminal, and the optional first admin in the auth-service terminal:
```powershell
$env:JAVA_HOME='C:\JAVA_17\jdk-17.0.12'; $env:Path="$env:JAVA_HOME\bin;$env:Path"
# Optional, first start of auth-service only: creates the first ADMIN. Remove afterwards.
$env:BOOTSTRAP_ADMIN_EMAIL='admin@example.com'
$env:BOOTSTRAP_ADMIN_PHONE='9999999999'
$env:BOOTSTRAP_ADMIN_PASSWORD='Admin@12345'
```
Only auth-service reads the optional `BOOTSTRAP_ADMIN_*` variables.

**OTP codes in development:** OTP is only printed in the log when auth-service runs with the `dev` profile (`auth-service-dev.properties` sets `app.otp.log-code=true`). Set `$env:SPRING_PROFILES_ACTIVE='dev'` **only in the auth-service terminal**. Do not set it for config-server: it needs its own `native` profile, and the environment variable would replace it. Without the `dev` profile there is no OTP provider yet, so phone and email verification cannot be completed.

**5. Start the services, each in its own terminal, in this order** (run from `backend/`, with the variables above set in that terminal):
```powershell
java -jar config-server\target\config-server-0.0.1-SNAPSHOT.jar      # 8888, wait until started
java -jar discovery-server\target\discovery-server-0.0.1-SNAPSHOT.jar # 8761
java -jar auth-service\target\auth-service-0.0.1-SNAPSHOT.jar         # 8081
java -jar studio-service\target\studio-service-0.0.1-SNAPSHOT.jar     # 8082
java -jar booking-service\target\booking-service-0.0.1-SNAPSHOT.jar   # 8083
java -jar api-gateway\target\api-gateway-0.0.1-SNAPSHOT.jar           # 8080
```
config-server must run from `backend/config-server/` (its default folder is `./config-repo/`). The other five commands run from `backend/`. Or run config-server from anywhere by setting `CONFIG_SEARCH_LOCATIONS=file:C:/SpringBoot/Bob/java_project_bob_17/TestingProject/studio-booking-platform/backend/config-server/config-repo/`. The jar file names above assume the default `artifactId-version` naming: check `target/` if one is not found.

**Starting from the IDE instead:** `TestingProject/.vscode/launch.json` has six run configurations, numbered in start order (1 config-server, 2 discovery-server, 3 auth-service, 4 studio-service, 5 booking-service, 6 api-gateway). They set the config-server working folder, and the `dev` profile plus the bootstrap admin for auth-service only. Run them one at a time from Run and Debug, and wait for each to finish starting before the next. A client that fails with `Could not locate PropertySource ... Connection refused` means config-server (port 8888) is not running: check its own console first.

**6. Check it:** `http://localhost:8761` lists the services; `http://localhost:8888/actuator/health` is UP; `GET http://localhost:8080/api/v1/studios` through the gateway returns an empty list (the categories are seeded, the studios are not).

**7. Frontend:**
```powershell
cd frontend
npm install
npm run dev      # http://localhost:5173, the Vite proxy sends /api to the gateway on 8080
```
Create `frontend/.gitignore` by hand first if you use git. `.env.example` needs no copy: the defaults work.

**8. Try it:** log in with the bootstrap admin, create a category if needed, register an owner, create and publish a studio, set its prices and opening hours on `/owner/studios/:id/schedule`, approve it as admin, then view it as a customer. Booking, payment, reviews and notifications are placeholders (those services are not built).



---

## 2. Architecture

```mermaid
flowchart LR
    Client --> GW[api-gateway :8080]
    GW -->|lb://| Auth[auth-service]
    GW -->|lb://| Studio[studio-service]
    GW -->|lb://| Booking[booking-service]
    GW -->|lb://| Pay[payment-service]
    GW -. register .-> EU[discovery-server :8761]
    CS[config-server :8888] -. register .-> EU
    GW -. fetch config .-> CS
    Auth -. fetch config .-> CS
    Studio -. fetch config .-> CS
    Booking -. fetch config .-> CS
    Pay -. fetch config .-> CS
    CS --> Files[(external properties files)]
```

### API gateway (`backend/api-gateway`)
- **Authentication:** `SecurityConfig` validates the JWT (HS256, issuer `studio-booking-auth`). The `roles` claim becomes `ROLE_*` authorities.
- **Authorization rules:**
  - Public: `/actuator/health/**`, `/api/v1/auth/**`, GET on studios, categories and amenities, and `POST /api/v1/payments/webhooks/razorpay`.
  - `OWNER` role: `/api/v1/owner/**`.
  - `ADMIN` role: `/api/v1/admin/**` and `POST /api/v1/payments/*/refund`.
  - Everything else needs a valid login.
- **Identity headers:** `IdentityHeaderFilter` removes any client-sent `X-User-Id` and `X-User-Roles`. It then sets them from the verified JWT. Downstream services trust these headers.
- **Routing:** `GatewayRoutesConfig` sends paths to services by name through Eureka (`lb://service-name`).

| Service | Paths (all under `/api/v1`) |
|---|---|
| auth-service | `/auth/**`, `/users/me`, `/admin/users/**` |
| studio-service | `/studios/**`, `/owner/studios/**`, `/categories/**`, `/amenities/**`, `/admin/studios/**`, `/admin/categories/**`, `/admin/amenities/**`, `/owner/blocked-slots/**` |
| booking-service | `/bookings/**`, `/owner/bookings/**`, `/users/me/bookings`, `/admin/bookings/**`, plus planned `/owner/dashboard`, `/owner/calendar` |
| payment-service | `/payments/**`, `/admin/payments/**`, plus planned `/owner/earnings`, `/owner/payouts`, `/admin/reports/**` |

The "planned" paths are routed already so the PDF endpoints (section 8.6) do not return 404 later. Until their service exists they answer 503. The owning service is a guess: change the route if a different service ends up serving one of them.

- **CORS:** `SecurityConfig` allows the origins in `app.cors.allowed-origins` (config-repo `api-gateway.properties`, default `http://localhost:5173`) for `/api/**`. Set the production site address in `api-gateway-prod.properties`. Not tested yet.

### Config server (`backend/config-server`)
- Uses the Spring Cloud Config **native** profile. It reads properties files from an external folder, set by `CONFIG_SEARCH_LOCATIONS`.
- File naming in that folder:
  - `application.properties` is shared by all services.
  - `<service-name>.properties` applies to one service. The name is its `spring.application.name`.
  - `<service-name>-<profile>.properties` applies to one service and one profile, such as `prod`.
- Profile files such as `application-dev.properties` and `application-prod.properties` are served to any service started with that profile (as `application-b2b.properties` is in the reference).
- A sample folder is at `backend/config-server/config-repo/`. For real use, set `CONFIG_SEARCH_LOCATIONS` to a folder outside the project, such as `file:C:/studio-config/`.
- Logs go to `${LOG_PATH:./logs}/config-server/config-server.log`. Set `LOG_PATH` per environment.
- **Security:** switched off for now. Every endpoint is open and clients send no username or password. `SecurityConfig` in config-server holds the `permitAll` rule, with a comment on how to restore HTTP Basic. Config files hold the JWT key and the database password, so keep port 8888 reachable from localhost only until it is turned back on.
- Registers with Eureka.
- Client services fetch config with `spring.config.import=configserver:${CONFIG_SERVER_URL:http://localhost:8888}`. There is no username or password while the config server has no security. The `api-gateway` and `discovery-server` `application.yml` files are working examples. New services copy that line and add `spring-cloud-starter-config` to the pom.
- What comes from the config server today: the Eureka URL, the JWT issuer, the JWT signing key and monitoring settings for everyone (`application.properties`), the auth-service database URL, user, password, token lifetimes and OTP settings (`auth-service.properties`, with `auth-service-dev.properties` for dev), and the studio-service database URL, user and password (`studio-service.properties`).
- What stays an environment variable on purpose: only the optional `BOOTSTRAP_ADMIN_*`. (`CONFIG_SERVER_PASSWORD` and `CONFIG_SERVER_USER` were removed together with the config server login.)
- **Monitoring:**
  - `/actuator/health`, with liveness and readiness probes at `/actuator/health/liveness` and `/actuator/health/readiness`. Readiness includes the disk space check. Eureka uses this health URL.
  - `/actuator/info`
  - `/actuator/metrics`
  - `/actuator/prometheus` (Micrometer registry, tagged with the application name)
  - `/actuator/env`, `/actuator/configprops` and `/actuator/loggers`, which need authentication.

### Auth service (`backend/auth-service`)
- Follows section 7.1 of the PDF: `users`, `roles`, `user_roles` with `BIGSERIAL` (Long) ids, plus `refresh_tokens` and `otp_codes`. Flyway creates them from `V1__auth_schema.sql` and seeds the roles `CUSTOMER`, `OWNER`, `ADMIN`, `SUPPORT`. Hibernate only validates the schema.
- **Database:** the shared PostgreSQL database `studio_booking`, user `studio_app`, `public` schema. Create them before the first start (see the first-run checklist). The URL, user and password are in `config-repo/auth-service.properties` (the password is a development value, see "Secrets and environment variables"). Flyway history table: `flyway_history_auth`. `baseline-on-migrate` is on, so V1 still runs when studio-service's tables are already in the schema.
- **Token contract with the gateway:** access token is HS256, `iss` = `app.jwt.issuer`, `sub` = user id, `roles` = array such as `["CUSTOMER","OWNER"]`, 15 minutes by default. `JwtServiceTest` checks this.
- **Passwords:** BCrypt. Refresh tokens and OTP codes are stored only as SHA-256 hashes.
- **Refresh tokens:** random, 30 days, rotated on every refresh. Presenting an already-used token revokes all sessions of that user.
- **OTP:** 6 digits, 5 minutes, 5 attempts, 60 seconds between sends. There is no SMS or email provider yet: `LoggingOtpSender` only logs. With `app.otp.log-code=true` (dev profile) it prints the code in the log. Never enable that in production.
- **Endpoints** (all under `/api/v1`):

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | public | Register with name, phone, optional email, password. `registerAsOwner=true` adds OWNER. Returns tokens. |
| POST | `/auth/login` | public | Login with email or phone. |
| POST | `/auth/refresh` | public | Exchange a refresh token for new tokens. |
| POST | `/auth/logout` | public | Revoke a refresh token. |
| POST | `/auth/otp/send` | public | Send a code. Always returns 202, whether or not the account exists. |
| POST | `/auth/otp/verify` | public | Verify the code and mark the email or phone verified. |
| POST | `/auth/password/forgot` | public | Send a reset code. |
| POST | `/auth/password/reset` | public | Set a new password with the code. Revokes all sessions. |
| GET, PUT | `/users/me` | logged in | Read and update own profile. Changing email or phone clears its verified flag. |
| GET | `/admin/users`, `/admin/users/{id}` | ADMIN | List (paged, optional `status`) and read users. |
| PATCH | `/admin/users/{id}/status` | ADMIN | `ACTIVE` or `BLOCKED`. Blocking revokes refresh tokens. |
| PUT | `/admin/users/{id}/roles` | ADMIN | Replace the user's roles. |

- Admins cannot block themselves or remove their own ADMIN role.
- **Trusted headers:** `/users/me` and `/admin/users/**` read `X-User-Id` and `X-User-Roles` set by the gateway. The admin endpoints also check the role themselves.
- **Not covered yet:** a blocked user's existing access token stays valid until it expires (15 minutes). There is no rate limiting on login.

### Studio service (`backend/studio-service`)
- Follows sections 3.2, 3.3, 3.4, 7.2 to 7.5, 8.2 and 8.3 of the PDF. Flyway creates `studios`, `studio_images`, `categories`, `studio_categories`, `amenities`, `studio_amenities` from `V1__studio_schema.sql` and seeds the 9 target categories from the PDF (Photography, Videography, Music Recording, Podcasting, Dance, Rehearsal, Film Production, Events & Workshops, Other). `V2__availability_and_pricing.sql` (sprint 5) adds `availability_rules`, `blocked_slots`, `pricing_rules` and three booking-setting columns on `studios`.
- **Database:** the shared PostgreSQL database `studio_booking`, user `studio_app`, `public` schema. Create them before the first start (see the first-run checklist). The URL, user and password are in `config-repo/studio-service.properties` (the password is a development value, see "Secrets and environment variables"). Flyway history table: `flyway_history_studio`. `baseline-on-migrate` is on, so V1 still runs when auth-service's tables are already in the schema.
- `studios.owner_id` is the auth-service user id. It has no database foreign key, because users live in the other service's database.
- **Visibility rule:** a studio is public only when the owner has published it (`status=ACTIVE`) **and** an admin has approved it (`approval_status=APPROVED`). Anything else looks like "not found" to guests, and another owner's studio looks like "not found" to an owner.
- **Lifecycle:** a new studio is `DRAFT` + `PENDING`. The owner publishes it (`ACTIVE`), which puts it in the admin queue. Admin approves or rejects. Rejecting also works as a takedown of an approved studio. The owner can publish a rejected studio again, which sets it back to `PENDING`. Only drafts can be deleted; others are deactivated (`INACTIVE`).
- **Slug:** created once from the name plus 8 random characters (for example `sunrise-loft-3f9a1c2b`) and never changes when the studio is renamed, so old links keep working. The `slug` column is unique. The public detail endpoint `/studios/{idOrSlug}` accepts either form: a purely numeric value is looked up as an id, anything else as a slug (slugs always end in a random suffix, so they are never purely numeric). Owner and admin endpoints use the numeric id only.
- **Search:** filters `q` (name contains), `city`, `category` (`MUSIC_RECORDING` and `Music Recording` both work), `minCapacity`, `minPrice`, `maxPrice` (against the normal hourly price; studios without a price never match), `amenities` (repeated parameter, studio must have all), sort `newest` or `name`, paging (size max 100). Each result and the detail carry `hourlyPrice` (null until the owner sets one).
- **Availability and pricing (sprint 5):**
  - **Booking settings** per studio: `slotIntervalMinutes` (slots start on this grid, default 60), `minDurationMinutes` (shortest booking, default 60, must be a multiple of the interval), `bufferMinutes` (default 0). A booking length is a multiple of the interval.
  - **Opening hours:** weekly windows per weekday (1 = Monday ... 7 = Sunday) in the studio's timezone. A day may have several windows; none means closed. Saving replaces the whole week; overlapping windows are rejected.
  - **Blocked periods:** the owner sends local date-times on the studio's own clock (`2026-12-05T10:00:00`, no offset). The service reads them in the studio's timezone and stores exact instants. Nothing can be booked inside them. Only periods that have not ended yet are listed.
  - **Prices:** one default hourly price plus optional bands (time range, optionally one weekday). A booking is priced minute by minute, so one that crosses into a band pays each part at its own price. Order: band for that weekday, band for every day, default. Amounts are INR rupees (not paise); the payment service converts for Razorpay. Saving replaces the whole list.
  - **Slots:** `GET /studios/{idOrSlug}/availability?date=YYYY-MM-DD&durationMinutes=` returns free slots with their price. A slot must end inside an opening window, must start in the future, and must not overlap a blocked period. `date` is today up to 180 days ahead.
  - **Existing bookings and the buffer:** `AvailabilityService` asks booking-service (`BookingClient`, `GET /internal/v1/bookings/busy`) for the taken periods of the day and `SlotCalculator` removes every slot that collides with one, keeping `bufferMinutes` between bookings. If booking-service cannot be reached the list is shown without bookings (a warning is logged); the booking-service database constraint still refuses a double booking.
  - **Quote for booking-service:** `GET /internal/v1/studios/{id}/quote?start=&end=` (`BookingQuoteService`) accepts a period only when the public slot list would offer it and returns the price, owner, timezone and buffer. The `/internal/**` paths are not routed by the gateway and have no login check, so they must stay unreachable from outside.
  - Pure logic is in `PriceCalculator` and `SlotCalculator` with unit tests (`PriceCalculatorTest`, `SlotCalculatorTest`).
- **Images:** the owner can upload multiple image files stored directly in PostgreSQL as BLOBs (`BYTEA`) and/or provide hosted image URLs. The first image becomes the primary one unless set otherwise; at most 20 per studio. Public endpoint `GET /api/v1/studios/images/{id}` streams the binary image data with caching headers.
- **Endpoints** (all under `/api/v1`):

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/studios` | public | Search and list, paged summaries |
| GET | `/studios/{idOrSlug}` | public | Studio details (with price, price bands and booking settings) |
| GET | `/studios/images/{imageId}` | public | Serves binary image content stored in DB as BLOB |
| GET | `/studios/{idOrSlug}/availability` | public | Free slots and prices for one day |
| GET | `/categories` | public | Active categories |
| GET | `/amenities` | public | Amenities |
| POST, GET | `/owner/studios` | OWNER | Create a studio, list own studios |
| GET, PUT, DELETE | `/owner/studios/{id}` | OWNER | Read, replace, delete (drafts only) |
| PATCH | `/owner/studios/{id}/status` | OWNER | `ACTIVE` (publish) or `INACTIVE` (take down) |
| POST | `/owner/studios/{id}/images` | OWNER | Add an image URL |
| POST | `/owner/studios/{id}/images/upload` | OWNER | Upload multiple image files (multipart) stored as BLOBs in DB |
| PATCH | `/owner/studios/{id}/images/{imageId}/primary` | OWNER | Set a specific image as the main studio photo |
| DELETE | `/owner/studios/{id}/images/{imageId}` | OWNER | Remove an image |
| GET, PUT | `/owner/studios/{id}/booking-settings` | OWNER | Slot interval, minimum duration, buffer |
| GET, PUT | `/owner/studios/{id}/availability-rules` | OWNER | Weekly opening hours (PUT replaces all) |
| GET, POST | `/owner/studios/{id}/blocked-slots` | OWNER | List upcoming, add a blocked period |
| DELETE | `/owner/blocked-slots/{blockedSlotId}` | OWNER | Remove a blocked period (PDF 8.3 path) |
| GET, PUT | `/owner/studios/{id}/pricing` | OWNER | Default hourly price and bands (PUT replaces all) |
| GET | `/admin/studios`, `/admin/studios/{id}` | ADMIN | List (optional `approvalStatus`) and read any studio |
| GET | `/admin/studios/pending` | ADMIN | Moderation queue (published, waiting) |
| PATCH | `/admin/studios/{id}/approve`, `/reject` | ADMIN | Moderate |
| GET, POST | `/admin/categories` | ADMIN | List all (including inactive), create |
| PUT | `/admin/categories/{id}` | ADMIN | Rename or change description |
| PATCH | `/admin/categories/{id}/status` | ADMIN | `ACTIVE` or `INACTIVE` (categories are never deleted) |
| POST | `/admin/amenities` | ADMIN | Create |
| PUT, DELETE | `/admin/amenities/{id}` | ADMIN | Rename; delete (409 while a studio still uses it) |

- **Trusted headers:** owner and admin endpoints read `X-User-Id` and `X-User-Roles` set by the gateway and check the role themselves.
- **Not built yet:** price sort, rating and popularity sort, availability filter and indicator (they need reviews and bookings). The PDF's single `PUT /owner/pricing` is replaced by the per-studio `/owner/studios/{id}/pricing`, because an owner can have several studios.
- **Not compiled or run:** V2, the new entities, services and tests have never been built. Run the Maven build and the first start, then send me the errors. The old `studio_catalog` database is no longer used: start fresh in the shared `studio_booking` database.

---

## 3. Progress
(The frontend has its own section, number 4, after this one.)

### Done
- [x] Maven multi-module parent (`backend/pom.xml`), Java 17, Spring Boot 3.5.16, Spring Cloud 2025.0.3
- [x] `discovery-server` (Eureka)
- [x] `api-gateway`: JWT validation, role rules, identity header filter, routes for 4 services
- [x] `api-gateway` and `discovery-server` now fetch their config from the config server, and both have Actuator health, probes and Prometheus metrics. The gateway's `/actuator/**` (except health) needs the `ADMIN` role.
- [x] `config-server`: native profile, external folder, Eureka registration, health, probes and Prometheus metrics, sample `config-repo`. Basic auth was built, then switched off on request (see the to-do list).
- [x] `config-server`, `discovery-server` and `api-gateway` compile and package with JDK 17 (`mvn package -DskipTests`)
- [x] `auth-service` written: schema, register, login, refresh, logout, OTP, password reset, profile, admin user management, first-admin bootstrap, `JwtServiceTest`
- [x] `config-repo` has `auth-service.properties`, `auth-service-dev.properties`, `studio-service.properties` and the shared JWT issuer
- [x] `studio-service` written: schema and seed categories, public search and details, owner studio CRUD with images and publish flow, admin moderation, admin category and amenity management, `SlugsTest`
- [x] Gateway routes `/admin/categories/**` and `/admin/amenities/**` to studio-service
- [x] Primary keys changed from UUID to `Long` (`BIGSERIAL`, `GenerationType.IDENTITY`) in both services: schemas, entities, repositories, services, controllers, DTOs, `CallerContext` (401 on a non-numeric `X-User-Id`), `PublicStudioService` id-or-slug parsing and `JwtServiceTest`. `UUID` remains only for the slug suffix and the JWT `jti` claim.
- [x] **Frontend** (`frontend/`, React + Vite): theme and shared components, API client with automatic token refresh, route guards by role, one folder per backend service. Working against the backend that exists: login, register, forgot password, profile with OTP verification, public studio search and details, owner studio create/edit/photos/publish, admin moderation, admin users, admin categories and amenities, owner and admin dashboards (real counts only). Skeleton pages for everything that needs booking-service, payment-service, availability or reviews. See section 4.
- [x] **Sprint 5, availability and pricing** in `studio-service` (written, not compiled): `V2__availability_and_pricing.sql`, booking settings, weekly opening hours, blocked periods, hourly prices with time bands, public slot endpoint, price in search results, price filter, `PriceCalculatorTest` and `SlotCalculatorTest`. Details in the Studio service section. The gateway routes `/owner/blocked-slots/**` to studio-service.
- [x] **Frontend for sprint 5:** the studio details page shows the price, price bands and a date and length slot picker. Search cards show the price and search has min and max price filters. New owner page `/owner/studios/:id/schedule` with panels for prices, booking settings, opening hours and blocked periods.
- [x] **Frontend for booking-service (never run):** the slot picker on the studio page now has a "Book" button. It sends a visitor who is not logged in to the login page and back, creates a hold, and opens `/checkout/:bookingId`. Checkout shows the held slot, the price and a countdown, and can cancel the hold. `/account/bookings` lists the customer's bookings and `/account/bookings/:id` shows one with a cancel button. Booking statuses have badge colours. Still skeletons: owner bookings and calendar, admin bookings. **Test payment (temporary):** checkout has a "Pay (test)" button that calls `POST /bookings/{id}/test-pay`, which confirms the booking with no payment and opens the booking success page. The backend answers it only while `app.booking.test-payment-enabled=true` (set in `config-repo/booking-service.properties`; otherwise 404) and only for the booking's own customer. **Before any shared or real environment:** set that flag to false and remove `confirmWithoutPayment`, the `test-pay` endpoint, `bookingApi.testPay` and the button, once payment-service calls `/internal/v1/bookings/{id}/confirm`.

- [x] **Studio Image BLOB & Multi-image upload:** `V3__studio_image_blob.sql` migration, `StudioImage` entity with `imageData BYTEA`, `GET /studios/images/{id}` streaming endpoint, `POST /owner/studios/{id}/images/upload` multipart upload, `PATCH /owner/studios/{id}/images/{id}/primary` selection, frontend multi-image upload & URL provision on studio creation (`StudioForm`, `CreateStudioPage`) and edit (`ImageManager`), and full image gallery display (`ImageGallery`, `StudioDetailPage`).
- [x] **Navigation & Landing page update:** Root path (`/`) defaults to Studio search/listing; previous landing page moved to `/list-your-studio` with a dedicated "List your studio" link in the top navbar.
- [x] This README

### Not verified yet
- [ ] **`auth-service` and `studio-service` have never been compiled, tested or started.** Sprint 5 then added about 30 new files to `studio-service` (`V2` migration, entities, services, controllers, tests) and several new frontend files, and nothing has built them. The ids were just converted from UUID to Long by hand in about 40 files, so expect a few type errors on the first build. The old `studio_auth` and `studio_catalog` databases are no longer used: both services now share a fresh `studio_booking` database, so `V1` runs cleanly. First step: from `backend/`, run the build command above (without `-DskipTests`, so `JwtServiceTest` and `SlugsTest` run) and send any errors back. Then create the PostgreSQL database and user and start the services. The first start validates the entities against the Flyway schema, so a mapping mistake shows up there.
- [ ] `config-server` has been compiled only. It has not been started, because servers are not run from the PowerShell tool. To test it yourself:
  - Start it from `backend/config-server`. No password or variable is needed.
  - Open `http://localhost:8888/actuator/health`. It should return UP.
  - Open `http://localhost:8888/api-gateway/default`. It should return the properties with no login.
- [ ] `api-gateway` and `discovery-server` compile with the config client but have not been started. Check at startup that the gateway receives `app.jwt.issuer` and the Eureka URL from the config server.
- [ ] **`booking-service` and the studio-service changes for it (`BookingClient`, `BookingQuoteService`, the new `SlotCalculator` overload) have never been compiled, tested or started.** Build from `backend/` and send any errors back. Check the first start of booking-service: Flyway must be able to run `CREATE EXTENSION btree_gist`.
- [ ] `api-gateway` has not been tested end to end. payment-service does not exist yet.

### To do
- [ ] **Turn config-server security back on before any shared or real environment.** It was removed on request to get the local run working. To restore it: in config-server, add `spring.security.user.name` and `password` (from `CONFIG_SERVER_USER` and `CONFIG_SERVER_PASSWORD`) to `application.yml`, change `SecurityConfig` back to HTTP Basic with `/actuator/health/**` and `/actuator/info` open, and add `spring.cloud.config.username` and `password` to the `application.yml` of config clients (discovery-server, api-gateway, auth-service, studio-service) and the matching env vars to `launch.json`. Until then the JWT key and database password in `config-repo/` are readable by anyone who can reach port 8888.
- [ ] Decide whether `/actuator/prometheus` on discovery-server (port 8761) needs protection. Today it is open, like the Eureka dashboard.
- [ ] Pick a permanent external config folder, set `CONFIG_SEARCH_LOCATIONS` and keep secrets out of git. **Before any shared or real environment:** the JWT key and the database password are plain dev values in `config-repo/` (`application.properties`, `auth-service.properties`, `studio-service.properties`). Replace them with real values in an external folder that is not in git, or move them to a secrets store.
- [ ] Connect an SMS/email provider for OTP (notifications, sprint 9). Until then OTP only works in dev with `app.otp.log-code=true`.
- [ ] Add tests for auth-service services and controllers (only the JWT test exists).
- [ ] Optional KYC and owner onboarding from section 3.1 of the PDF, and the SUPPORT role's permissions.
- [ ] Decide how to cut off a blocked user immediately (short access-token life, or a block list checked by the gateway).
- [ ] Studio image upload to S3 (today the owner registers an existing URL), plus equipment and add-on services from section 3.3.
- [ ] Sprint 5 follow-ups: sort search by price; tests for `OwnerScheduleService` and `AvailabilityService` (only the pure `PriceCalculator` and `SlotCalculator` have tests); owner-side slot rules that need decisions (a minimum notice before a booking, a limit on blocked periods in the past).
- [ ] Rating and availability in search results and sort by rating or popularity (need reviews and booking-service).
- [ ] Studio tests: the search specification and the lifecycle rules need tests (only `SlugsTest` exists).
- [ ] Studio cache or index tuning when search volume grows (a `lower(name)` index would help the name filter).
- [ ] booking-service follow-ups: apply the studio's cancellation policy and refund rules (with payment-service), invoice (`GET /bookings/{id}/invoice`), customer name on owner views (needs auth-service), tests for `BookingService` and the controllers (only `BookingTest` and `BookingStatusTest` exist), and a test of the exclusion constraint against a real PostgreSQL.
- [ ] Build `payment-service`: Razorpay payments (amounts are INR rupees in our data, so convert to paise for Razorpay), webhook with signature verification, `POST /payments/*/refund` for ADMIN, `/owner/earnings`, `/owner/payouts`, `/admin/reports/**`.
- [ ] Reviews and rating (PDF 3.10): backend, then rating in search and details. Decide which service owns them (studio-service or its own).
- [ ] Notifications service (PDF sprint 9): email, SMS and OTP provider, booking and payment messages.
- [ ] Check the gateway's planned routes `/owner/earnings`, `/owner/payouts`, `/admin/reports/**`. They answer 503 until payment-service exists, and the owning service is a guess. (`/owner/dashboard` and `/owner/calendar` are now served by booking-service.)
- [ ] Make downstream services reachable only through the gateway, because they trust `X-User-Id` and `X-User-Roles`.
- [ ] Gateway hardening: rate limiting, timeouts and circuit breaker. Decide whether to move to RS256 and JWKS. (CORS is done, see the gateway section; the gateway has still not been compiled with it.)
- [ ] Review the wide public rules (`GET /studios/**`, `/auth/**`) when sub-resources are added.
- [ ] Add tests for all modules. None exist yet.
- [ ] Database choice per service, Dockerfiles and docker-compose.

#### Frontend to do
Each item names the backend piece it waits for. When that service is built, replace the `ComingSoon` page with the real one and use the matching file in `services/<service>/api/`.
- [ ] **Install and run it for the first time:** `npm install`, then `npm run dev` in `frontend/`. The frontend has never been run. Send build or console errors back.
- [ ] Create `frontend/.gitignore` by hand (`node_modules`, `dist`, `.env.local`, `.env`). Bob's editing tool blocks that file name.
- [ ] Check these frontend files by running them, because they were edited in parallel or are new and have never been run: `AdminCategoriesPanel.jsx`, the debounced `useFetch` dependencies in `StudioSearchPage.jsx`, and the sprint 5 panels in `services/studio/components/`.
- [ ] Studio details page: rating and reviews, equipment, a month calendar (FullCalendar) and the "Book now" button. Price and the day slot picker are done. *Waits for reviews and booking-service.*
- [ ] Studio search: rating and popularity sort, availability filter, sort by price. Add the map to the details page. Price filter is done. *Waits for reviews and booking-service.*
- [ ] Booking flow: choose date and time, hold, `/checkout/:bookingId` with Razorpay, `/booking/success/:bookingId`. *Waits for booking-service and payment-service.* Remember: the browser's checkout result is not proof of payment, so reload the booking and show the status the server reports.
- [ ] `/account/bookings` and `/account/bookings/:id` (history, cancel, receipt). *Waits for booking-service.*
- [ ] Owner pages: dashboard metrics, `/owner/calendar` (blocked periods are managed on the studio's schedule page for now), `/owner/bookings`, `/owner/earnings`, `/owner/payouts`, `/owner/settings`. Pricing, opening hours and blocked periods are done on `/owner/studios/:id/schedule`. *The rest waits for booking and payment services.*
- [ ] Admin pages: `/admin/bookings`, `/admin/payments`, `/admin/refunds`, `/admin/commission`, `/admin/reports`, `/admin/settings`. *Wait for booking and payment services.*
- [ ] Studio image upload (today the owner pastes a link). *Waits for S3 upload in studio-service.*
- [ ] Favorites and reviews (PDF 3.10). *Wait for those backend features.*
- [ ] Notifications screen. *Waits for the notification service.*
- [ ] OTP verification at registration. Today the user verifies on `/account/profile`, because the backend does not require it before login.
- [ ] Set `app.cors.allowed-origins` for the production domain in `api-gateway-prod.properties`. In development the Vite proxy avoids CORS.
- [ ] Production build and hosting (S3 + CloudFront, PDF section 12), Dockerfile for the frontend.
- [ ] Frontend tests (none exist) and accessibility review.
- [ ] Decide on the PDF's suggested libraries (Tailwind CSS, Redux Toolkit, React Hook Form, Zod, FullCalendar). They were left out on purpose: plain CSS and small hooks were enough so far. Add FullCalendar when the calendar page is built.
- [ ] Token storage: tokens are kept in `localStorage`, which is simple but readable by any script on the page. Consider httpOnly cookies before launch.

### Open questions
- The earlier design discussion is not stored in the workspace. If decisions from it differ from this README, update the README.

---

## 4. Frontend (`frontend/`)

React 18 + Vite, plain CSS and small hooks. Written to follow the PDF's pages (section 10), but only as far as the backend exists. Pages for services that are not built yet are skeletons (`ComingSoon`). **It has never been installed or run.**

### Run it
From `frontend/`:
```powershell
npm install
npm run dev
```
Open `http://localhost:5173`. The dev server forwards `/api` to the api-gateway at `http://localhost:8080`, so the browser sees one origin and needs no CORS. Start the backend first (see Startup order). To change the gateway address or the API base URL, copy `.env.example` to `.env.local`.

`.gitignore` could not be created by Bob (the file name is blocked in the editing tool). Create `frontend/.gitignore` by hand with: `node_modules`, `dist`, `.env.local`, `.env`.

### Folder layout
```
src/
  main.jsx                 entry: imports the CSS files, wraps the app in BrowserRouter and AuthProvider
  styles/main.css          THE theme: colour variables, borders, buttons, forms, cards, tables, badges
  styles/layout.css        navbar, footer, dashboard sidebar
  shared/                  used by every service
    api/                   apiClient (one axios client, token refresh), tokenStorage, apiError
    components/            Button, LinkButton, FormField, Alert, DataState, PageHeader, Pagination, ...
    hooks/                 useFetch, useSubmit, useFormValues, useDebouncedValue
    utils/                 format.js, params.js, classNames.js
    constants.js           role and status names (keep in sync with the Java enums)
  services/                ONE FOLDER PER BACKEND SERVICE
    auth/                  api/, components/, context/, pages/, routes.jsx, auth.css
    studio/                api/, components/, hooks/, pages/, routes.jsx, studio.css
    booking/               api/, pages/, routes.jsx. Customer pages built; owner and admin pages still skeletons
    payment/               skeleton: api/, pages/, routes.jsx
  platform/                what belongs to no single service
    AppRoutes.jsx          the route table (who may open what)
    navigation.js          owner and admin sidebar menus
    layouts/, components/, pages/   public and dashboard layouts, navbar, footer, home, 404, dashboards
```
CSS and JS are separate files. No inline styles. The look of the site is changed in `styles/main.css` only.

### How the pieces fit
- **One API client** (`shared/api/apiClient.js`) calls everything through the gateway under `/api/v1`. It adds the access token, and on a 401 it refreshes the token once (concurrent requests share the same refresh) and retries. If the refresh fails the session ends and the login page shows.
- **Tokens** are kept in `localStorage` (simple, but readable by any script on the page; consider httpOnly cookies before launch).
- **Route guards** (`RequireAuth`) only decide what to show. The gateway enforces the real rules.
- **Errors:** the backend answers `{timestamp, status, message, errors{field: msg}}`; the gateway answers 401 and 403 with no body. `apiError.js` handles both.
- **Each service folder** has an `api/` file with plain functions per endpoint, `pages/`, `components/` and a `routes.jsx` that `platform/AppRoutes.jsx` plugs in.

### Pages
| Area | Page and route | State |
|---|---|---|
| Public | Home `/` (Studio search and listing) | working |
| Public | List your studio `/list-your-studio` (Landing page) | working |
| Public | Studio search `/studios` (name, city, category, capacity, price, amenities, sort, paging) | working |
| Public | Studio details `/studios/:idOrSlug` (photos, price and bands, free-slot picker) | working; rating, reviews and "Book now" are placeholders |
| Auth | Login, Register, Forgot password | working |
| Account | Profile with email and phone OTP verification `/account/profile` | working |
| Owner | Dashboard `/owner/dashboard` (real studio count) | partly working |
| Owner | My studios `/owner/studios`, create, edit with photos | working |
| Owner | Schedule and prices `/owner/studios/:id/schedule` (price and bands, booking settings, opening hours, blocked periods) | working |
| Owner | Calendar, Bookings, Earnings, Payouts, Settings | skeleton |
| Admin | Dashboard (real pending-studio and user counts), Users, Studios, Pending approval, Categories and amenities | working |
| Admin | Bookings, Payments, Refunds, Commission, Reports, Settings | skeleton |
| Customer | Checkout `/checkout/:bookingId` (hold summary, countdown, cancel; no Pay button until payment-service exists), My bookings, Booking details (cancel) | built, never run |
| Customer | Booking success | built, never run |

### Add a page for a new backend service
1. Put an API file in `services/<service>/api/` with the endpoint paths.
2. Replace the matching `ComingSoon` page in `services/<service>/pages/` with a real one (use `useFetch` for reads, `useSubmit` for writes, `DataState` for loading and errors).
3. Make sure the route is in `services/<service>/routes.jsx`, and a menu line exists in `platform/navigation.js` for dashboard pages.
4. Update the "Frontend to do" list in section 3.

### Known limits
- Never installed, built or run. Expect a bad import path or a missing CSS class on the first start; send the console output back.
- No tests yet.
- The slot picker only highlights a slot. Booking needs booking-service.
- Studio times shown to guests are on the studio's own clock (its timezone), not the visitor's.
