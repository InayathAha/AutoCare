# AutoCare — Viva Defence Pack & Architectural Guide

This comprehensive pack prepares the team for the oral examination and viva defence. Every architectural claim, design pattern, and line reference in this document is verified against the actual AutoCare codebase.

---

## 1. Five-Minute Live Demo Script (Scenario 1)

Follow this exact workflow during the presentation / viva:

### 1. Start the System & Verify Services
1. **Local MySQL 8.4:** Ensure MySQL Server 8.4 is running locally on port `3306` with the `autocare` database created:
   ```sql
   CREATE DATABASE autocare CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
   ```
2. **Backend (Spring Boot 3 + Java 21):**
   ```powershell
   cd backend
   # Start backend with the dev profile (applies V1 schema + V2 dev seed data)
   $env:AUTOCARE_BOOTSTRAP_MANAGER_EMAIL = "inayathahamed85@gmail.com"
   $env:AUTOCARE_BOOTSTRAP_MANAGER_PASSWORD = "Password1234!"
   mvn spring-boot:run "-Dspring-boot.run.profiles=dev"
   ```
   *(API runs at `http://localhost:8080/api/v1`)*.
3. **Frontend (npm workspaces monorepo):**
   From the repository root:
   ```bash
   # Run the desktop UI in the browser (Vite dev server)
   npm run desktop:dev
   ```
   *(Opens `http://localhost:5173`)*. Alternatively, highlight the native Windows Tauri desktop app via `npm run desktop:tauri`, or the offline-capable Android mobile client via `npm run mobile:start`.

---

### 2. Authentication & Role-Based Access Control (RBAC)
1. **Manager Sign-In:**
   - On the login screen, enter Manager email (`inayathahamed85@gmail.com`) and password (`Password1234!`).
   - *(Point out to examiner)*: The app enforces session-based authentication with `HttpOnly` cookies and CSRF protection.
2. **Admin Dashboard:**
   - Note the **Dashboard** metrics: Active Tasks, Low Stock alerts, Unpaid Invoices, and Total Customers.
   - Point out that as a **Manager (`MANAGER`)**, all navigation tabs are visible: **Customers**, **Customer Detail**, **Employees**, **Task Board**, **Inventory**, **Invoices**, **Invoice Detail**, and **Receipt**.

---

### 3. Customer & Vehicle Registration (Dynamic Polymorphism Demo)
1. Click **"Customers"** tab:
   - Click **"+ New Customer"**: Register `"John Doe"`, phone `"0771234567"`, email `"john.doe@example.com"`.
