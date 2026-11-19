package com.autocare.security;

import com.autocare.domain.Manager;
import com.autocare.repository.EmployeeRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("dev")
public class DevelopmentManagerAccountInitializer implements ApplicationRunner {

    private final EmployeeRepository employeeRepository;
    private final AuthUserRepository authUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;

    public DevelopmentManagerAccountInitializer(
            EmployeeRepository employeeRepository,
            AuthUserRepository authUserRepository,
            PasswordEncoder passwordEncoder,
            @Value("${autocare.security.bootstrap-manager.email}") String email,
            @Value("${autocare.security.bootstrap-manager.password}") String password
    ) {
        this.employeeRepository = employeeRepository;
        this.authUserRepository = authUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.email = email;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Manager manager = employeeRepository.findAllManagers().stream()
                .filter(candidate -> candidate.getEmail().equalsIgnoreCase(email.trim()))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException(
                        "Development bootstrap manager does not match a seeded Manager: " + email));
        if (!authUserRepository.existsByEmployee_Id(manager.getId())) {
            authUserRepository.save(new AuthUser(manager, passwordEncoder.encode(password)));
        }
    }
}
