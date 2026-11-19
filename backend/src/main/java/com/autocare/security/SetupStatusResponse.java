package com.autocare.security;

/**
 * Tells the login page whether first-run setup is needed, i.e. no administrator
 * (MANAGER) login exists yet.
 */
public record SetupStatusResponse(boolean setupRequired) {
}