2. Select John Doe and click **"+ Register Vehicle"**:
   - Choose **Type: CAR**, Plate: `"WP-CAB-1234"`, Make: `"Toyota"`, Model: `"Corolla"`, Seating Capacity: `5`.
   - **Point out to examiner (Dynamic Polymorphism):** The `baseServiceFee` is automatically evaluated as **$50.00** via runtime dispatch to [`Car.getBaseServiceFee()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Car.java#L70).
   - If a **VAN** were registered, it would call [`Van.getBaseServiceFee()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Van.java#L73) returning **$85.00**; for a **MOTORCYCLE**, [`Motorcycle.getBaseServiceFee()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Motorcycle.java#L70) returns **$30.00**. No `instanceof` or `switch` checks are used anywhere.

---

### 4. Open Invoice (Billable Realization & Composition)
1. Click **"Invoices"** tab:
   - Click **"+ Open New Invoice"**, select customer `"John Doe"` and vehicle `"WP-CAB-1234"`.
2. View **Invoice Detail**:
   - Status is `OPEN`. Base vehicle service fee is initialized at **$50.00**, discount is **$0.00**, subtotal is **$50.00**.
   - Point out that `Invoice` implements the [`Billable`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Billable.java#L8) interface.

---

### 5. Task Dispatch, Stock Depletion & Mechanic Assignment
1. In Invoice Detail (or via **"Task Board"**):
   - Click **"+ New Task"**: Description `"Standard 5,000km Engine Maintenance"`, assign to mechanic `"Dave Miller"`.
2. **Add Used Parts (Snapshot Pricing & Stock Locking):**
   - Select part `"OIL-5W30"`, Quantity `2`.
   - Unit price is captured at $35.00 (snapshot price) $\rightarrow$ Parts cost is **$70.00**.
   - Point out that pessimistic row-level locking (`SELECT ... FOR UPDATE`) prevents race conditions during stock deduction.
3. **Log Labor Hours:**
   - Enter `1.5` hours.
   - Using the garage hourly labor rate ($20.00/hr) $\rightarrow$ Labor charge is **$30.00**.
   - Total task cost: $\$70.00 \text{ (parts)} + \$30.00 \text{ (labor)} = \$100.00$.

---

### 6. Finite State Machine Progression & Domain Invariants
1. On the task card, click **"Start Task"**:
   - State advances: `PENDING` $\rightarrow$ `IN_PROGRESS` via [`ServiceTask.startTask()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/ServiceTask.java#L238).
2. Click **"Complete Task"**:
   - State advances: `IN_PROGRESS` $\rightarrow$ `COMPLETED` via [`Mechanic.completeServiceTask()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Mechanic.java#L116) calling [`ServiceTask.markCompleted()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/ServiceTask.java#L245).
   - **Invariant Enforcement:** Once `COMPLETED`, the task is locked against further mutations (parts, labor, or status changes are rejected with `BusinessRuleViolationException`).

---

### 7. Static Polymorphism (Overloaded Discounts) & Tax Calculation
1. Return to **"Invoice Detail"**:
   - Subtotal is recomputed dynamically: $\text{Base Fee (\$50.00)} + \text{Task Cost (\$100.00)} = \$150.00$.
2. **Demonstrate Static Polymorphism (Compile-Time Overloading):**
   - **Overload 1 (Percentage):** Apply 10% discount via [`Invoice.applyDiscount(double percentage)`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java#L258).
     - Subtotal of $150.00 with 10% discount $\rightarrow$ Discount = $15.00.
     - *(Examiner Note)*: Disallow discounts $> 10\%$ without Manager approval via [`BillingPolicy`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/BillingPolicy.java).
   - **Overload 2 (Fixed Coupon):** Alternatively, apply coupon code `"SAVE10"` via [`Invoice.applyDiscount(String couponCode, double fixedReduction)`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java#L318) for a flat $10.00 discount.
3. **Issue Invoice:**
   - Click **"Issue Invoice"**: Status transitions `OPEN` $\rightarrow$ `ISSUED` via [`Invoice.issue()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java#L417).
   - Total calculation freezes: Subtotal ($150.00) - Discount ($10.00 coupon) = $140.00.
   - Tax at 8%: $\$140.00 \times 0.08 = \$11.20$. Grand Total: **$151.20**.

---

### 8. Settlement, Loyalty Accrual & Monospace Receipt
1. Click **"Settle Invoice"**:
   - Status transitions `ISSUED` $\rightarrow$ `PAID` via [`Invoice.settle()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java#L438).
2. Click **"View / Print Receipt"**:
   - Displays printable ASCII receipt generated polymorphically via [`Billable.generateReceipt()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java#L455).
3. **Verify Side Effects:**
   - Go to **"Customers"**: John Doe has automatically earned **15 loyalty points** ($\lfloor 151.20 \times 0.1 \rfloor$).
   - Go to **"Inventory"**: `"OIL-5W30"` stock is reduced from 40 to 38.

---

### 9. Role-Based Access Control Contrast (Mechanic vs Manager)
1. Log out from the Manager account.
2. Sign in as Mechanic `"Dave Miller"` (after provisioning a password).
3. **Point out to examiner:**
   - As a `MECHANIC`, the navigation bar hides **Employees** (and confidential salaries) and **Invoices**.
   - The mechanic can view customer and vehicle details, open the **Task Board**, update task diagnostics, attach parts, log labor hours, and transition tasks to `COMPLETED`.
   - Any direct REST call by a mechanic to invoice settlement or payroll is denied by Spring Security with HTTP 403 `FORBIDDEN`.

---

### 10. Multi-Client Architecture & Offline Capabilities
1. **Desktop App (Tauri v2):** Demonstrates Windows desktop packaging (`packages/desktop-windows`) that can bundle the Spring Boot backend jar and local MySQL server.
2. **Android App (Expo SDK + SQLite Offline Sync):** Demonstrates the mobile app (`packages/mobile-android`) where mechanics on the garage floor can work offline. Changes are stored in a local SQLite outbox and synchronized through the shared [`@autocare/core-logic`](file:///C:/Users/inaya/Desktop/oop/packages/core-logic/src/offline/sync.ts) engine back to the Java REST API, where the Java domain model re-validates all business invariants.

---

## 2. Core OOP Principles Mapping Matrix

| OOP Concept | Evidence in AutoCare Codebase | File Location | Key Method / Annotation / Citation |
|---|---|---|---|
| **Encapsulation & Rich Domain Model** | Strictly private fields, zero public setters for mutable business state, domain invariant guards. | [`InventoryItem.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/InventoryItem.java)<br>[`ServiceTask.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/ServiceTask.java)<br>[`Invoice.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java)<br>[`AuthUser.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/security/AuthUser.java) | `deductStock(int)` (L148)<br>`startTask()` (L238), `markCompleted()` (L245)<br>`calculateSubtotal()` (L370), `issue()` (L417)<br>`changePasswordHash()` (L57) |
| **Inheritance** | Single-table inheritance hierarchy for vehicles; mapped inheritance for employees and personnel. | [`Vehicle.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Vehicle.java)<br>[`Car.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Car.java)<br>[`Person.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Person.java)<br>[`Employee.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Employee.java) | `@Inheritance(strategy = SINGLE_TABLE)`<br>`Car extends Vehicle`<br>`Person -> Employee -> Mechanic, Manager` |
| **Dynamic Polymorphism (Overriding)** | Method overriding without `instanceof` or `switch` on type; runtime method dispatch. | [`Vehicle.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Vehicle.java)<br>[`Car.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Car.java)<br>[`Van.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Van.java)<br>[`Employee.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Employee.java)<br>[`Mechanic.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Mechanic.java) | `Vehicle.getBaseServiceFee()` (L102)<br>`Car.getBaseServiceFee()` ($50, L70)<br>`Van.getBaseServiceFee()` ($85, L73)<br>`Employee.calculateSalary()` (L87)<br>`Mechanic.calculateSalary()` (L135) |
| **Static Polymorphism (Overloading)** | Compile-time method overloading with distinct signatures for percentage vs coupon discounts. | [`Invoice.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java) | `applyDiscount(double percentage)` (L258)<br>`applyDiscount(String couponCode, double fixedReduction)` (L318) |
| **Abstraction** | Abstract classes specifying shared contracts and state; pure interfaces for decoupled behavior. | [`Person.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Person.java)<br>[`Employee.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Employee.java)<br>[`Vehicle.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Vehicle.java)<br>[`Billable.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Billable.java) | `abstract class Person`<br>`abstract class Employee`<br>`abstract class Vehicle`<br>`public interface Billable` |
| **Interface Realization** | Realization of pure interface by persistent domain entity. | [`Billable.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Billable.java)<br>[`Invoice.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java) | `public class Invoice implements Billable`<br>`calculateTotal()` (L395)<br>`generateReceipt()` (L455) |
| **Composition** | Strong lifecycle ownership; tasks and used parts cannot exist outside their parent entity. | [`Invoice.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java)<br>[`ServiceTask.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/ServiceTask.java) | `@OneToMany(cascade = ALL, orphanRemoval = true)` on `Invoice.taskList`<br>`ServiceTask.usedParts` |
| **Aggregation** | Association where lifecycles are decoupled; deleting the customer does not cascade delete vehicles. | [`Customer.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Customer.java)<br>[`Vehicle.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Vehicle.java) | `Customer.vehicles` list; schema enforces `ON DELETE RESTRICT` |

---

## 3. Top 25 Viva Questions and Answers

### Q1: How does AutoCare demonstrate Dynamic Polymorphism (Method Overriding)?
**Answer:** Dynamic polymorphism is demonstrated in two core domain hierarchies:
1. **Vehicle Base Service Fee Calculation:** The abstract class [`Vehicle`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Vehicle.java#L102) defines `public abstract double getBaseServiceFee()`. Each concrete subclass overrides this method with its own rate without any type-checking:
   - [`Car.getBaseServiceFee()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Car.java#L70) returns `$50.00`.
   - [`Van.getBaseServiceFee()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Van.java#L73) returns `$85.00`.
   - [`Motorcycle.getBaseServiceFee()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Motorcycle.java#L70) returns `$30.00`.
   In [`Invoice.calculateSubtotal()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java#L370), the invoice invokes `vehicle.getBaseServiceFee()` through the base `Vehicle` reference. The JVM dispatches to the correct concrete method dynamically at runtime.
2. **Employee Salary Calculation:** [`Employee.calculateSalary()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Employee.java#L87) is abstract. [`Mechanic.calculateSalary()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Mechanic.java#L135) computes $\text{baseSalary} + (\text{overtimeHours} \times \text{hourlyRate})$, while [`Manager.calculateSalary()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Manager.java#L71) computes $\text{baseSalary} + \text{monthlyBonus}$.

---

### Q2: How does AutoCare demonstrate Static Polymorphism (Method Overloading)?
**Answer:** Static polymorphism (compile-time method overloading) is implemented in [`Invoice.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java):
1. [`applyDiscount(double percentage)`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java#L258) calculates a percentage reduction on the subtotal and validates against manager-approval thresholds.
2. [`applyDiscount(String couponCode, double fixedReduction)`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java#L318) validates a promotional coupon against configured garage policy and applies a fixed dollar reduction.
The Java compiler resolves the target method signature at compile time based on parameter arity and types.

---

### Q3: Why are there no public setters for invoice totals or task status? How is Encapsulation maintained?
**Answer:** In accordance with Domain-Driven Design (DDD) and strict OOP encapsulation, domain entities are **rich models**, not anemic data structures:
- In [`Invoice.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java), fields `subtotal`, `taxAmount`, and `totalAmount` are strictly private with NO setters. They are derived properties recomputed exclusively by internal domain methods `calculateSubtotal()` and `calculateTotal()`. Exposing setters would allow external code to forge inconsistent financial states.
- In [`ServiceTask.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/ServiceTask.java), the `status` field cannot be modified arbitrarily. It is protected by [`startTask()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/ServiceTask.java#L238) and [`markCompleted()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/ServiceTask.java#L245), enforcing the legal state machine progression `PENDING -> IN_PROGRESS -> COMPLETED`.
- In [`InventoryItem.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/InventoryItem.java), `stockQuantity` is modified solely through `deductStock(quantity)` and `restock(quantity)`.
- In [`AuthUser.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/security/AuthUser.java#L57), passwords are updated via `changePasswordHash()` rather than a generic setter.

---

### Q4: Why are `Person`, `Employee`, and `Vehicle` abstract classes rather than concrete classes or interfaces?
**Answer:**
- They represent generalized domain abstractions that cannot exist as independent instances. You cannot register an unspecified "Vehicle" without knowing if it is a Car, Van, or Motorcycle; similarly, you cannot hire an "Employee" without knowing their operational role (Mechanic or Manager).
- Abstract classes allow sharing common persistent fields (`name`, `phone`, `email` in `Person`; `licensePlate`, `brand`, `model` in `Vehicle`) and common logic (`getContactDetails()`), while forcing subclasses to implement role-specific behaviors through abstract methods (`displayProfile()`, `calculateSalary()`, `getBaseServiceFee()`). Pure interfaces cannot hold persistent JPA column state.

---

### Q5: What is the purpose of the `Billable` interface? Why not just put those methods on `Invoice`?
**Answer:** The [`Billable`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Billable.java) interface decouples the billing contract from the concrete `Invoice` entity:
```java
public interface Billable {
    double calculateTotal();
    String generateReceipt();
}
```
This adheres to the **Interface Segregation Principle** and the **Dependency Inversion Principle**. In future iterations, other billable sources (e.g. `DirectPartSale`, `StorageFeeTicket`) can implement `Billable` and be processed polymorphically by accounting services or receipt printers (`List<Billable>`) without modifying the invoice domain logic.

---

### Q6: How does AutoCare enforce the Open/Closed Principle (OCP)?
**Answer:** The system is open for extension but closed for modification. If the garage adds a new vehicle type (e.g. `ElectricCar` or `HeavyTruck`):
1. We create a new subclass: `Truck extends Vehicle`.
2. We implement `getBaseServiceFee()` (e.g. $120.00) and `getVehicleType()`.
3. We register the type in `VehicleFactory`.
Existing calculation logic in `Invoice.calculateSubtotal()`, controllers, and repositories remains untouched. No conditional `if/else` ladders or `switch` statements need to be modified.

---

### Q7: How are business invariants enforced when service tasks transition status?
**Answer:** In [`ServiceTask.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/ServiceTask.java), status transitions are modeled as a strict finite-state machine:
- Allowed: `PENDING -> IN_PROGRESS` via `startTask()`.
- Allowed: `IN_PROGRESS -> COMPLETED` via `markCompleted()`.
- Forbidden: `PENDING -> COMPLETED` (skipping in-progress), `COMPLETED -> PENDING` (backward transitions), or re-triggering completion.
Any illegal transition throws `InvalidStateTransitionException`, which the REST layer maps to HTTP 409 Conflict. Furthermore, once `COMPLETED`, the task enforces immutability via `assertNotCompleted()`: no additional parts, labor hours, or diagnostic notes can be altered.

---

### Q8: How does the system handle concurrent stock deduction without race conditions?
**Answer:** In [`InventoryItemRepository.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/repository/InventoryItemRepository.java#L36), pessimistic row-level locking is used:
```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("SELECT i FROM InventoryItem i WHERE i.partCode = :partCode")
Optional<InventoryItem> findByPartCodeForUpdate(@Param("partCode") String partCode);
```
When a task attaches parts, `TaskService.addPart()` executes `SELECT ... FOR UPDATE` in MySQL. When two mechanics simultaneously attempt to use the last unit of a spare part, Transaction 1 acquires an exclusive row lock, decrements stock to 0, and commits. Transaction 2 unblocks, reads the updated stock (0), fails the domain check `item.deductStock(quantity)`, and throws `InsufficientStockException` (HTTP 409).

---

### Q9: How is Manager Authorization enforced for discounts exceeding policy limits?
**Answer:**
- In [`Invoice.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java#L290), `applyDiscount(double percentage, BillingPolicy policy, String managerId)` checks if `percentage > policy.maxUnapprovedDiscountPct()` (10%).
- If the percentage exceeds the threshold and `managerId` is null or blank, the domain model throws `InvalidDiscountException("... manager approval required")`.
- In `InvoiceService.java`, the service verifies that the `managerId` references an existing employee who is an instance of `Manager`, then invokes [`Manager.approveDiscount()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Manager.java#L80).
- Unauthorized attempts return HTTP 422 Unprocessable Entity with error code `INVALID_DISCOUNT`.

---

### Q10: How are database entities mapped to inheritance hierarchies in MySQL?
**Answer:** Both `Vehicle` and `Employee` use JPA's `InheritanceType.SINGLE_TABLE` strategy:
- `vehicles` table: Discriminator column `vehicle_type` (`'CAR'`, `'VAN'`, `'MOTORCYCLE'`) with sparse subclass columns (`seating_capacity`, `cargo_volume`, `engine_cc`).
- `employees` table: Discriminator column `employee_role` (`'MECHANIC'`, `'MANAGER'`) with role-specific columns (`specialization`, `overtime_hours`, `hourly_rate`, `monthly_bonus`).
To prevent invalid database records, SQL CHECK constraints in [`V1__init_schema.sql`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/resources/db/migration/V1__init_schema.sql) guarantee that subclass-specific columns are non-null only for their corresponding discriminator values.

---

### Q11: Why are Domain Entities never returned directly from REST controllers?
**Answer:** Returning JPA entities directly causes serious architectural issues:
1. **Encapsulation & Security:** Entities contain database metadata, unmanaged proxies, or sensitive fields (such as password hashes in `AuthUser`).
2. **Circular Reference Serialization:** Bidirectional JPA relationships (`Invoice` $\leftrightarrow$ `ServiceTask`) trigger infinite recursion during Jackson JSON serialization.
3. **Contract Decoupling:** API contracts (`com.autocare.dto.*`) should evolve independently of internal database schemas. DTOs are immutable Java 21 `record` types that strictly define input/output contracts.

---

### Q12: How are DTOs synchronized between backend and frontend?
**Answer:** Backend DTOs are Java 21 `record` instances located in `backend/src/main/java/com/autocare/dto/`. In the frontend monorepo, they are mirrored field-for-field as TypeScript interfaces in [`packages/core-logic/src/types/index.ts`](file:///C:/Users/inaya/Desktop/oop/packages/core-logic/src/types/index.ts). Because `@autocare/core-logic` is a shared workspace package, both the Windows desktop client and the Android mobile client share the exact same DTO definitions with zero code duplication.

---

### Q13: How does AutoCare handle monetary calculations without floating-point errors?
**Answer:** While public method signatures in the UML specification use `double` for module requirements, all internal math inside domain entities ([`Invoice`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java), [`ServiceTask`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/ServiceTask.java), [`InventoryItem`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/InventoryItem.java)) converts monetary amounts to `BigDecimal` with scale 2 and `RoundingMode.HALF_UP`:
```java
BigDecimal sub = BigDecimal.valueOf(calculateSubtotal()).setScale(2, RoundingMode.HALF_UP);
BigDecimal pct = BigDecimal.valueOf(percentage).divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
this.discountAmount = sub.multiply(pct).setScale(2, RoundingMode.HALF_UP);
```
This eliminates IEEE 754 floating-point rounding inaccuracies (e.g. `0.1 + 0.2 = 0.30000000000000004`).

---

### Q14: How does the system prevent deleting a customer who has registered vehicles or active invoices?
**Answer:** A multi-layered defense is implemented:
1. **Database Schema Level:** In `V1__init_schema.sql`, foreign keys on `vehicles.customer_id` and `invoices.customer_id` specify `ON DELETE RESTRICT`.
2. **Domain/Service Level:** In `CustomerService.delete()`, the service queries whether vehicles or invoices exist.
3. Attempting to delete a customer with dependent records triggers a `DataIntegrityViolationException`, which [`GlobalExceptionHandler`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/exception/GlobalExceptionHandler.java) translates to HTTP 409 Conflict with code `FK_CONSTRAINT`.

---

### Q15: What is Snapshot Pricing and why is it implemented on `TaskUsedPart`?
**Answer:** In [`TaskUsedPart.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/TaskUsedPart.java), the entity captures the `unitPrice` of the inventory item at the exact moment the part is attached to the service task. If the garage manager subsequently increases the retail price of `"OIL-5W30"` in inventory, previously recorded tasks and historical invoices retain their original snapshot price, guaranteeing financial audit integrity.

---

### Q16: How is the Factory Pattern implemented in AutoCare?
**Answer:** In `VehicleFactory.java` and `EmployeeFactory.java`:
- [`VehicleFactory.createVehicle(VehicleRequest, Customer)`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/service/VehicleFactory.java) receives a request DTO, inspects the polymorphic `type` discriminator (`CAR`, `VAN`, `MOTORCYCLE`), validates type-specific constraints (e.g. positive seating capacity for Cars, cargo volume for Vans), and instantiates the proper subclass.
- Services depend on the Factory abstraction rather than directly instantiating concrete subclasses with `new`.

---

### Q17: What is the difference between Composition and Aggregation in the AutoCare domain?
**Answer:**
- **Composition (Strong Ownership):** The relationship between `Invoice` and `ServiceTask`, and between `ServiceTask` and `TaskUsedPart`. A `ServiceTask` cannot exist without an `Invoice`. In `Invoice.java`:
  ```java
  @OneToMany(mappedBy = "invoice", cascade = CascadeType.ALL, orphanRemoval = true)
  private List<ServiceTask> taskList = new ArrayList<>();
  ```
  If an unissued invoice is deleted, its tasks and used parts are deleted with it.
- **Aggregation (Independent Lifecycles):** The relationship between `Customer` and `Vehicle`. While a vehicle belongs to a customer, a vehicle exists as an independent asset in the garage system. Deleting a customer does NOT cascade-delete their registered vehicles; rather, the foreign key constraint `ON DELETE RESTRICT` forbids deletion while vehicles exist.

---

### Q18: How does loyalty point accrual and redemption operate?
**Answer:**
- **Accrual:** When an invoice is settled ([`Invoice.settle()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Invoice.java#L438)), the customer automatically earns 1 loyalty point for every full $10 spent ($\lfloor \text{totalAmount} / 10 \rfloor$) via [`Customer.addLoyaltyPoints()`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Customer.java#L97).
- **Redemption:** Points can be redeemed via [`Customer.redeemPoints(points)`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/domain/Customer.java#L110). The requested points must be positive and cannot exceed the customer's current balance, returning `false` or throwing `BusinessRuleViolationException` on violation.

---

### Q19: What exception handling architecture is used?
**Answer:** All custom business exceptions inherit from `AutoCareException extends RuntimeException` (e.g. `InsufficientStockException`, `InvalidStateTransitionException`, `BusinessRuleViolationException`). A centralized [`GlobalExceptionHandler`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/exception/GlobalExceptionHandler.java) (`@RestControllerAdvice`) intercepts all domain exceptions, Spring validation errors (`MethodArgumentNotValidException`), and database constraint violations, transforming them into uniform RFC-compliant `ApiError` JSON payloads with timestamp, HTTP status, error code, path, and field errors.

---

### Q20: What automated testing strategies verify the system?
**Answer:** AutoCare employs a test pyramid verified by JUnit 5, Mockito, and AssertJ:
1. **Domain Unit Tests:** Pure isolated unit tests verifying domain invariants without Spring or database dependencies (`InvoiceTest`, `ServiceTaskTest`, `InventoryItemTest`, `VehicleTest`, `CustomerTest`).
2. **Repository Integration Tests:** Direct tests against MySQL 8.4 verifying Flyway migrations, polymorphic single-table persistence, and pessimistic locking (`RepositoryIntegrationTest`).
3. **Service Integration Tests:** Tests verifying transactional rollbacks and repository orchestration (`TaskServiceIntegrationTest`).
4. **End-to-End Scenarios:** Full workflow tests using `MockMvc` simulating complete HTTP API sequences across all 5 user scenarios (`EndToEndScenariosTest`).

---

### Q21: How does the system implement Role-Based Access Control (RBAC)?
**Answer:** Authentication and authorization are implemented using Spring Security:
1. **Dual Roles:** `ROLE_MANAGER` (garage owner/admin) and `ROLE_MECHANIC` (workshop technician).
2. **Deny-by-Default Security Filter Chain:** In [`SecurityConfig.java`](file:///C:/Users/inaya/Desktop/oop/backend/src/main/java/com/autocare/security/SecurityConfig.java#L79), `anyRequest().hasRole("MANAGER")` secures all endpoints by default.
3. **Staff Access Rules:** Only explicitly listed endpoints in `STAFF_READABLE` (viewing customers, vehicles, inventory, task board, creating tasks assigned to oneself, updating diagnostics, logging parts/labor, and changing one's own password) are accessible to `MECHANIC`.
4. **Confidentiality:** Mechanic accounts cannot view employee payroll/salaries, cannot access invoice settlement or billing receipts, and cannot modify customer or inventory master records.

---

### Q22: How is Code Reuse achieved between Desktop and Mobile clients?
**Answer:** The frontend is structured as an **npm-workspaces monorepo**:
- [`packages/core-logic`](file:///C:/Users/inaya/Desktop/oop/packages/core-logic): Contains shared TypeScript interfaces (mirroring backend Java records), REST API clients, access-level helpers, session managers, and the offline sync engine. It has zero DOM or React Native dependencies.
- [`packages/desktop-windows`](file:///C:/Users/inaya/Desktop/oop/packages/desktop-windows): The React 19 + Vite desktop application, packaged with Tauri v2.
- [`packages/mobile-android`](file:///C:/Users/inaya/Desktop/oop/packages/mobile-android): The React Native (Expo Router) Android mobile application.
Both clients import directly from `@autocare/core-logic`, eliminating code duplication and ensuring contract fidelity across platforms.

---

### Q23: How do the Android app's offline capabilities maintain system-of-record integrity?
**Answer:**
- **System of Record:** The backend MySQL database and Java domain model remain the single authoritative system of record.
- **Client Cache & Outbox:** The mobile device maintains a local SQLite database storing assigned tasks and an outbox of pending actions (e.g. `startTask`, `completeTask`).
- **Pre-Validation:** The client uses [`taskTransitions.ts`](file:///C:/Users/inaya/Desktop/oop/packages/core-logic/src/offline/taskTransitions.ts) purely as pre-validation for responsive UI feedback.
- **Replay & Server-Side Enforcement:** When network connectivity is restored, the [`OfflineSync`](file:///C:/Users/inaya/Desktop/oop/packages/core-logic/src/offline/sync.ts) engine replays queued outbox commands to the Spring Boot REST API. The Java domain model (`ServiceTask`) re-validates all state machine transitions and invariants. Any rejected transition is surfaced to the technician, preventing out-of-sync corruption.

---

### Q24: How is the Desktop Windows app packaged with Tauri v2?
**Answer:**
- The desktop app uses **Tauri v2** with a native Windows webview wrapper around the React frontend.
- **Cross-Site Cookie Handling:** Because Tauri runs on `http://tauri.localhost`, which the browser treats as cross-site to `http://localhost:8080`, backend session cookies and CSRF tokens are configured with `SameSite=None` and `Secure=true` in desktop mode.
- **Process Orchestration:** The Tauri desktop launcher can automatically launch the compiled Spring Boot jar and connect to either a local MySQL server or an embedded private MySQL instance running on port 3307.

---

### Q25: Why is a Rich Domain Model superior to an Anemic Domain Model for this project?
**Answer:**
- In an **Anemic Domain Model** (an anti-pattern), entities are passive property bags containing only getters and setters, while all business logic is placed into Service classes. This violates OOP encapsulation because entity state can be mutated into invalid states anywhere in the application.
- In AutoCare's **Rich Domain Model**, entities encapsulate both state and behavior. Invariants (e.g. stock cannot be negative, tasks cannot skip states, invoice totals cannot be manually overwritten) are enforced directly within domain entity methods (`deductStock`, `startTask`, `calculateTotal`). Services act solely as orchestrators (loading entities, invoking domain methods, persisting changes).

---

## 4. Examiner Defense Traps & Cheat Sheet

| Potential Examiner "Trap" | How to Defend Your Design Confidently |
|---|---|
| *"Why didn't you use Lombok `@Data` or `@Setter` on your domain entities?"* | *"Lombok `@Data` automatically generates public setters for every field, which destroys OOP encapsulation and allows external classes to bypass domain invariants. We wrote encapsulation methods by hand to ensure entities remain rich models."* |
| *"Why does `Invoice.calculateSubtotal()` recalculate on the fly instead of reading a saved field?"* | *"It guarantees that the subtotal is always consistent with the underlying vehicle base fee and itemized task list. If a task's labor hours or parts change, the subtotal is automatically accurate without risk of stale cached state."* |
| *"Why didn't you use an in-memory database like H2?"* | *"The project specification requires a production-grade relational database (MySQL 8.4). MySQL supports true pessimistic row-level locking (`SELECT ... FOR UPDATE`), transaction isolation, and native SQL CHECK constraints that match our Flyway schema."* |
| *"Why did you use `SINGLE_TABLE` inheritance instead of `JOINED` for Vehicles and Employees?"* | *"Single-table inheritance offers the highest query performance by eliminating SQL JOIN overhead when loading polymorphic collections. We guarantee schema integrity by defining SQL CHECK constraints that enforce subclass column non-nullness based on the discriminator."* |
| *"Why did you use `BigDecimal` internally if the UML shows `double`?"* | *"Binary floating-point types (`double`) suffer from IEEE 754 precision drift, which is unacceptable for financial software. We preserved the UML's public method signatures (`double`) while internally doing all calculations using `BigDecimal` with scale 2 and `RoundingMode.HALF_UP`."* |
| *"Why is password hashing done in `AuthUser` rather than having a setter?"* | *"Encapsulation applies to security credentials as well. `AuthUser.changePasswordHash()` requires an explicit domain action and enforces non-nullness, preventing accidental blanking of password hashes."* |
| *"What happens if a mobile technician completes a task offline, but the task was already cancelled on the server?"* | *"The mobile SQLite database is only an offline cache. When the outbox replays to the REST API, the Java backend's `ServiceTask` finite-state machine rejects the transition, and the sync engine flags the conflict rather than corrupting the system of record."* |
