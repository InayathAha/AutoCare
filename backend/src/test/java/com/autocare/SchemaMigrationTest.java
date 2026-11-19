package com.autocare;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@DisplayName("T3.1 - Flyway Schema & MySQL Persistence Acceptance")
@EnabledIf("isDbAvailable")
class SchemaMigrationTest {

    private static final Set<String> EXPECTED_TABLES = Set.of(
            "customers", "vehicles", "employees", "inventory_items",
            "invoices", "service_tasks", "task_used_parts", "auth_users"
    );

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        MySqlTestDatabase.configureProperties(registry);
    }

    static boolean isDbAvailable() {
        return MySqlTestDatabase.isAvailable();
    }

    @Test
    @DisplayName("Flyway migration is applied and all application tables exist in MySQL")
    void mysqlMigrationApplied() {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT table_name FROM information_schema.tables WHERE table_schema = DATABASE()"
        );
        Set<String> tableNames = rows.stream()
                .map(row -> ((String) row.get("TABLE_NAME")).toLowerCase())
                .collect(java.util.stream.Collectors.toSet());

        assertThat(tableNames).containsAll(EXPECTED_TABLES);
    }
}
