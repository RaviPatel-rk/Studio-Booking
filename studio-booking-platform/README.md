# Studio Booking Platform

Microservices backend for booking studios. Owners list studios, users book and pay for them, admins manage everything.

---
## 0. To do (kept at the top on purpose)

### To do
- [x] **Performance: slow owner dashboard — fixed:**
  - [x] `OwnerDashboardPage.jsx` now calls `ownerStudioApi.count()` (`GET /owner/studios/count`) instead of `ownerStudioApi.list({ size: 1 })`. The new endpoint is a single `COUNT` query with no image bytes loaded (added `StudioRepository.countByOwnerId`, `OwnerStudioService.count`, `GET /api/v1/owner/studios/count`).
  - [x] `StudioImage.imageData` marked `@Basic(fetch = LAZY)` and the Hibernate bytecode enhancement plugin added to `studio-service/pom.xml` so the annotation actually fires at runtime.
  - [x] Poll interval changed from 10 s to 30 s in both `OwnerDashboardPage.jsx` and `OwnerBookingsPage.jsx`.
  - [x] `OwnerOverviewService.dashboard` now runs one `dashboardStats` JPQL query (5 `SUM(CASE WHEN …)` in one SQL statement) instead of five separate round-trips. Added `BookingRepository.dashboardStats`.
  - [ ] `BookingService.withNames` makes an HTTP call to auth-service on every owner booking list. Consider a short cache for user names (not yet done — needs measurement first).
- [x] **Performance: slow "send review" — fixed:**
  - [x] `ReviewService.create` now validates the booking (calls `bookingClient.getBooking`) **before** opening a transaction. Only the `saveAndFlush` and `recalculate` writes are inside `@Transactional` (`saveReview` helper). The database connection is no longer held during the HTTP call.
  - [x] The `userClient.names` call in `create` is now outside the transaction too (it was already a second separate call; it stays but is no longer inside the transaction).
  - [ ] `RestClientConfig` (studio-service and booking-service) still uses `SimpleClientHttpRequestFactory` (new connection per call). Switch to Apache HttpClient 5 for connection pooling when load grows.
  - [ ] After posting, `ReviewsSection.jsx` still reloads the review list. Update from the create response instead to cut one round-trip.
  - [ ] Measure before and after with `http.server.requests` in `/actuator/prometheus` to confirm the improvement.

