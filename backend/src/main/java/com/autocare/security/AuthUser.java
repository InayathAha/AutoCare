package com.autocare.security;

import com.autocare.domain.Employee;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

import java.time.Instant;

/**
 * Stores credentials separately from the employee domain model.
 */
@Entity
@Table(name = "auth_users")
public class AuthUser {

    @Id
    @Column(name = "employee_id", length = 36)
    private String employeeId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(name = "password_hash", nullable = false, length = 60)
    private String passwordHash;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected AuthUser() {
    }

    public AuthUser(Employee employee, String passwordHash) {
        this.employee = employee;
        this.passwordHash = passwordHash;
    }

    public Employee getEmployee() {
        return employee;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    /**
     * Replaces the stored password hash. Demonstrates encapsulation: there is no
     * public setter, and callers must supply an already-encoded hash.
     */
    public void changePasswordHash(String newPasswordHash) {
        if (newPasswordHash == null || newPasswordHash.isBlank()) {
            throw new IllegalArgumentException("Password hash must not be blank");
        }
        this.passwordHash = newPasswordHash;
    }
}
