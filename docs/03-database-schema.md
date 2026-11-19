# 03 — Database Schema (MySQL)

Source: the ERD (single-table inheritance for vehicles and employees, a junction table for parts consumption, a historical price snapshot, `ON DELETE RESTRICT` everywhere).
Owner: Persistence layer (Bhakeer). Engine: MySQL 8.4, accessed **only** through Spring Data JPA / JDBC.

## 1. Entities and relationships

| Relationship | Cardinality | FK |
|---|---|---|
| customers → vehicles | 1 : 0..* | `vehicles.customer_id` |
| customers → invoices | 1 : 0..* | `invoices.customer_id` |
| vehicles → invoices | 1 : 0..* | `invoices.license_plate` |
| invoices → service_tasks | 1 : 1..* | `service_tasks.invoice_id` |
| employees → service_tasks | 1 : 0..* | `service_tasks.assigned_mechanic_id` (must reference a MECHANIC) |
| employees → auth_users | 1 : 0..1 | `auth_users.employee_id` |
| service_tasks ↔ inventory_items | M : N | via `task_used_parts` |

Design notes carried over from the ERD:

- **Single-table inheritance** for `vehicles` (discriminator `vehicle_type`) and `employees` (discriminator `employee_role`) to avoid excess joins. Subclass-only columns are nullable.
- **Historical price snapshot:** `task_used_parts.unit_price` records the selling price at attach time, so later price changes never alter old invoices.
- **Referential integrity:** all FKs use `ON DELETE RESTRICT`.
- **ID strategy:** `VARCHAR(36)` UUID strings, with natural keys for vehicles (plate) and inventory (part code).
- **Authentication credentials:** `auth_users` stores a BCrypt password hash per employee; roles remain derived from the employee discriminator.

## 2. Flyway migration `V1__init_schema.sql`

