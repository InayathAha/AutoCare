package com.autocare.security;

public record AuthResponse(String employeeId, String name, String email, String role) {

    public static AuthResponse from(AuthUserDetails user) {
        return new AuthResponse(user.employeeId(), user.name(), user.username(), user.role());
    }
}
