package com.autocare.security;

import com.autocare.dto.EmployeeResponse;
import com.autocare.exception.BusinessRuleViolationException;
import com.autocare.exception.DuplicateResourceException;
import com.autocare.exception.GlobalExceptionHandler;
import com.autocare.service.EmployeeService;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private SecurityContextRepository securityContextRepository;

    @Mock
    private EmployeeService employeeService;

    private MockMvc mockMvc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(
                new AuthController(authenticationManager, securityContextRepository, employeeService)
        ).setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    @Test
    void loginCreatesSessionAuthenticationAndReturnsEmployeeDetails() throws Exception {
        AuthUserDetails user = new AuthUserDetails("e1", "Fiona Clark", "fiona@garage.com", "", "MANAGER");
        Authentication result = UsernamePasswordAuthenticationToken.authenticated(
                user, null, user.getAuthorities());
        when(authenticationManager.authenticate(any(Authentication.class))).thenReturn(result);

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AuthLoginRequest("fiona@garage.com", "LongEnoughPassword1!"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.employeeId").value("e1"))
                .andExpect(jsonPath("$.role").value("MANAGER"));

        verify(securityContextRepository).saveContext(any(), any(HttpServletRequest.class), any(HttpServletResponse.class));
    }

    @Test
    void loginReturnsGenericUnauthorizedErrorForInvalidCredentials() throws Exception {
        when(authenticationManager.authenticate(any(Authentication.class)))
                .thenThrow(new BadCredentialsException("details must not be exposed"));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AuthLoginRequest("fiona@garage.com", "wrong-password"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email or password"));
    }

    private static RegisterAdminRequest registerRequest() {
        return new RegisterAdminRequest("fiona@garage.com", "ApproverPassword1!",
                "Ada Admin", "0772222222", "ada@garage.com", "NewAdminPassword1!", 3000.0, 200.0);
    }

    private static Authentication authenticatedAs(String role) {
        AuthUserDetails user = new AuthUserDetails("e1", "Fiona Clark", "fiona@garage.com", "", role);
        return UsernamePasswordAuthenticationToken.authenticated(user, null, user.getAuthorities());
    }

    @Test
    void registerAdminCreatesManagerWhenApprovedByExistingManager() throws Exception {
        when(authenticationManager.authenticate(any(Authentication.class))).thenReturn(authenticatedAs("MANAGER"));
        when(employeeService.registerManager(any(), eq("NewAdminPassword1!"))).thenReturn(new EmployeeResponse(
                "e2", "MANAGER", "Ada Admin", "0772222222", "ada@garage.com", 3000.0, 3200.0, null, null, null, 200.0));

        mockMvc.perform(post("/api/v1/auth/register-admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("e2"))
                .andExpect(jsonPath("$.type").value("MANAGER"));

        verify(securityContextRepository, never()).saveContext(any(), any(), any());
    }

    @Test
    void registerAdminRejectsInvalidApproverCredentials() throws Exception {
        when(authenticationManager.authenticate(any(Authentication.class)))
                .thenThrow(new BadCredentialsException("bad"));

        mockMvc.perform(post("/api/v1/auth/register-admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest())))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));

        verifyNoInteractions(employeeService);
    }

    @Test
    void registerAdminRejectsApproverWhoIsNotAManager() throws Exception {
        when(authenticationManager.authenticate(any(Authentication.class))).thenReturn(authenticatedAs("MECHANIC"));

        mockMvc.perform(post("/api/v1/auth/register-admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest())))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

        verifyNoInteractions(employeeService);
    }

    @Test
    void registerAdminRejectsShortPasswordBeforeCheckingApprover() throws Exception {
        RegisterAdminRequest weak = new RegisterAdminRequest("fiona@garage.com", "ApproverPassword1!",
                "Ada Admin", "0772222222", "ada@garage.com", "short", 3000.0, 200.0);

        mockMvc.perform(post("/api/v1/auth/register-admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(weak)))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(authenticationManager, employeeService);
    }

    private static FirstAdminRequest firstAdminRequest(String password) {
        return new FirstAdminRequest("Owner One", "0773333333", "owner@garage.com", password, 4000.0, 0.0);
    }

    @Test
    void setupStatusReportsWhetherFirstAdministratorIsNeeded() throws Exception {
        when(employeeService.isAdminSetupRequired()).thenReturn(true);

        mockMvc.perform(get("/api/v1/auth/setup-status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.setupRequired").value(true));
    }

    @Test
    void setupAdminCreatesFirstAdministratorWithoutApproval() throws Exception {
        when(employeeService.registerFirstManager(any(), eq("OwnerPassword123!"))).thenReturn(new EmployeeResponse(
                "e9", "MANAGER", "Owner One", "0773333333", "owner@garage.com", 4000.0, 4000.0, null, null, null, 0.0));

        mockMvc.perform(post("/api/v1/auth/setup-admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(firstAdminRequest("OwnerPassword123!"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("MANAGER"));

        verifyNoInteractions(authenticationManager);
    }

    @Test
    void setupAdminIsRejectedOnceAnAdministratorExists() throws Exception {
        when(employeeService.registerFirstManager(any(), anyString()))
                .thenThrow(new DuplicateResourceException("An administrator account already exists."));

        mockMvc.perform(post("/api/v1/auth/setup-admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(firstAdminRequest("OwnerPassword123!"))))
                .andExpect(status().isConflict());
    }

    @Test
    void setupAdminRejectsShortPassword() throws Exception {
        mockMvc.perform(post("/api/v1/auth/setup-admin")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(firstAdminRequest("short"))))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(employeeService);
    }

    @Test
    void changePasswordUpdatesTheSignedInEmployeesPassword() throws Exception {
        mockMvc.perform(post("/api/v1/auth/change-password")
                        .principal(authenticatedAs("MANAGER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ChangePasswordRequest("OldPassword123!", "NewPassword456!"))))
                .andExpect(status().isNoContent());

        verify(employeeService).changePassword(eq("e1"), any(ChangePasswordRequest.class));
    }

    @Test
    void changePasswordReportsWrongCurrentPassword() throws Exception {
        doThrow(new BusinessRuleViolationException("Current password is incorrect"))
                .when(employeeService).changePassword(eq("e1"), any(ChangePasswordRequest.class));

        mockMvc.perform(post("/api/v1/auth/change-password")
                        .principal(authenticatedAs("MANAGER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ChangePasswordRequest("WrongPassword1!", "NewPassword456!"))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message").value("Current password is incorrect"));
    }

    @Test
    void changePasswordRejectsShortNewPassword() throws Exception {
        mockMvc.perform(post("/api/v1/auth/change-password")
                        .principal(authenticatedAs("MANAGER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ChangePasswordRequest("OldPassword123!", "short"))))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(employeeService);
    }
}
