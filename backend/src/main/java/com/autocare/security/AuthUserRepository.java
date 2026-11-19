package com.autocare.security;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface AuthUserRepository extends JpaRepository<AuthUser, String> {

    Optional<AuthUser> findByEmployee_EmailIgnoreCase(String email);

    boolean existsByEmployee_Id(String employeeId);

    /** True once at least one administrator (Manager) has a login account. */
    @Query("select count(a) > 0 from AuthUser a join a.employee e where type(e) = Manager")
    boolean existsManagerAccount();
}
