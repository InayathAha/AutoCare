package com.autocare.security;

import com.autocare.dto.ApiError;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.savedrequest.NullRequestCache;

import java.io.IOException;
import java.time.Instant;

@Configuration
public class SecurityConfig {

    /**
     * GET endpoints open to every signed-in employee. Salaries (employees),
     * billing details (invoice detail, receipts, service history) and anything not listed here stay
     * administrator-only because the filter chain denies by default.
     */
    static final String[] STAFF_READABLE = {
            "/api/v1/customers", "/api/v1/customers/*", "/api/v1/customers/*/vehicles",
            "/api/v1/vehicles/*",
            "/api/v1/vehicle-types", "/api/v1/vehicle-types/**",
            "/api/v1/inventory", "/api/v1/inventory/**",
            "/api/v1/tasks", "/api/v1/tasks/*",
            // Invoice list only, so staff can choose an open invoice when creating a task.
            // Invoice details, receipts and service history stay administrator-only.
            "/api/v1/invoices",
    };

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CookieCsrfTokenRepository csrfTokenRepository,
            SecurityContextRepository securityContextRepository,
            ObjectMapper objectMapper
    ) throws Exception {
        return http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfTokenRepository)
                        .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
                .securityContext(context -> context.securityContextRepository(securityContextRepository))
                .requestCache(cache -> cache.requestCache(new NullRequestCache()))
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
                        .sessionFixation(fixation -> fixation.migrateSession()))
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers("/api/v1/auth/csrf", "/api/v1/auth/login", "/api/v1/auth/register-admin",
                                "/api/v1/auth/setup-status", "/api/v1/auth/setup-admin").permitAll()
                        .requestMatchers("/actuator/health", "/actuator/health/**", "/error").permitAll()
                        // Staff access (any signed-in employee, e.g. a MECHANIC): own session,
                        // read-only workshop data, and working on service tasks.
                        .requestMatchers(HttpMethod.GET, "/api/v1/auth/me").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/v1/auth/logout", "/api/v1/auth/change-password").authenticated()
                        .requestMatchers(HttpMethod.GET, STAFF_READABLE).authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/v1/invoices/*/tasks", "/api/v1/tasks/*/start", "/api/v1/tasks/*/complete",
                                "/api/v1/tasks/*/parts", "/api/v1/tasks/*/labor").authenticated()
                        .requestMatchers(HttpMethod.PATCH, "/api/v1/tasks/*/diagnostics").authenticated()
                        // Everything else (staff, billing, stock changes, customer records) is administrator-only.
                        .anyRequest().hasRole("MANAGER"))
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, exception) ->
                                writeSecurityError(request, response, objectMapper, HttpStatus.UNAUTHORIZED,
                                        "UNAUTHENTICATED", "Authentication is required"))
                        .accessDeniedHandler((request, response, exception) ->
                                writeSecurityError(request, response, objectMapper, HttpStatus.FORBIDDEN,
                                        "FORBIDDEN", "You do not have permission to perform this action")))
                .build();
    }

    @Bean
    CookieCsrfTokenRepository csrfTokenRepository(
            @Value("${autocare.security.cookie.same-site:lax}") String sameSite,
            @Value("${autocare.security.cookie.secure:false}") boolean secure
    ) {
        CookieCsrfTokenRepository repository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        repository.setCookiePath("/");
        // Same SameSite/Secure policy as the session cookie, so the desktop client can send both.
        repository.setCookieCustomizer(cookie -> cookie.sameSite(sameSite).secure(secure));
        return repository;
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    private void writeSecurityError(HttpServletRequest request, HttpServletResponse response,
                                    ObjectMapper objectMapper, HttpStatus status,
                                    String code, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getOutputStream(), new ApiError(
                Instant.now().toString(), status.value(), status.getReasonPhrase(),
                code, message, request.getRequestURI()));
    }
}
