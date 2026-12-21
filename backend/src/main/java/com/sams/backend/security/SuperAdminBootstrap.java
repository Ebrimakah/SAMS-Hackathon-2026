package com.sams.backend.security;

import com.sams.backend.service.UserService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(0)
public class SuperAdminBootstrap implements ApplicationRunner {

    private final UserService userService;
    private final String fullName;
    private final String email;
    private final String password;
    private final boolean resetExistingPassword;

    public SuperAdminBootstrap(
            UserService userService,
            @Value("${app.bootstrap.super-admin-name:}") String fullName,
            @Value("${app.bootstrap.super-admin-email:}") String email,
            @Value("${app.bootstrap.super-admin-password:}") String password,
            @Value("${app.bootstrap.super-admin-reset-existing:false}") boolean resetExistingPassword) {
        this.userService = userService;
        this.fullName = fullName;
        this.email = email;
        this.password = password;
        this.resetExistingPassword = resetExistingPassword;
    }

    @Override
    public void run(ApplicationArguments arguments) {
        boolean hasEmail = !email.isBlank();
        boolean hasPassword = !password.isBlank();
        if (!hasEmail && !hasPassword) return;
        if (!hasEmail || !hasPassword || password.length() < 8 || password.length() > 72) {
            throw new IllegalStateException(
                    "Set both bootstrap super-admin credentials with a password of 8 to 72 characters.");
        }
        if (resetExistingPassword) {
            userService.resetSuperAdminPasswordFromBootstrap(email, password);
        } else {
            userService.bootstrapSuperAdmin(fullName, email, password);
        }
    }
}
