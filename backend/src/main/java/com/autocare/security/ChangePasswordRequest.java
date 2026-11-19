package com.autocare.security;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Signed-in employee changes their own password; the current password is
 * required so an unattended session can't be used to take over the account.
 */
public record ChangePasswordRequest(
        @NotBlank(message = "Current password is required")
        String currentPassword,

        @NotBlank(message = "New password is required")
        @Size(min = 12, max = 72, message = "New password must be between 12 and 72 characters")
        String newPassword
) {
}
