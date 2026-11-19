package com.autocare;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@EnabledIf("isDbAvailable")
class AutoCareApplicationTests {

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        MySqlTestDatabase.configureProperties(registry);
    }

    static boolean isDbAvailable() {
        return MySqlTestDatabase.isAvailable();
    }

    @Test
    @DisplayName("Application context boots successfully with MySQL")
    void contextLoads() {
        assertTrue(true, "AutoCare Spring application context loaded successfully.");
    }
}
