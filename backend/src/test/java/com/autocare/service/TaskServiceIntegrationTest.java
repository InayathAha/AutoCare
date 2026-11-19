package com.autocare.service;

import com.autocare.MySqlTestDatabase;
import com.autocare.domain.*;
import com.autocare.dto.TaskPartRequest;
import com.autocare.exception.InsufficientStockException;
import com.autocare.repository.*;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Milestone 4 / T4.1 Acceptance Test:
 * Verifies that TaskService.addPart runs in a single transactional unit of work:
 * stock deduction and task used part attachment succeed together or roll back on failure.
 */
@SpringBootTest
@DisplayName("T4.1 - TaskService Transactional Stock Rollback Acceptance Test")
@EnabledIf("isDbAvailable")
class TaskServiceIntegrationTest {

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        MySqlTestDatabase.configureProperties(registry);
    }

    static boolean isDbAvailable() {
        return MySqlTestDatabase.isAvailable();
    }

    @Autowired(required = false)
    private TaskService taskService;

    @Autowired(required = false)
    private CustomerRepository customerRepository;

    @Autowired(required = false)
    private VehicleRepository vehicleRepository;

    @Autowired(required = false)
    private EmployeeRepository employeeRepository;

    @Autowired(required = false)
    private InventoryItemRepository inventoryItemRepository;

    @Autowired(required = false)
    private InvoiceRepository invoiceRepository;

    @Autowired(required = false)
    private ServiceTaskRepository serviceTaskRepository;

    @Test
    @DisplayName("TaskService.addPart rolls back inventory stock and task state on failure")
    @EnabledIf("isDbAvailable")
    @org.springframework.transaction.annotation.Transactional
    void addPart_rollsBackStockOnFailure() {
        String testSuffix = UUID.randomUUID().toString().substring(0, 8);
        String custId = "cust-tx-" + testSuffix;
        String plate = "TX-" + testSuffix.toUpperCase();
        String mechId = "mech-tx-" + testSuffix;
        String partCode = "TX-PART-" + testSuffix.toUpperCase();
        String invId = "inv-tx-" + testSuffix;
        String taskId = "task-tx-" + testSuffix;

        Customer customer = new Customer(custId, "TX Customer", "0771234567", "tx-" + testSuffix + "@test.com");
        customerRepository.save(customer);

        Car car = new Car(plate, "Toyota", "Corolla", 5);
        customer.registerVehicle(car);
        vehicleRepository.save(car);

        Mechanic mechanic = new Mechanic(mechId, "TX Mechanic", "0777654321", "mech-" + testSuffix + "@test.com", 1000.0, "Engine", 20.0);
        employeeRepository.save(mechanic);

        // Inventory item with initial stock = 3
        InventoryItem item = new InventoryItem(partCode, "TX Part", 15.00, 3, 1);
        inventoryItemRepository.save(item);

        Invoice invoice = new Invoice(invId, customer, car);
        ServiceTask task = new ServiceTask(taskId, "Test TX Task", mechanic);
        invoice.addTask(task);
        invoiceRepository.save(invoice);

        // Attempt to consume 5 units (stock is only 3) -> throws InsufficientStockException
        TaskPartRequest overRequest = new TaskPartRequest(partCode, 5);
        assertThatThrownBy(() -> taskService.addPart(taskId, overRequest))
                .isInstanceOf(InsufficientStockException.class);

        // Verify stock is untouched and remains 3 in database
        InventoryItem afterItem = inventoryItemRepository.findById(partCode).orElseThrow();
        assertThat(afterItem.getStockQuantity()).isEqualTo(3);

        // Verify task has no used parts attached
        ServiceTask afterTask = serviceTaskRepository.findById(taskId).orElseThrow();
        assertThat(afterTask.getUsedParts()).isEmpty();
        assertThat(afterTask.getPartsCost()).isEqualTo(0.0);
    }
}
