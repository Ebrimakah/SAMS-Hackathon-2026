package com.sams.backend.security;

import com.sams.backend.service.UserService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;

@Component
@Order(1)
public class DemoAccountsBootstrap implements ApplicationRunner {

    private static final Logger logger = LoggerFactory.getLogger(DemoAccountsBootstrap.class);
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
    private final boolean enabled;

    public DemoAccountsBootstrap(
            UserService userService,
            @Value("${app.bootstrap.demo-accounts-enabled:true}") boolean enabled) {
        this.userService = userService;
        this.enabled = enabled;
    }

    public static boolean isReservedDemoEmail(String email) {
        if (email == null || email.isBlank()) {
            return false;
        }

        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        return ACCOUNTS.stream().anyMatch(account -> account.email().equals(normalizedEmail));
    }

    @Override
    public void run(ApplicationArguments arguments) {
        if (!enabled) {
            logger.warn("Demo-account bootstrap is disabled by APP_DEMO_ACCOUNTS_ENABLED=false.");
            return;
        }

        logger.info("Starting reserved demo-account reconciliation.");
        ACCOUNTS.forEach(account -> userService.bootstrapDemoAccount(
                account.fullName(),
                account.email(),
                account.password(),
                account.role(),
                account.faculty()));
        logger.info("Finished reserved demo-account reconciliation.");
    }

    private record DemoAccount(
            String fullName,
            String email,
            String password,
            UserRole role,
            String faculty) {
    }
}
