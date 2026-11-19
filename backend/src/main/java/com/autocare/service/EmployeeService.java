package com.autocare.service;

import com.autocare.domain.Employee;
import com.autocare.domain.Manager;
import com.autocare.domain.Mechanic;
import com.autocare.dto.EmployeeRequest;
import com.autocare.dto.EmployeeResponse;
import com.autocare.exception.BusinessRuleViolationException;
import com.autocare.exception.DuplicateResourceException;
import com.autocare.exception.ResourceNotFoundException;
import com.autocare.mapper.EmployeeFactory;
import com.autocare.mapper.EmployeeMapper;
import com.autocare.repository.EmployeeRepository;
import com.autocare.security.AuthUser;
import com.autocare.security.AuthUserRepository;
import com.autocare.security.ChangePasswordRequest;
import com.autocare.security.CreateAccountRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Service orchestrating employee administration and dispatching use cases.
 * Demonstrates dynamic polymorphism: employee calculations and salary inquiries
 * dispatch polymorphically without type branching in business logic.
 */
@Service
@Transactional
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final EmployeeFactory employeeFactory;
    private final EmployeeMapper employeeMapper;
    private final AuthUserRepository authUserRepository;
    private final PasswordEncoder passwordEncoder;

    public EmployeeService(EmployeeRepository employeeRepository,
                           EmployeeFactory employeeFactory,
                           EmployeeMapper employeeMapper,
                           AuthUserRepository authUserRepository,
                           PasswordEncoder passwordEncoder) {
        this.employeeRepository = employeeRepository;
        this.employeeFactory = employeeFactory;
        this.employeeMapper = employeeMapper;
        this.authUserRepository = authUserRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public void provisionAccount(String employeeId, CreateAccountRequest request) {
        Employee employee = findEmployeeOrThrow(employeeId);
        if (authUserRepository.existsByEmployee_Id(employeeId)) {
            throw new DuplicateResourceException("A login account already exists for " + employee.getEmail());
        }
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new BusinessRuleViolationException("Password must not exceed 72 UTF-8 bytes");
        }
        authUserRepository.save(new AuthUser(employee, passwordEncoder.encode(request.password())));
    }

    /**
     * Creates a Manager and its login account in one transaction, so a failure
     * (duplicate email, bad password) leaves neither behind.
     */
    public EmployeeResponse registerManager(EmployeeRequest req, String password) {
        if (!"MANAGER".equalsIgnoreCase(req.type())) {
            throw new BusinessRuleViolationException("Only MANAGER accounts can be registered here");
        }
        EmployeeResponse created = create(req);
        provisionAccount(created.id(), new CreateAccountRequest(password));
        return created;
    }

    /**
     * Changes the signed-in employee's own password after checking the current one.
     */
    public void changePassword(String employeeId, ChangePasswordRequest request) {
        AuthUser account = authUserRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("No login account found for this employee"));
        if (!passwordEncoder.matches(request.currentPassword(), account.getPasswordHash())) {
            throw new BusinessRuleViolationException("Current password is incorrect");
        }
        if (request.newPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new BusinessRuleViolationException("Password must not exceed 72 UTF-8 bytes");
        }
        if (request.newPassword().equals(request.currentPassword())) {
            throw new BusinessRuleViolationException("New password must be different from the current password");
        }
        account.changePasswordHash(passwordEncoder.encode(request.newPassword()));
    }

    /** True on a fresh installation where no administrator login exists yet. */
    @Transactional(readOnly = true)
    public boolean isAdminSetupRequired() {
        return !authUserRepository.existsManagerAccount();
    }

    /**
     * First-run setup: creates the first administrator without approval. Refused
     * once any administrator login exists, after which new administrators need an
     * existing administrator's approval (see {@link #registerManager}).
     */
    public EmployeeResponse registerFirstManager(EmployeeRequest req, String password) {
        if (!isAdminSetupRequired()) {
            throw new DuplicateResourceException(
                    "An administrator account already exists. Ask an existing administrator to approve new accounts.");
        }
        return registerManager(req, password);
    }

    public EmployeeResponse create(EmployeeRequest req) {
        String email = req.email().trim();
        if (employeeRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("An employee with email " + email + " already exists");
        }
        Employee employee = employeeFactory.createEmployee(req);
        Employee saved = employeeRepository.save(employee);
        return employeeMapper.toResponse(saved);
    }

    public EmployeeResponse update(String id, EmployeeRequest req) {
        Employee employee = findEmployeeOrThrow(id);
        String requestedRole = req.type() != null ? req.type().trim().toUpperCase() : "";
        if (!employee.getEmployeeRole().equalsIgnoreCase(requestedRole)) {
            throw new BusinessRuleViolationException("Employee role cannot be modified after creation");
        }

        String newEmail = req.email().trim();
        if (!employee.getEmail().equalsIgnoreCase(newEmail) && employeeRepository.existsByEmail(newEmail)) {
            throw new DuplicateResourceException("An employee with email " + newEmail + " already exists");
        }

        employee.setName(req.name());
        employee.setPhone(req.phone());
        employee.setEmail(newEmail);
        employee.setBaseSalary(req.baseSalary());

        if (employee instanceof Mechanic mechanic) {
            if (req.specialization() != null && !req.specialization().isBlank()) {
                mechanic.setSpecialization(req.specialization());
            }
            if (req.hourlyRate() != null) {
                mechanic.setHourlyRate(req.hourlyRate());
            }
        } else if (employee instanceof Manager manager) {
            if (req.monthlyBonus() != null) {
                manager.setMonthlyBonus(req.monthlyBonus());
            }
        }

        return employeeMapper.toResponse(employee);
    }

    @Transactional(readOnly = true)
    public EmployeeResponse get(String id) {
        return employeeMapper.toResponse(findEmployeeOrThrow(id));
    }

    @Transactional(readOnly = true)
    public List<EmployeeResponse> list(String role, String specialization) {
        List<? extends Employee> list;

        if (role != null && !role.isBlank()) {
            String cleanRole = role.trim().toUpperCase();
            if ("MECHANIC".equals(cleanRole)) {
                if (specialization != null && !specialization.isBlank()) {
                    list = employeeRepository.findMechanicsBySpecialization(specialization.trim());
                } else {
                    list = employeeRepository.findAllMechanics();
                }
            } else if ("MANAGER".equals(cleanRole)) {
                list = employeeRepository.findAllManagers();
            } else {
                throw new BusinessRuleViolationException("Unknown employee role filter: " + role);
            }
        } else {
            list = employeeRepository.findAll();
        }

        return list.stream().map(employeeMapper::toResponse).toList();
    }

    public EmployeeResponse logOvertime(String mechanicId, int hours) {
        Employee employee = findEmployeeOrThrow(mechanicId);
        if (!(employee instanceof Mechanic mechanic)) {
            throw new BusinessRuleViolationException("Cannot log overtime: employee " + mechanicId + " is not a Mechanic");
        }
        mechanic.logOvertime(hours); // Invariant validation in domain model
        return employeeMapper.toResponse(mechanic);
    }

    private Employee findEmployeeOrThrow(String id) {
        return employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found: " + id));
    }
}
