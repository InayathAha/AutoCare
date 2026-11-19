package com.autocare.security;

import com.autocare.dto.ApiError;
import com.autocare.dto.EmployeeRequest;
import com.autocare.dto.EmployeeResponse;
import com.autocare.service.EmployeeService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final EmployeeService employeeService;

    public AuthController(AuthenticationManager authenticationManager,
                          SecurityContextRepository securityContextRepository,
                          EmployeeService employeeService) {
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.employeeService = employeeService;
    }

    @GetMapping("/csrf")
    public CsrfResponse csrf(CsrfToken csrfToken) {
        return new CsrfResponse(csrfToken.getToken());
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody AuthLoginRequest request,
                                   HttpServletRequest servletRequest,
                                   HttpServletResponse servletResponse) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(
                            request.email().trim(), request.password()));
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            securityContextRepository.saveContext(context, servletRequest, servletResponse);
            return ResponseEntity.ok(AuthResponse.from((AuthUserDetails) authentication.getPrincipal()));
        } catch (AuthenticationException exception) {
            return error(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Invalid email or password", servletRequest);
        }
    }

    /** Signed-in employee changes their own password; the session stays signed in. */
    @PostMapping("/change-password")
    public ResponseEntity<Void> changePassword(@Valid @RequestBody ChangePasswordRequest request,
                                               Authentication authentication) {
        AuthUserDetails user = (AuthUserDetails) authentication.getPrincipal();
        employeeService.changePassword(user.employeeId(), request);
        return ResponseEntity.noContent().build();
    }

    /** Lets the login page know whether a fresh installation still needs its first administrator. */
    @GetMapping("/setup-status")
    public SetupStatusResponse setupStatus() {
        return new SetupStatusResponse(employeeService.isAdminSetupRequired());
    }

    /**
     * First-run setup: creates the first administrator (MANAGER) on a fresh installation
     * without approval. Returns 409 once any administrator login exists.
     */
    @PostMapping("/setup-admin")
    public ResponseEntity<EmployeeResponse> setupFirstAdmin(@Valid @RequestBody FirstAdminRequest request) {
        EmployeeResponse created = employeeService.registerFirstManager(
                new EmployeeRequest("MANAGER", request.name(), request.phone(), request.email(),
                        request.baseSalary(), null, null, request.monthlyBonus()),
                request.password());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * Creates a new administrator (MANAGER) account from the login page.
     * An existing manager approves the request with their own credentials;
     * this does not sign anyone in or change the current session.
     */
    @PostMapping("/register-admin")
    public ResponseEntity<?> registerAdmin(@Valid @RequestBody RegisterAdminRequest request,
                                           HttpServletRequest servletRequest) {
        Authentication approver;
        try {
            approver = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(
                            request.approverEmail().trim(), request.approverPassword()));
        } catch (AuthenticationException exception) {
            return error(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED",
                    "Approving administrator email or password is invalid", servletRequest);
        }
        boolean approverIsManager = approver.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_MANAGER".equals(authority.getAuthority()));
        if (!approverIsManager) {
            return error(HttpStatus.FORBIDDEN, "FORBIDDEN",
                    "Only an existing administrator can approve new administrator accounts", servletRequest);
        }
        EmployeeResponse created = employeeService.registerManager(
                new EmployeeRequest("MANAGER", request.name(), request.phone(), request.email(),
                        request.baseSalary(), null, null, request.monthlyBonus()),
                request.password());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/me")
    public AuthResponse currentUser(Authentication authentication) {
        return AuthResponse.from((AuthUserDetails) authentication.getPrincipal());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        SecurityContextHolder.clearContext();
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        return ResponseEntity.noContent().build();
    }

    private ResponseEntity<ApiError> error(HttpStatus status, String code, String message,
                                           HttpServletRequest servletRequest) {
        return ResponseEntity.status(status).body(new ApiError(
                Instant.now().toString(),
                status.value(),
                status.getReasonPhrase(),
                code,
                message,
                servletRequest.getRequestURI()
        ));
    }
}
