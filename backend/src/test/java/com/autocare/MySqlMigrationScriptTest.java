package com.autocare;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class MySqlMigrationScriptTest {

    @Test
    @DisplayName("Initial MySQL migration defines all application tables and constraints")
    void migrationContainsMySqlSchema() throws IOException {
        try (InputStream input = getClass().getClassLoader()
                .getResourceAsStream("db/migration/V1__init_schema.sql")) {
            assertThat(input).isNotNull();
            String sql = new String(input.readAllBytes(), StandardCharsets.UTF_8);
            String normalizedSql = sql.replaceAll("\\s+", " ");
            Set<String> tables = Set.of(
                    "customers", "vehicles", "employees", "inventory_items",
                    "invoices", "service_tasks", "task_used_parts"
            );

            for (String table : tables) {
                assertThat(normalizedSql).containsIgnoringCase("CREATE TABLE " + table);
            }
            assertThat(sql).containsIgnoringCase("DATETIME(6)")
                    .containsIgnoringCase("DECIMAL(10,2)")
                    .containsIgnoringCase("AUTO_INCREMENT")
                    .containsIgnoringCase("ON DELETE RESTRICT")
                    .containsIgnoringCase("CHECK (stock_quantity >= 0)")
                    .containsIgnoringCase("vehicles_type_columns")
                    .containsIgnoringCase("employees_role_columns");
        }
    }

    @Test
    @DisplayName("Authentication migration stores password hashes against employees")
    void authenticationMigrationCreatesEmployeeLinkedAccounts() throws IOException {
        try (InputStream input = getClass().getClassLoader()
                .getResourceAsStream("db/migration/V3__create_auth_users.sql")) {
            assertThat(input).isNotNull();
            String sql = new String(input.readAllBytes(), StandardCharsets.UTF_8);
            assertThat(sql).containsIgnoringCase("CREATE TABLE auth_users")
                    .containsIgnoringCase("password_hash VARCHAR(60)")
                    .containsIgnoringCase("REFERENCES employees(employee_id)")
                    .containsIgnoringCase("ON DELETE CASCADE");
        }
    }
}
