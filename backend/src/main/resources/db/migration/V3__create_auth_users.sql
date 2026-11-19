CREATE TABLE auth_users (
    employee_id  VARCHAR(36)  NOT NULL PRIMARY KEY,
    password_hash VARCHAR(60) NOT NULL,
    created_at   DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_auth_users_employee FOREIGN KEY (employee_id)
        REFERENCES employees(employee_id) ON DELETE CASCADE
);