- [ ] **Turn config-server security back on before any shared or real environment.** It was removed on request to get the local run working. To restore it: in config-server, add `spring.security.user.name` and `password` (from `CONFIG_SERVER_USER` and `CONFIG_SERVER_PASSWORD`) to `application.yml`, change `SecurityConfig` back to HTTP Basic with `/actuator/health/**` and `/actuator/info` open, and add `spring.cloud.config.username` and `password` to the `application.yml` of config clients (discovery-server, api-gateway, auth-service, studio-service) and the matching env vars to `launch.json`. Until then the JWT key and database password in `config-repo/` are readable by anyone who can reach port 8888.
- [ ] Decide whether `/actuator/prometheus` on discovery-server (port 8761) needs protection. Today it is open, like the Eureka dashboard.
- [ ] Pick a permanent external config folder, set `CONFIG_SEARCH_LOCATIONS` and keep secrets out of git. **Before any shared or real environment:** the JWT key and the database password are plain dev values in `config-repo/` (`application.properties`, `auth-service.properties`, `studio-service.properties`). Replace them with real values in an external folder that is not in git, or move them to a secrets store.
- [ ] Connect an SMS/email provider for OTP (notifications, sprint 9). Until then OTP only works in dev with `app.otp.log-code=true`.
- [ ] Add tests for auth-service services and controllers (only the JWT test exists).
- [ ] Optional KYC and owner onboarding from section 3.1 of the PDF, and the SUPPORT role's permissions.
- [ ] Decide how to cut off a blocked user immediately (short access-token life, or a block list checked by the gateway).
- [ ] Studio image upload to S3 (images are stored as BLOBs in PostgreSQL today), plus add-on services from section 3.3. (Equipment is done.)
- [ ] Sprint 5 follow-ups: sort search by price; tests for `OwnerScheduleService` and `AvailabilityService` (only the pure `PriceCalculator` and `SlotCalculator` have tests); owner-side slot rules that need decisions (a minimum notice before a booking, a limit on blocked periods in the past).
- [ ] Availability indicator in search results and sort by popularity. (Rating and "Best rated" sort are done.)
- [ ] Studio tests: the search specification and the lifecycle rules need tests (only `SlugsTest` exists).
- [ ] Studio cache or index tuning when search volume grows (a `lower(name)` index would help the name filter).
- [ ] booking-service follow-ups: actual refunds (with payment-service; the cancellation preview uses a fixed 48h/24h rule, not a per-studio policy), tests for `BookingService`, `NotificationService` and the controllers (only `BookingTest` and `BookingStatusTest` exist), and a test of the exclusion constraint against a real PostgreSQL.
- [ ] **Compile and run everything added in the last round** (reviews, favorites, equipment, notifications, invoice, reminders). Never built on request. See "Not verified yet".
- [ ] Remove the debug `System.out.println` in `PublicStudioService.search` (studio-service).
- [ ] Add a review-form picker that pages beyond the first 50 completed bookings, and filled hearts on landing page cards.
- [x] **`payment-service` built**: instant-confirm flow (`POST /payments/pay` confirms the booking immediately, no gateway), refunds (admin, instant), owner earnings/payouts, admin payment list and report. Port 8084. Razorpay is **commented out** in `pom.xml` and `PaymentService.java` — search for `RAZORPAY_TODO` to activate it once you have credentials. The gateway routes were already in place.
- [ ] Notifications: in-app notifications are done inside booking-service. Still to do: email and SMS delivery and the OTP provider, and payment messages.
- [x] **Checkout wired to payment-service**: `CheckoutPage.jsx` now calls `paymentApi.pay(bookingId)` (→ `POST /payments/pay`) instead of `bookingApi.testPay`. The test-pay warning banner is removed. The booking is confirmed through payment-service. The test-pay endpoint in booking-service is still present but no longer called by the UI.
- [ ] Wire real Razorpay: when credentials are ready, search `RAZORPAY_TODO` in `payment-service/` and uncomment those blocks, then replace `paymentApi.pay` in `CheckoutPage.jsx` with the Razorpay JS checkout flow.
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
- [ ] Studio details page: a month calendar (FullCalendar) and a map. Price, slot picker, rating, reviews, equipment and favorite are done.
- [ ] Studio search: popularity sort, availability filter, sort by price. Price filter and "Best rated" sort are done.
- [ ] Booking flow: the Razorpay step of `/checkout/:bookingId`. *Waits for payment-service.* (Slot choice, hold, `/account/bookings` and `/account/bookings/:id` with refund notice and invoice are done.) Remember: the browser's checkout result is not proof of payment, so reload the booking and show the status the server reports.
- [x] Owner pages: dashboard metrics and `/owner/bookings` are fully completed with live polling and a sliding pop-up booking notification alert.
- [x] Owner pages: `/owner/earnings` (earnings summary with 3 stat cards + table) and `/owner/payouts` (payout history table) are now real pages backed by payment-service. `/owner/settings` (no backend defined) is still a skeleton.
- [x] Admin pages: `/admin/payments` (all payments, status filter) and `/admin/refunds` (refund UI inline in the page, full or partial) are now real pages. `/admin/commission` and `/admin/reports` are still skeletons. `/admin/settings` has no backend.
- [ ] Studio image upload to S3 (today images are uploaded as files stored in PostgreSQL, or pasted as a link). *Waits for S3 upload in studio-service.*
- [ ] Run the new frontend pages (favorites, reviews, notifications, owner calendar, admin bookings and reviews, invoice) against the backend. They only passed `npm run build`.
- [ ] OTP verification at registration. Today the user verifies on `/account/profile`, because the backend does not require it before login.
- [ ] Set `app.cors.allowed-origins` for the production domain in `api-gateway-prod.properties`. In development the Vite proxy avoids CORS.
- [ ] Production build and hosting (S3 + CloudFront, PDF section 12), Dockerfile for the frontend.
- [ ] Frontend tests (none exist) and accessibility review.
- [ ] Decide on the PDF's suggested libraries (Tailwind CSS, Redux Toolkit, React Hook Form, Zod, FullCalendar). They were left out on purpose: plain CSS and small hooks were enough so far. Add FullCalendar when the calendar page is built.
- [ ] Token storage: tokens are kept in `localStorage`, which is simple but readable by any script on the page. Consider httpOnly cookies before launch.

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
| `api-gateway` | **8090** | Single entry point: JWT check, role rules, routing. Moved off 8080, which `PEMHTTPD-x64` holds on this machine. Set in `config-repo/api-gateway.properties`. |
| `auth-service` | 8081 | Register, login, OTP, refresh tokens, profile, admin user management; issues JWTs |
| `studio-service` | 8082 | Studios, images, categories, amenities, public search, admin moderation, reviews, favorites, equipment |
| `booking-service` | 8083 | Bookings: hold (one or several slots), payment hand-off, confirm, cancel, complete, notifications, invoice, owner dashboard and calendar |
| `payment-service` | **8084** | Payments: Razorpay order creation, webhook, refunds, owner earnings and payouts |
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
3. `auth-service`, `studio-service`, `booking-service` and `payment-service` (all need PostgreSQL with the shared `studio_booking` database). Any order. booking-service and studio-service call each other at run time. payment-service calls booking-service at run time, so a successful payment needs both up.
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
- studio-service `V4__reviews_favorites_equipment.sql`: reviews, favorites, studio_equipment, plus `avg_rating` and `review_count` on studios.
- booking-service `V1__booking_schema.sql` and `V2__notifications.sql`: bookings, notifications (history table `flyway_history_booking`). V1 runs `CREATE EXTENSION IF NOT EXISTS btree_gist`, which the database owner `studio_app` may do on PostgreSQL 13 or newer. If it fails, run `CREATE EXTENSION btree_gist;` once in `studio_booking` as `postgres`.
- booking-service optional settings: `app.booking.reminder-hours-ahead` (default 24) and `app.booking.reminder-check-millis` (default 600000) control the reminder notification job.
- payment-service `V1__payment_schema.sql`: `payments` table (history table `flyway_history_payment`).