```sql
-- Customers
CREATE TABLE customers (
    customer_id    VARCHAR(36)  PRIMARY KEY,
    name           VARCHAR(100) NOT NULL,
    phone          VARCHAR(20)  NOT NULL,
    email          VARCHAR(100) NOT NULL UNIQUE,
    loyalty_points INTEGER      NOT NULL DEFAULT 0 CHECK (loyalty_points >= 0),
    created_at     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at     DATETIME(6)
);

-- Vehicles (single-table inheritance)
CREATE TABLE vehicles (
    license_plate    VARCHAR(20)   PRIMARY KEY,
    customer_id      VARCHAR(36)   NOT NULL,
    brand            VARCHAR(50)   NOT NULL,
    model            VARCHAR(50)   NOT NULL,
    vehicle_type     VARCHAR(20)   NOT NULL CHECK (vehicle_type IN ('CAR','VAN','MOTORCYCLE')),
    base_service_fee DECIMAL(10,2) NOT NULL CHECK (base_service_fee >= 0),
    seating_capacity INTEGER       CHECK (seating_capacity > 0),   -- Car only
    cargo_volume     DECIMAL(6,2)  CHECK (cargo_volume > 0),        -- Van only
    engine_cc        INTEGER       CHECK (engine_cc > 0),          -- Motorcycle only
    registered_at    DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT vehicles_type_columns CHECK (
        (vehicle_type = 'CAR'        AND seating_capacity IS NOT NULL) OR
        (vehicle_type = 'VAN'        AND cargo_volume     IS NOT NULL) OR
        (vehicle_type = 'MOTORCYCLE' AND engine_cc        IS NOT NULL)
    ),
    CONSTRAINT fk_vehicles_customer FOREIGN KEY (customer_id)
        REFERENCES customers(customer_id) ON DELETE RESTRICT
);
CREATE INDEX idx_vehicles_customer ON vehicles(customer_id);

-- Employees (single-table inheritance)
CREATE TABLE employees (
    employee_id    VARCHAR(36)   PRIMARY KEY,
    name           VARCHAR(100)  NOT NULL,
    phone          VARCHAR(20)   NOT NULL,
    email          VARCHAR(100)  NOT NULL UNIQUE,
    base_salary    DECIMAL(10,2) NOT NULL CHECK (base_salary >= 0),
    employee_role  VARCHAR(30)   NOT NULL CHECK (employee_role IN ('MECHANIC','MANAGER')),
    specialization VARCHAR(50),                                    -- Mechanic only
    overtime_hours INTEGER       CHECK (overtime_hours >= 0),      -- Mechanic only
    hourly_rate    DECIMAL(10,2) CHECK (hourly_rate >= 0),         -- Mechanic only
    monthly_bonus  DECIMAL(10,2) CHECK (monthly_bonus >= 0),       -- Manager only
    hired_at       DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT employees_role_columns CHECK (
        (employee_role = 'MECHANIC' AND overtime_hours IS NOT NULL AND hourly_rate IS NOT NULL) OR
        (employee_role = 'MANAGER'  AND monthly_bonus  IS NOT NULL)
    )
);

-- Inventory
CREATE TABLE inventory_items (
    part_code         VARCHAR(50)   PRIMARY KEY,
    part_name         VARCHAR(100)  NOT NULL,
    unit_price        DECIMAL(10,2) NOT NULL CHECK (unit_price >= 0),
    stock_quantity    INTEGER       NOT NULL CHECK (stock_quantity >= 0),
    reorder_threshold INTEGER       NOT NULL CHECK (reorder_threshold >= 0),
    last_restocked_at DATETIME(6)
);

-- Invoices
CREATE TABLE invoices (
    invoice_id      VARCHAR(36)   PRIMARY KEY,
    customer_id     VARCHAR(36)   NOT NULL,
    license_plate   VARCHAR(20)   NOT NULL,
    subtotal        DECIMAL(10,2) NOT NULL DEFAULT 0,
    discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    tax_rate        DECIMAL(5,2)  NOT NULL DEFAULT 0 CHECK (tax_rate >= 0),
    total_amount    DECIMAL(10,2) NOT NULL DEFAULT 0,
    payment_status  VARCHAR(20)   NOT NULL DEFAULT 'OPEN' CHECK (payment_status IN ('OPEN','ISSUED','PAID')),
    issued_at       DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    settled_at      DATETIME(6),
    CONSTRAINT fk_invoices_customer FOREIGN KEY (customer_id)
        REFERENCES customers(customer_id) ON DELETE RESTRICT,
    CONSTRAINT fk_invoices_vehicle FOREIGN KEY (license_plate)
        REFERENCES vehicles(license_plate) ON DELETE RESTRICT
);
CREATE INDEX idx_invoices_customer ON invoices(customer_id);
CREATE INDEX idx_invoices_vehicle  ON invoices(license_plate);

-- Service tasks (job cards)
CREATE TABLE service_tasks (
    task_id               VARCHAR(36)   PRIMARY KEY,
    invoice_id            VARCHAR(36)   NOT NULL,
    assigned_mechanic_id  VARCHAR(36)   NOT NULL,
    description           TEXT          NOT NULL,
    status                VARCHAR(20)   NOT NULL DEFAULT 'PENDING'
                          CHECK (status IN ('PENDING','IN_PROGRESS','COMPLETED')),
    billable_hours        DECIMAL(4,2)  NOT NULL DEFAULT 0 CHECK (billable_hours >= 0),
    labor_charge          DECIMAL(10,2) NOT NULL DEFAULT 0,
    parts_cost            DECIMAL(10,2) NOT NULL DEFAULT 0,
    total_task_cost       DECIMAL(10,2) NOT NULL DEFAULT 0,
    created_at            DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_tasks_invoice FOREIGN KEY (invoice_id)
        REFERENCES invoices(invoice_id) ON DELETE RESTRICT,
    CONSTRAINT fk_tasks_mechanic FOREIGN KEY (assigned_mechanic_id)
        REFERENCES employees(employee_id) ON DELETE RESTRICT
);
CREATE INDEX idx_tasks_invoice  ON service_tasks(invoice_id);
CREATE INDEX idx_tasks_mechanic ON service_tasks(assigned_mechanic_id);
CREATE INDEX idx_tasks_status   ON service_tasks(status);

-- Junction: parts consumed per task
CREATE TABLE task_used_parts (
    used_part_id BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    task_id      VARCHAR(36)   NOT NULL,
    part_code    VARCHAR(50)   NOT NULL,
    quantity     INTEGER       NOT NULL CHECK (quantity > 0),
    unit_price   DECIMAL(10,2) NOT NULL CHECK (unit_price >= 0),   -- snapshot
    subtotal     DECIMAL(10,2) NOT NULL,
    attached_at  DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_task_part UNIQUE (task_id, part_code),
    CONSTRAINT fk_used_parts_task FOREIGN KEY (task_id)
        REFERENCES service_tasks(task_id) ON DELETE RESTRICT,
    CONSTRAINT fk_used_parts_inventory FOREIGN KEY (part_code)
        REFERENCES inventory_items(part_code) ON DELETE RESTRICT
);
CREATE INDEX idx_used_parts_part ON task_used_parts(part_code);

```

Two small additions beyond the ERD, both to be logged in `DECISIONS.md`:

1. `UNIQUE (task_id, part_code)` on `task_used_parts`, so a part appears once per task, which matches `Map<InventoryItem,Integer>` in the UML. Adding the same part again merges quantity.
2. Type-specific `CHECK` constraints so a CAR row cannot lack `seating_capacity`, and so on.

Also note the `invoices.payment_status` column carries the three-step lifecycle (`OPEN → ISSUED → PAID`) described in `01-requirements.md`. The ERD lists `payment_status` but not its values.

Flyway migration `V3__create_auth_users.sql` creates the optional one-to-one `auth_users` table. It stores BCrypt hashes separately from employee records and cascades credential deletion when an employee is removed.

## 3. Local MySQL connection

Install and start MySQL 8.4 locally, create the application database and user, and then run the backend. The backend connects directly to `localhost:3306`; Flyway applies the schema on startup. Set the MYSQL variables from `.env.example` in your shell; Spring Boot does not load `.env` files automatically.

```sql
CREATE DATABASE autocare CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'autocare'@'localhost' IDENTIFIED BY 'autocare';
GRANT ALL PRIVILEGES ON autocare.* TO 'autocare'@'localhost';
```

