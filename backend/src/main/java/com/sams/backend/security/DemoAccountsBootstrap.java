package com.sams.backend.security;

import com.sams.backend.service.UserService;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@Order(1)
@ConditionalOnProperty(name = "app.bootstrap.demo-accounts-enabled", havingValue = "true", matchIfMissing = true)
public class DemoAccountsBootstrap implements ApplicationRunner {

    private static final String DEMO_FACULTY = "Faculty of Physics";

    private static final List<DemoAccount> ACCOUNTS = List.of(
            new DemoAccount("Demo Student", "student@sams.com", "Student@123", UserRole.STUDENT, null),
            new DemoAccount("Demo Faculty Staff", "faculty@sams.com", "Faculty@123",
                    UserRole.FACULTY_STAFF, DEMO_FACULTY),
            new DemoAccount("Demo Administrator", "admin@sams.com", "Admin@123",
                    UserRole.ADMINISTRATOR, null),
            new DemoAccount("Demo Super Administrator", "superadmin@sams.com", "Super@123",
                    UserRole.SUPER_ADMIN, null)
    );

    private final UserService userService;

    public DemoAccountsBootstrap(UserService userService) {
        this.userService = userService;
    }

    @Override
    public void run(ApplicationArguments arguments) {
        ACCOUNTS.forEach(account -> userService.bootstrapDemoAccount(
                account.fullName(),
                account.email(),
                account.password(),
                account.role(),
                account.faculty()));
    }

    private record DemoAccount(
            String fullName,
            String email,
            String password,
            UserRole role,
            String faculty) {
    }
}
