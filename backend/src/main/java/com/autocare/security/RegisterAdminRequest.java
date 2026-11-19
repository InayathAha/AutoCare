package com.autocare.security;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**
 * Login-page request to create a new administrator (MANAGER) account.
 * An existing manager must approve it by supplying their own credentials.
 */
public record RegisterAdminRequest(
        @NotBlank(message = "Approving administrator email is required")
        @Email(message = "Approving administrator email must be valid")
        String approverEmail,

        @NotBlank(message = "Approving administrator password is required")
        String approverPassword,

        @NotBlank(message = "Name is required")
        @Size(max = 100, message = "Name must not exceed 100 characters")
        String name,

        @NotBlank(message = "Phone number is required")
        @Size(max = 20, message = "Phone must not exceed 20 characters")
        String phone,

        @NotBlank(message = "Email is required")
        @Email(message = "Must be a valid email address")
        @Size(max = 100, message = "Email must not exceed 100 characters")
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 12, max = 72, message = "Password must be between 12 and 72 characters")
        String password,

        @PositiveOrZero(message = "Base salary must be non-negative")
        double baseSalary,

        @PositiveOrZero(message = "Monthly bonus must be non-negative")
        Double monthlyBonus
) {
}