`application.yml`:

```yaml
spring:
  datasource:
    url: ${MYSQL_URL}            # jdbc:mysql://localhost:3306/autocare
    username: ${MYSQL_USERNAME}
    password: ${MYSQL_PASSWORD}
    hikari:
      maximum-pool-size: 10
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
    properties:
      hibernate.jdbc.time_zone: UTC
  flyway:
    enabled: true
    locations: classpath:db/migration
```

`.env.example` (commit this, never the real `.env`):

```
MYSQL_URL=jdbc:mysql://localhost:3306/autocare?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
MYSQL_USERNAME=autocare
MYSQL_PASSWORD=autocare
```

Database integration tests run only when `MYSQL_URL` points to a configured MySQL server; otherwise they are skipped. Unit tests do not require a database.

## 4. JPA mapping cheat sheet

| Class | Mapping |
|---|---|
| `Person` | `@MappedSuperclass`; fields `id`, `name`, `phone`, `email` |
| `Customer` | `@Entity @Table("customers")`, `@AttributeOverride(name="id", column=@Column(name="customer_id", length=36))` |
| `Employee` | `@Entity @Table("employees") @Inheritance(SINGLE_TABLE) @DiscriminatorColumn(name="employee_role")`, id override → `employee_id` |
| `Mechanic` / `Manager` | `@DiscriminatorValue("MECHANIC")` / `("MANAGER")` |
| `Vehicle` | `@Entity @Table("vehicles") @Inheritance(SINGLE_TABLE) @DiscriminatorColumn(name="vehicle_type")`, `@Id` on `licensePlate` → `license_plate` |
| `Car` / `Van` / `Motorcycle` | `@DiscriminatorValue("CAR"/"VAN"/"MOTORCYCLE")` |
| `InventoryItem` | `@Id partCode`; `@Version` optional but recommended to catch concurrent stock updates |
| `ServiceTask` | `@ManyToOne(fetch=LAZY) Invoice`, `@ManyToOne(fetch=LAZY) Mechanic`, `@OneToMany(mappedBy="task", cascade=ALL, orphanRemoval=true) List<TaskUsedPart>` |
| `Invoice` | `@OneToMany(mappedBy="invoice", cascade=ALL, orphanRemoval=true) List<ServiceTask>` |

Field access (`@Id` on fields) keeps JPA from forcing public setters. Hibernate needs a no-arg constructor; make it `protected`.

Mapping gotchas:

- The discriminator column must not also be mapped as a normal field. Expose it through `getVehicleType()` and `getEmployeeRole()` returning constants.
- `Mechanic` and `Manager` columns are nullable at the table level; the entity fields use wrapper-safe defaults.
- `Invoice.status` maps to `payment_status`; keep the enum `InvoiceStatus {OPEN, ISSUED, PAID}`.
- Disable `open-in-view`, fetch lazily, and use `@EntityGraph` or fetch joins for invoice detail reads.

## 5. Repositories (`com.autocare.repository`)

```java
interface CustomerRepository extends JpaRepository<Customer, String> {
    boolean existsByEmail(String email);
}
interface VehicleRepository extends JpaRepository<Vehicle, String> {
    List<Vehicle> findByOwnerId(String customerId);
}
interface EmployeeRepository extends JpaRepository<Employee, String> {
    List<Mechanic> findMechanicsBySpecialization(String specialization); // use a typed query on Mechanic
}
interface InventoryItemRepository extends JpaRepository<InventoryItem, String> {
    @Query("select i from InventoryItem i where i.stockQuantity <= i.reorderThreshold")
    List<InventoryItem> findLowStock();
}
interface ServiceTaskRepository extends JpaRepository<ServiceTask, String> {
    List<ServiceTask> findByStatus(TaskStatus status);
    List<ServiceTask> findByAssignedMechanicEmployeeId(String mechanicId);
}
interface InvoiceRepository extends JpaRepository<Invoice, String> {
    List<Invoice> findByCustomerIdOrderByIssuedAtDesc(String customerId);
}
```

Adjust derived-query property paths to the final field names. Repositories contain no business logic.

## 6. Seed data (`V2__seed_dev_data.sql`, dev profile only)

Provide at least: 3 customers, 2 vehicles of each type, 2 mechanics (different specialisations), 1 manager, 8 inventory items with 2 below threshold, and 1 invoice with a completed task and used parts. Use this for demos and for frontend work before the full flow exists. Keep it out of the production profile (`spring.flyway.locations` per profile).

## 7. Persistence-layer acceptance checks

- Fresh local MySQL database migrates cleanly with Flyway.
- App boots with `ddl-auto=validate`.
- Saving a `Car` writes `vehicle_type='CAR'`, `base_service_fee=50.00`; loading returns a `Car` instance (not a bare `Vehicle`).
- Deleting a customer with vehicles fails with an FK violation, translated to HTTP 409.
- Attaching a part snapshots `unit_price`; changing `inventory_items.unit_price` afterwards does not alter the stored snapshot.
- Setting `stock_quantity` negative directly in SQL is rejected by the CHECK constraint (MySQL 8.0.16+).
