package com.autocare.domain;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;

import java.math.RoundingMode;

/**
 * Demonstrates Inheritance and Dynamic Polymorphism:
 * InventoryManager extends Employee and overrides calculateSalary() and getEmployeeRole().
 * Responsible solely for managing spare parts inventory and approving/rejecting part requests for service tasks.
 */
@Entity
@DiscriminatorValue("INVENTORY_MANAGER")
public class InventoryManager extends Employee {

    /**
     * Protected no-arg constructor required by JPA.
     */
    protected InventoryManager() {
        super();
    }

    /**
     * Parameterized constructor for InventoryManager.
     *
     * @param id         unique UUID identifier
     * @param name       full inventory manager name
     * @param phone      contact telephone number
     * @param email      email address
     * @param baseSalary monthly base salary (must be >= 0)
     */
    public InventoryManager(String id, String name, String phone, String email, double baseSalary) {
        super(id, name, phone, email, baseSalary);
    }

    /**
     * Demonstrates dynamic polymorphism: overrides Employee.calculateSalary().
     *
     * @return calculated monthly salary
     */
    @Override
    public double calculateSalary() {
        return this.baseSalary.setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    /**
     * Demonstrates dynamic polymorphism: returns role discriminator string.
     *
     * @return "INVENTORY_MANAGER"
     */
    @Override
    public String getEmployeeRole() {
        return "INVENTORY_MANAGER";
    }

    @Override
    public String describe() {
        return String.format("Inventory Manager: %s (ID: %s, Base Salary: %.2f)", getName(), getId(), getBaseSalary());
    }
}
