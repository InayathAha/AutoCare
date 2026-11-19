package com.autocare;

import org.springframework.test.context.DynamicPropertyRegistry;

public final class MySqlTestDatabase {

    private static final String MYSQL_URL = System.getenv("MYSQL_URL");

    private MySqlTestDatabase() {
    }

    public static void configureProperties(DynamicPropertyRegistry registry) {
        if (isConfigured()) {
            registry.add("spring.datasource.url", () -> MYSQL_URL);
            registry.add("spring.datasource.username", () -> System.getenv().getOrDefault("MYSQL_USERNAME", "autocare"));
            registry.add("spring.datasource.password", () -> System.getenv().getOrDefault("MYSQL_PASSWORD", "autocare"));
        } else {
            registry.add("spring.autoconfigure.exclude", () ->
                    "org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration," +
                            "org.springframework.boot.autoconfigure.orm.jpa.HibernateJpaAutoConfiguration," +
                            "org.springframework.boot.autoconfigure.flyway.FlywayAutoConfiguration");
        }
    }

    public static boolean isAvailable() {
        return isConfigured();
    }

    private static boolean isConfigured() {
        return MYSQL_URL != null && MYSQL_URL.startsWith("jdbc:mysql:");
    }
}