You create no tables by hand. If an earlier attempt already ran Flyway (`V1` was rewritten in place), reset first (run it connected to the `postgres` database, not `studio_booking`):
```sql
DROP DATABASE studio_booking;
CREATE DATABASE studio_booking OWNER studio_app;
```
There is no database for config-server, discovery-server or api-gateway. payment-service uses the same `studio_booking` database with its own Flyway history table (`flyway_history_payment`). Trade-off of one shared schema: services can read each other's tables, so keep them in their own tables only.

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
java -jar config-server\target\config-server-0.0.1-SNAPSHOT.jar       # 8888, wait until started
java -jar discovery-server\target\discovery-server-0.0.1-SNAPSHOT.jar  # 8761
java -jar auth-service\target\auth-service-0.0.1-SNAPSHOT.jar          # 8081
java -jar studio-service\target\studio-service-0.0.1-SNAPSHOT.jar      # 8082
java -jar booking-service\target\booking-service-0.0.1-SNAPSHOT.jar    # 8083
java -jar payment-service\target\payment-service-0.0.1-SNAPSHOT.jar    # 8084
java -jar api-gateway\target\api-gateway-0.0.1-SNAPSHOT.jar            # 8090
```
config-server must run from `backend/config-server/` (its default folder is `./config-repo/`). The other commands run from `backend/`. Or run config-server from anywhere by setting `CONFIG_SEARCH_LOCATIONS=file:C:/SpringBoot/Bob/java_project_bob_17/TestingProject/studio-booking-platform/backend/config-server/config-repo/`. The jar file names above assume the default `artifactId-version` naming: check `target/` if one is not found.

**Starting from the IDE instead:** `TestingProject/.vscode/launch.json` has six run configurations, numbered in start order (1 config-server, 2 discovery-server, 3 auth-service, 4 studio-service, 5 booking-service, 6 api-gateway). They set the config-server working folder, and the `dev` profile plus the bootstrap admin for auth-service only. Add a 7th configuration for payment-service (port 8084, same datasource as booking-service). Run them one at a time from Run and Debug, and wait for each to finish starting before the next. A client that fails with `Could not locate PropertySource ... Connection refused` means config-server (port 8888) is not running: check its own console first.

**6. Check it:** `http://localhost:8761` lists the services; `http://localhost:8888/actuator/health` is UP; `GET http://localhost:8090/api/v1/studios` through the gateway returns an empty list (the categories are seeded, the studios are not).

**7. Frontend:**
```powershell
cd frontend
npm install
npm run dev      # http://localhost:5173, the Vite proxy sends /api to the gateway on 8090
```
Create `frontend/.gitignore` by hand first if you use git. `.env.example` needs no copy: the defaults work.

**8. Try it:** log in with the bootstrap admin, create a category if needed, register an owner, create and publish a studio, set its prices and opening hours on `/owner/studios/:id/schedule`, approve it as admin, then view it as a customer. Then book it as a customer (use the temporary "Pay (test)" button), mark the booking done as the owner, and leave a review as the customer. Notifications appear under the bell. Real payment is not built.



---

## 2. Architecture

```mermaid
flowchart LR
    Client --> GW[api-gateway :8090]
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
| studio-service | `/studios/**`, `/owner/studios/**`, `/categories/**`, `/amenities/**`, `/admin/studios/**`, `/admin/categories/**`, `/admin/amenities/**`, `/owner/blocked-slots/**`, `/users/me/favorites/**`, `/admin/reviews/**` |
| booking-service | `/bookings/**` (including `/cancellation-preview` and `/invoice`), `/owner/bookings/**`, `/users/me/bookings`, `/users/me/notifications/**`, `/admin/bookings/**`, `/owner/dashboard`, `/owner/calendar` |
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
- **Internal:** `GET /internal/v1/users/names?ids=1,2,3` returns `{id: name}` for studio-service and booking-service. Not routed by the gateway, no login check.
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
| GET | `/studios/{idOrSlug}/reviews` | public | Visible reviews, paged |
| POST | `/studios/{idOrSlug}/reviews` | logged in | Review a studio for a COMPLETED booking (`bookingId`, `rating`, `comment`) |
| GET | `/users/me/favorites`, `/users/me/favorites/ids` | logged in | Saved studios (paged) and just the ids |
| PUT, DELETE | `/users/me/favorites/{studioId}` | logged in | Save or remove a favorite |
| GET | `/admin/reviews` | ADMIN | List all reviews, optional status |
| PATCH | `/admin/reviews/{id}/status` | ADMIN | `VISIBLE` or `HIDDEN` |
| GET, PUT | `/owner/studios/{id}/equipment` | OWNER | Equipment list (PUT replaces all) |

- **Trusted headers:** owner and admin endpoints read `X-User-Id` and `X-User-Roles` set by the gateway and check the role themselves.
- **Reviews, favorites and equipment** (`V4__reviews_favorites_equipment.sql`): `studios` gets `avg_rating` and `review_count`; new tables `reviews` (one per booking, rating 1 to 5, status `VISIBLE` or `HIDDEN`), `favorites` (one per user and studio) and `studio_equipment`. Creating a review calls booking-service (`BookingClient.getBooking`) and needs a COMPLETED booking of the caller for that studio. `UserClient` fetches reviewer names from auth-service (empty on failure).
- **Not built yet:** price sort and the availability filter. The PDF's single `PUT /owner/pricing` is replaced by the per-studio `/owner/studios/{id}/pricing`, because an owner can have several studios.
- **Not compiled or run:** V2, the new entities, services and tests have never been built. Run the Maven build and the first start, then send me the errors. The old `studio_catalog` database is no longer used: start fresh in the shared `studio_booking` database.

### Booking service (`backend/booking-service`)
- **Database:** the shared `studio_booking` database. Flyway history table `flyway_history_booking`. `V1__booking_schema.sql` creates `bookings` (with a `btree_gist` exclusion constraint that stops two live bookings of one studio overlapping, including the studio's buffer). `V2__notifications.sql` creates `notifications`.
- **Lifecycle:** `HOLD` (10 minutes, `app.booking.hold-minutes`) then `CONFIRMED` after payment, then `COMPLETED` once the owner marks it done after the end time. A booking can become `CANCELLED` (customer, owner, admin, or the expiry job). Every status change locks the booking row first.
- **Pricing:** never computed here. studio-service decides whether the period is a valid slot and returns the price (`StudioClient`, `GET /internal/v1/studios/{id}/quote`). Names come from auth-service (`UserClient`); if it is down the names are left out.
- **Several slots at once:** `POST /bookings/hold/batch` holds up to 10 slots of one studio in one transaction (all or none) and returns one booking per slot. `app.booking.max-open-holds` (now 10) counts every new slot.
- **Notifications:** in-app only, created on confirmed, cancelled, completed, expired and by `ReminderJob` before the start (`app.booking.reminder-hours-ahead`, default 24, checked every `app.booking.reminder-check-millis`, default 600000). No email or SMS.
- **Cancellation preview:** 100% over 48 hours before the start, 50% from 24 to 48 hours, 0% under 24 hours, 100% if the owner or an admin cancels. It is information only: no refund happens until payment-service exists.
- **Invoice:** `INV-000123` style number, only for `CONFIRMED` or `COMPLETED`.
- **Endpoints** (all under `/api/v1`):

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/bookings/hold` | logged in | Hold one slot (`studioId`, `startTime`, `endTime`) |
| POST | `/bookings/hold/batch` | logged in | Hold several slots: `studioId`, `slots[{startTime,endTime}]`, at most 10 |
| GET | `/bookings/{id}` | customer, owner, ADMIN | Read one booking |
| GET | `/bookings/{id}/cancellation-preview` | customer, owner, ADMIN | What a cancel now would refund |
| GET | `/bookings/{id}/invoice` | customer, owner, ADMIN | Receipt (409 unless confirmed or completed) |
| POST | `/bookings/{id}/cancel` | customer, owner, ADMIN | Cancel, optional `reason` |
| POST | `/bookings/{id}/test-pay` | the customer | TESTING ONLY, needs `app.booking.test-payment-enabled=true` |
| GET | `/users/me/bookings` | logged in | Own bookings, optional `status`, paged |
| GET | `/users/me/notifications`, `/unread-count` | logged in | Own notifications and the unread number |
| POST | `/users/me/notifications/{id}/read`, `/read-all` | logged in | Mark read |
| GET | `/owner/bookings` | OWNER | Bookings of own studios, optional `status`, with customer names |
| POST | `/owner/bookings/{id}/complete` | OWNER | Mark done (only a confirmed booking whose end time has passed) |
| GET | `/owner/dashboard` | OWNER | Counts and earnings |
| GET | `/owner/calendar` | OWNER | Live bookings between `from` and `to` (at most 62 days), with customer names |
| GET | `/admin/bookings` | ADMIN | All bookings, filters `status`, `studioId`, `customerId`, with names |

- **Internal** (`/internal/v1/bookings`, not routed by the gateway, no login check): `GET /busy` and `GET /{id}` (read by studio-service), `POST /{id}/payment-started` and `POST /{id}/confirm` (for payment-service).
- **Not compiled or run:** the service, `V2`, the notifications, the invoice, the reminders and the batch hold have never been built. Only `BookingTest` and `BookingStatusTest` exist.

### Payment service (`backend/payment-service`)
- **Database:** the shared `studio_booking` database. Flyway history table `flyway_history_payment`. `V1__payment_schema.sql` creates `payments` (booking_id UNIQUE, Razorpay ids, amount, commission_rate, commission_amount, owner_payout, refund fields, payout_at).
- **Lifecycle:** `CREATED` (order row made) → `PENDING` (Razorpay order created, returned to browser) → `CAPTURED` (webhook verified, booking confirmed) → `REFUNDED` (admin refund issued) or `FAILED` (Razorpay failure event).
- **Amounts:** stored in INR rupees (BigDecimal, 2 dp). Razorpay requires paise (rupees × 100); the service converts before every Razorpay call.
- **Webhook security:** `POST /api/v1/payments/webhooks/razorpay` is public in the gateway (no JWT). `PaymentService.handleWebhook` verifies the HMAC-SHA256 signature using the webhook secret (`app.razorpay.webhook-secret`) before acting. Set the webhook secret in the Razorpay dashboard and in `config-repo/payment-service.properties`.
- **Commission:** 10% by default (`app.payment.commission-rate`). `commission_amount = amount × rate`, `owner_payout = amount − commission_amount`, computed on capture.
- **Booking integration:** `BookingClient` calls booking-service internal endpoints (`payment-started` and `confirm`). The booking-service URL defaults to `http://localhost:8083` (`app.booking-service.url`).
- **Endpoints** (all under `/api/v1`):

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/payments/create-order` | logged in | Create Razorpay order for a held/pending booking. Returns `OrderResponse` (razorpayOrderId, amountPaise). |
| GET | `/payments/{id}` | the customer | Read own payment |
| POST | `/payments/webhooks/razorpay` | public (Razorpay) | Webhook: verify signature, capture payment, confirm booking |
| POST | `/payments/{id}/refund` | ADMIN | Full or partial refund. Body: `{ amount?, reason }`. |
| GET | `/admin/payments` | ADMIN | All payments, optional `status` filter, paged |
| GET | `/admin/payments/{id}` | ADMIN | Read any payment |
| GET | `/admin/reports/payments` | ADMIN | Revenue and commission totals for a date range |
| GET | `/owner/earnings` | OWNER | Earnings summary (total, pending, paid out) + recent captures |
| GET | `/owner/payouts` | OWNER | Payout history, paged |

- **Config keys** (in `config-repo/payment-service.properties`): `app.razorpay.key-id`, `app.razorpay.key-secret`, `app.razorpay.webhook-secret`. **Replace the placeholder values before any shared or real environment.**
- **Not compiled or run:** never built. Build from `backend/` and send any errors back. On first start check that Flyway creates the `payments` table cleanly alongside the other services' tables.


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
- [x] **Real-time Owner Dashboard & Bookings Tracker (Sprint 8):** Dashboard fetching real-time statistics (`awaitingPayment`, `upcomingConfirmed`, `completed`, `cancelled`, `earnings`) and a list of recent bookings. Built a fully functional "Received Bookings" manager page with status filters (All, Hold, Confirmed, Completed, Cancelled), pagination, and an action to mark confirmed bookings as done. Added a 5s-interval polling system that renders a beautiful sliding popup alert with a pulsing live dot whenever a new booking hold is registered.
- [x] **Reviews, ratings and favorites** (studio-service, written, not compiled): `V4__reviews_favorites_equipment.sql`, `ReviewService`, `FavoriteService`, `avgRating` and `reviewCount` on studios, search sort `rating`. A customer reviews a studio once per COMPLETED booking they own (checked through `BookingClient`). Admins can hide a review and the rating is recalculated. Frontend: stars, reviews section and heart button on the studio details page and cards, `/account/favorites`, `/admin/reviews`, "Best rated" sort.
- [x] **Equipment** per studio (`GET`/`PUT /owner/studios/{id}/equipment`, shown on the details page, edited on the schedule page).
- [x] **Notifications** (booking-service, written, not compiled): `V2__notifications.sql`, in-app notifications for booking confirmed, cancelled, completed, expired and a reminder before the start (`ReminderJob`). Frontend: bell in the navbar and `/account/notifications`. There is still no email or SMS provider.
- [x] **Cancellation preview and invoice** (booking-service): `GET /bookings/{id}/cancellation-preview` (100% refund over 48h, 50% from 24h to 48h, 0% under 24h, 100% when the owner or an admin cancels) and `GET /bookings/{id}/invoice` (`INV-000123`, only for CONFIRMED or COMPLETED). The preview is information only: no money is refunded until payment-service exists.
- [x] **Customer and owner names** on booking responses, through `GET /internal/v1/users/names?ids=` in auth-service (owner and admin lists, and the owner calendar).
- [x] **Owner calendar** (month grid): click a booking to see its details and, once a confirmed booking has ended, press "Mark done" (`POST /owner/bookings/{id}/complete`). **Admin bookings** (table with status and customer filters) and owner bookings with customer name.
- [x] **Book several slots at once** (written, not compiled or run): `POST /bookings/hold/batch` with `{studioId, slots:[{startTime,endTime}]}` (at most 10) holds all slots in one transaction, so if any is taken or invalid none is held. It creates one booking per slot, and the open-hold limit (`app.booking.max-open-holds`, now 10) counts every new slot. The studio page picker lets the customer click several slots (any day or length, no overlaps), shows the list and total, and opens `/checkout/12,13,14`. Checkout and the success page show, pay (test) and release the bookings as a group; a single id works as before. Each booking stays separate for invoices, cancellation and reviews. Payment is still per booking, so when payment-service is built decide whether one Razorpay order covers the group.

- [x] **`payment-service` written (not compiled or run):** `V1__payment_schema.sql`, `Payment` entity, `PaymentService` (createOrder, handleWebhook, refund, earnings, payouts, adminReport), `BookingClient` (payment-started, confirm), `PaymentController`, `AdminPaymentController`, `OwnerPaymentController`, `WebhookController`. Config in `config-repo/payment-service.properties`. The `razorpay-java` SDK (v1.4.5) is the only new dependency. Frontend pages `/admin/payments`, `/admin/refunds`, `/owner/earnings` and `/owner/payouts` are real pages backed by payment-service (no longer ComingSoon). The gateway routes `/api/v1/payments/**`, `/api/v1/owner/earnings`, `/api/v1/owner/payouts` and `/api/v1/admin/reports/**` were already in place. Build from `backend/` and send any compile errors back.

- [x] This README

### Not verified yet
- [ ] **`auth-service` and `studio-service` have never been compiled, tested or started.** Sprint 5 then added about 30 new files to `studio-service` (`V2` migration, entities, services, controllers, tests) and several new frontend files, and nothing has built them. The ids were just converted from UUID to Long by hand in about 40 files, so expect a few type errors on the first build. The old `studio_auth` and `studio_catalog` databases are no longer used: both services now share a fresh `studio_booking` database, so `V1` runs cleanly. First step: from `backend/`, run the build command above (without `-DskipTests`, so `JwtServiceTest` and `SlugsTest` run) and send any errors back. Then create the PostgreSQL database and user and start the services. The first start validates the entities against the Flyway schema, so a mapping mistake shows up there.
- [ ] `config-server` has been compiled only. It has not been started, because servers are not run from the PowerShell tool. To test it yourself:
  - Start it from `backend/config-server`. No password or variable is needed.
  - Open `http://localhost:8888/actuator/health`. It should return UP.
  - Open `http://localhost:8888/api-gateway/default`. It should return the properties with no login.
- [ ] `api-gateway` and `discovery-server` compile with the config client but have not been started. Check at startup that the gateway receives `app.jwt.issuer` and the Eureka URL from the config server.
- [ ] **`booking-service` and the studio-service changes for it (`BookingClient`, `BookingQuoteService`, the new `SlotCalculator` overload) have never been compiled, tested or started.** Build from `backend/` and send any errors back. Check the first start of booking-service: Flyway must be able to run `CREATE EXTENSION btree_gist`.
- [ ] `api-gateway` has not been tested end to end.
- [ ] **`payment-service` has never been compiled, tested or started.** Build from `backend/` and send any errors back. On first start check that Flyway creates the `payments` table and that the service registers in Eureka. Set real Razorpay Test-Mode keys in `config-repo/payment-service.properties` before testing the payment flow end to end.
- [ ] **Reviews, favorites, equipment, notifications, invoice, cancellation preview, reminders and the admin/owner booking pages were written without compiling anything** (on request). That covers studio `V4__reviews_favorites_equipment.sql`, booking `V2__notifications.sql`, `InternalUserController` in auth-service and every class listed in the sections above. Build from `backend/` and send the errors back. On first start check that Hibernate validates the new entities (`Review`, `Favorite`, `StudioEquipment`, `Notification`) against the migrations. The new frontend only passed `npm run build`; it has not been run against the backend.


### To do
The to-do lists are at the top of this file (section 0).

### Open questions
- The earlier design discussion is not stored in the workspace. If decisions from it differ from this README, update the README.

---

## 4. Frontend (`frontend/`)

React 18 + Vite, plain CSS and small hooks. It follows the PDF's pages (section 10) as far as the backend exists; pages for services that are not built yet are skeletons (`ComingSoon`).

It runs. The public pages (landing, search, studio detail) have been built out as a real marketplace front end and measured across 15 viewport widths. The dashboard and account pages are as described in the Pages table below.

### Run it
From `frontend/`:
```powershell
npm install
npm run dev
```
Open `http://localhost:5173`.

The dev server forwards `/api` to the api-gateway at **`http://localhost:8090`**, so the browser sees one origin and needs no CORS. **Start the backend first** (see Startup order in section 1). If nothing loads, check the gateway is up before anything else:
```powershell
curl.exe "http://localhost:8090/api/v1/studios?page=0&size=1"
```
A 200 with a `content` array means the backend is fine and the problem is in the browser.

> The gateway is on **8090**, not 8080. Port 8080 on this machine is held by `PEMHTTPD-x64` (Apache, installed by something else). `server.port=8090` is set in `backend/config-server/config-repo/api-gateway.properties`, and the Vite proxy defaults to the same. To point somewhere else, copy `.env.example` to `.env.local` and set `VITE_GATEWAY_URL`.

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server on 5173 |
| `npm run dev:share` | Same, but listening on all interfaces and accepting tunnel hostnames (see below) |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the built `dist/` to check the production bundle |

### Put it on a public URL
`scripts/share.ps1` tunnels the dev server so you can send someone a link. The frontend calls the API at the relative path `/api/v1` and Vite proxies it, so **one tunnel carries both the app and the API**. PostgreSQL, Eureka, the config server and the services themselves stay on localhost.

```powershell
cd studio-booking-platform\scripts
.\share.ps1                   # cloudflare quick tunnel (default, no interstitial)
.\share.ps1 -Provider ngrok   # ngrok; the free plan shows a click-through warning page first
```

`server.allowedHosts` in `vite.config.js` lists the tunnel domains and is **deliberately not gated behind share mode**, so an open tunnel keeps working if someone restarts the dev server with a plain `npm run dev`. Without that you get *"Blocked request. This host is not allowed."*

While share mode is on, browse through the tunnel URL rather than `localhost:5173`: hot reload is pointed at port 443 for the tunnel, so opening localhost directly logs a harmless `wss://localhost` error and does not live-reload.

### Folder layout
```
src/
  main.jsx                 entry: imports the CSS files, wraps the app in BrowserRouter and AuthProvider
  styles/main.css          THE theme: colour variables, borders, buttons, forms, cards, tables, badges
  styles/layout.css        navbar, footer, dashboard sidebar
  styles/marketplace.css   the public pages: hero, search bar, cards, tiles, stat band
  shared/                  used by every service
    api/                   apiClient (one axios client, token refresh), tokenStorage, apiError
    components/            Button, LinkButton, FormField, Alert, DataState, DatePicker, LocationPicker, ...
    hooks/                 useFetch, useSubmit, useFormValues, useDebouncedValue, useClickOutside,
                           useLocationPreference, useCountUp, useSeo
    utils/                 format.js, params.js, classNames.js
    constants.js           roles, statuses, DISTRICTS, SHOOT_TYPES, DURATION_PRESETS
  services/                ONE FOLDER PER BACKEND SERVICE
    auth/ studio/ booking/ payment/     api/, components/, pages/, routes.jsx
  platform/                what belongs to no single service
    AppRoutes.jsx          the route table (who may open what)
    layouts/, components/, pages/       public and dashboard layouts, navbar, footer, landing, 404
public/img/                hero, shoot-type and locality photographs. See CREDITS.md
docs/ui-design-brief.md    what the UI is trying to be, written as a brief for a designer
```
CSS and JS are separate files. No inline styles beyond one-off positioning.

### How the pieces fit
- **One API client** (`shared/api/apiClient.js`) calls everything through the gateway under `/api/v1`. It adds the access token, and on a 401 it refreshes once (concurrent requests share the same refresh) and retries. If the refresh fails the session ends and the login page shows.
- **Tokens** are kept in `localStorage` (simple, but readable by any script on the page; consider httpOnly cookies before launch).
- **Route guards** (`RequireAuth`) only decide what to show. The gateway enforces the real rules.
- **Errors:** the backend answers `{timestamp, status, message, errors{field: msg}}`; the gateway answers 401 and 403 with no body. `apiError.js` handles both.
- **Each service folder** has an `api/` file with plain functions per endpoint, `pages/`, `components/` and a `routes.jsx` that `platform/AppRoutes.jsx` plugs in.

### The public pages
The landing page (`platform/pages/LandingPage.jsx`) is: hero with photograph, headline and the four-part search bar; a cream band carrying four live figures; browse by shoot type; popular locations; featured studios; how it works; footer.

Things worth knowing before you test them:

- **The hero search** (`services/studio/components/HeroSearch.jsx`) is one bar with four fields. The open panel is rendered once for the whole bar and positioned against the field you clicked, clamped so it can never leave the screen. Below 920px it becomes a full-width bottom sheet.
- **The hero's bottom padding is a calculation, not a guess.** It must clear the tallest open panel plus the cream band plus the wave above it. The tallest panel is the calendar on a six-week month (232px) or the belt picker (238px). If you make either taller, that padding has to grow with it or a dropdown will land on the figures.
- **The wave** between the photograph and the page is an SVG path stretched to the width, not a border radius. A radius can only turn a corner, so one side always arrives straight.
- **The green over the photograph** is keyed to `--page-inset-x` in pixels, not percentages. Percentages measure against the window while the text is anchored to the centred container, so the two drift apart as the window narrows and the headline loses contrast.
- **Numbers count up** on arrival. They are held back until the figure is known rather than counting to zero and correcting, skipped under `prefers-reduced-motion` and on a hidden tab, and hidden from screen readers with the settled figure exposed beside them.
- **Photographs are real and credited.** `public/img/CREDITS.md` lists them. Several are CC BY-SA and **the attribution has to appear on the site before launch**. There is no stock photography of people on a shoot: nothing commercially licensed and free of likeness problems could be sourced, so the hero is a studio with no one in it. Dropping a licensed photo at `public/img/hero-studio.jpg` replaces it with no code change.

### The location preference (read this before testing it)
One chosen locality, kept in `localStorage` under `sb.belt`, shared by every page through `shared/hooks/useLocationPreference.js`. It is a **single** value, which is what the navbar control can display.

| Where | What it does |
|---|---|
| First-visit dialog | Asks once. Sets the belt and closes. It does **not** navigate. |
| Navbar control | Sets the belt and stays on the page. The one exception is `/studios`, which filters off its own query string, so there it also rewrites the URL. |
| Landing page | Filters the featured rail, names the belt in the heading, rings the matching locality card. |
| Hero search "Where" | Opens on the belt so the bar agrees with the navbar. |
| Search page `/studios` | On arrival, a URL with nothing to say about location adopts the belt. After that **the URL leads and the belt follows it**, so changing it there, clearing it, Clear all, and somebody else's shared link all end with the two agreeing. |

Selecting two or more localities on the search page leaves the navbar reading "All locations". It holds one site-wide default and will not pick a favourite; the filter bar still says "2 locations" and the list is correct. This is deliberate.

**To test it from scratch you must reset it.** The dialog shows once per browser. In DevTools console:
```js
localStorage.removeItem('sb.belt'); localStorage.removeItem('sb.belt.asked'); location.reload();
```

### Testing checklist
Backend up, `npm run dev`, then work down this list. Expected results are written out so a failure is unambiguous.

**Setup**
1. `http://localhost:5173` loads with no red errors in the console.
2. The hero shows a photograph, not a flat colour. A flat green hero means `public/img/hero-studio.jpg` did not load.
3. The four figures in the cream band show real numbers, not `...`. Still `...` after a few seconds means the gateway is unreachable; check port 8090.

**Location, the part most likely to break**
4. Reset the preference with the snippet above. The first-visit dialog appears.
5. Pick **Lonavala**. The dialog closes and **you stay on the home page**. The navbar reads "Lonavala".
6. The featured section heading reads "Featured studios in Lonavala" and only Lonavala spaces are listed. The Lonavala locality card has a gold ring. The hero "Where" field reads "Lonavala".
7. Click **Find a space** in the navbar. The URL becomes `/studios?cities=Lonavala`, the filter bar reads "Lonavala", and the count reads "1 space in Lonavala". *(This is the bug that was reported: the navbar said Lonavala while every space was listed.)*
8. On that page open the location control and press **Clear**. The button says "Clear", not "Clear 1". The locality is removed, the navbar falls back to "All locations", and every space is listed. It must **stay** cleared, not snap back.
9. Pick **Karjat** on the search page. The navbar follows to "Karjat".
10. Add **Lonavala** as well. The filter bar says "2 locations", both are listed, the navbar says "All locations".
11. Open `http://localhost:5173/studios?cities=Thane` directly. Both the filter bar and the navbar say "Thane". Go back to the home page: it still says Thane.
12. Press **Clear all**. The navbar clears with it.

**The search bar**
13. Click each of the four fields. The panel opens under the field you clicked, with its caret pointing at that field, and never runs off either edge of the screen.
14. In the date panel, page forward through every month to the end. No month may overlap the cream band below.
15. Pick a category, a locality, a date and a duration, then press Search. All four arrive in the URL of `/studios`.

**The docked search bar**
16. Scroll down the home page. As the search bar meets the navbar it re-pins flush underneath it, shorter, with the short field names (Category, Location, Date, Duration).
17. Open a panel from the docked bar. It opens below the navbar, on screen, with the page dimmed behind it.
18. Narrow the window below 920px and scroll. It must **not** dock: the bar is a 2x2 grid there and would take most of a phone's screen.

**Responsive**
19. At 390, 600, 768, 1024, 1440 and 1920 wide: no horizontal scrollbar, no text clipped mid-word, nothing overlapping.
20. Below 920px the search panels open as a bottom sheet with a grab handle, and the belt picker shows a "Show spaces" button (there is nothing to click outside on a phone).
21. Below 700px the four figures sit as a 2x2 grid with their columns lined up.

**Motion and accessibility**
22. Turn on "Reduce motion" in the OS and reload. The figures appear at their final value with no count.
23. Tab through the page. Focus is visible on every control.

**Hover**
24. Hover the green buttons. The text stays white. *(A generic `a:hover` rule used to win over `.btn-primary` and turned the label invisible.)*

**Public tunnel**
25. `.\share.ps1`, open the printed URL on a phone. The page loads, the listings load (which proves the API is going through the tunnel), and the console shows no failed requests.

### Known limits
- **No automated tests in the repo.** The landing page was developed against a Playwright measurement suite (15 widths for alignment, containment, text coverage, dead space, scroll and console; pixel-sampled contrast; panel placement; every calendar month) but those scripts live outside the repo. Comments in `styles/marketplace.css` refer to them by path. Ask for them to be committed if you want them.
- Payments: no Pay button until payment-service exists. The checkout page shows the hold and the countdown only.
- A shoot-type column, `spaceType`, reference-image search and map or distance sorting have no backend, so the UI for them is absent or inert. Reviews, ratings, favorites and equipment now have a backend (never run).
- The landing page cards (`LandingPage.jsx`) show no filled hearts for already-saved studios; the search and details pages do.
- The review form lists only the caller's COMPLETED bookings, fetched with `size=50`. A customer with more than 50 bookings may not see an older one.
- The slot picker only highlights a slot. Booking needs booking-service.
- Studio times shown to guests are on the studio's own clock, not the visitor's.
- Client-rendered SPA: search engines see an empty page. It needs prerendering or SSR before launch. `robots.txt`, `sitemap.xml` and per-page titles and descriptions (`useSeo`) are in place for when it does.
- Still skeletons (`ComingSoon`): owner earnings and payouts, admin payments, refunds, commission and reports (all wait for payment-service), and owner and admin settings (no backend defined).

### Before this is shown to anyone outside the team
- `admin` / `admin` holds the ADMIN role and is reachable on the public tunnel.
- `.vscode/launch.json` is tracked in git with a password in it, and the repository is on GitHub.
- The CC BY-SA photographs need their attribution on the page. See `public/img/CREDITS.md`.
