
package com.sams.backend.service;

import com.sams.backend.dto.ManagedUserRequest;
import com.sams.backend.dto.UserRegistrationRequest;
import com.sams.backend.dto.UserUpdateRequest;
import com.sams.backend.model.User;
import com.sams.backend.repository.UserRepository;
import com.sams.backend.security.UserRole;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;
import java.util.Objects;

@Service
public class UserService {

    private static final Logger logger = LoggerFactory.getLogger(UserService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public User registerStudent(UserRegistrationRequest request) {
        String email = normalizeEmail(request.getEmail());
        ensureEmailAvailable(email);

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(UserRole.STUDENT.name());
        user.setActive(true);

        return userRepository.save(user);
    }

    @Transactional
    public void bootstrapSuperAdmin(
            String fullName,
            String email,
            String rawPassword) {

        if (countActiveUsersWithRole(UserRole.SUPER_ADMIN) > 0) {
            return;
        }

        String normalizedEmail = normalizeEmail(email);
        ensureEmailAvailable(normalizedEmail);

        User user = new User();

        user.setFullName(
                fullName == null || fullName.isBlank()
                        ? "System Administrator"
                        : fullName.trim()
        );

        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRole(UserRole.SUPER_ADMIN.name());
        user.setActive(true);

        userRepository.save(user);
    }

    @Transactional
    public void bootstrapDemoAccount(
            String fullName,
            String email,
            String rawPassword,
            UserRole role,
            String faculty) {
        String normalizedEmail = normalizeEmail(email);
        var existingUser = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (existingUser.isPresent()) {
            User user = existingUser.get();
            if (!Objects.equals(fullName, user.getFullName())) {
                logger.warn(
                        "Reconciling reserved demo account {} while preserving its existing profile fields.",
                        normalizedEmail);
            }

            boolean changed = false;
            if (!passwordEncoder.matches(rawPassword,
                    user.getPassword() == null ? "" : user.getPassword())) {
                user.setPassword(passwordEncoder.encode(rawPassword));
                changed = true;
            }
            if (!role.name().equals(user.getRole())) {
                user.setRole(role.name());
                changed = true;
            }
            if (faculty != null && !Objects.equals(faculty, user.getFaculty())) {
                user.setFaculty(faculty);
                changed = true;
            }
            if (!user.isActive()) {
                user.setActive(true);
                changed = true;
            }
            if (changed) {
                userRepository.save(user);
                logger.info("Reconciled reserved demo account {} with role {} and active status.",
                        normalizedEmail, role.name());
            } else {
                logger.info("Verified reserved demo account {} with role {} and active status.",
                        normalizedEmail, role.name());
            }
            return;
        }

        User user = new User();
        user.setFullName(fullName);
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRole(role.name());
        user.setFaculty(faculty);
        user.setActive(true);
        userRepository.save(user);
        logger.info("Created reserved demo account {} with role {}.",
                normalizedEmail, role.name());
    }

    @Transactional
    public void resetSuperAdminPasswordFromBootstrap(String email, String rawPassword) {
        String normalizedEmail = normalizeEmail(email);
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new IllegalStateException(
                        "The configured bootstrap super-admin account was not found."));

        if (!user.isActive() || UserRole.from(user.getRole()) != UserRole.SUPER_ADMIN) {
            throw new IllegalStateException(
                    "The configured bootstrap account is not an active super-administrator.");
        }

        user.setPassword(passwordEncoder.encode(rawPassword));
        userRepository.save(user);
    }

    public User authenticate(String email, String rawPassword) {

        User user = userRepository.findByEmailIgnoreCase(normalizeEmail(email))
                .filter(User::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password."
                ));

        if (user.getPassword() == null
                || !user.getPassword().startsWith("$2")
                || !passwordEncoder.matches(rawPassword, user.getPassword())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password."
            );
        }

        user.setRole(UserRole.from(user.getRole()).name());

        return user;
    }

    public User requireActiveUser(String email) {

        return userRepository.findByEmailIgnoreCase(normalizeEmail(email))
                .filter(User::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "The account is inactive or no longer exists."
                ));
    }

    public User requireRole(String email, UserRole expectedRole) {

        User user = requireActiveUser(email);

        UserRole actualRole;

        try {
            actualRole = UserRole.from(user.getRole());
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This account has an unsupported role."
            );
        }

        if (actualRole != expectedRole) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This account does not have permission."
            );
        }

        return user;
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User getUser(Long id) {

        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found."
                ));
    }

    @Transactional
    public User createManagedUser(ManagedUserRequest request) {

        String email = normalizeEmail(request.getEmail());
        ensureEmailAvailable(email);

        if (request.getPassword() == null
                || request.getPassword().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A password is required for a new account."
            );
        }

        User user = new User();

        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setActive(true);

        applyUserFields(
                user,
                request.getFullName(),
                request.getRole(),
                request.getFaculty(),
                request.getDepartment()
        );

        return userRepository.save(user);
    }

    @Transactional
    public User updateManagedUser(Long id, UserUpdateRequest request) {

        User user = getUser(id);

        UserRole requestedRole;

        try {
            requestedRole = UserRole.from(request.getRole());
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unknown user role."
            );
        }

        if (user.isActive()
                && UserRole.from(user.getRole()) == UserRole.SUPER_ADMIN
                && requestedRole != UserRole.SUPER_ADMIN
                && countActiveUsersWithRole(UserRole.SUPER_ADMIN) <= 1) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The final active super-administrator cannot be demoted."
            );
        }

        applyUserFields(
                user,
                request.getFullName(),
                request.getRole(),
                request.getFaculty(),
                request.getDepartment()
        );

        if (request.getPassword() != null
                && !request.getPassword().isBlank()) {

            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        return userRepository.save(user);
    }

    @Transactional
    public User setActive(Long id, boolean active) {

        User user = getUser(id);

        if (!active
                && user.isActive()
                && UserRole.from(user.getRole()) == UserRole.SUPER_ADMIN
                && countActiveUsersWithRole(UserRole.SUPER_ADMIN) <= 1) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The final active super-administrator cannot be deactivated."
            );
        }

        user.setActive(active);

        return userRepository.save(user);
    }

    private void applyUserFields(
            User user,
            String fullName,
            String role,
            String faculty,
            String department) {

        UserRole normalizedRole;

        try {
            normalizedRole = UserRole.from(role);
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unknown user role."
            );
        }

        if (normalizedRole == UserRole.FACULTY_STAFF
                && (faculty == null || faculty.isBlank())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Faculty Staff accounts require an assigned faculty."
            );
        }

        if (fullName == null || fullName.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Full name is required."
            );
        }

        user.setFullName(fullName.trim());
        user.setRole(normalizedRole.name());
        user.setFaculty(blankToNull(faculty));
        user.setDepartment(blankToNull(department));
    }

    private void ensureEmailAvailable(String email) {

        if (userRepository.existsByEmailIgnoreCase(email)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already registered."
            );
        }
    }

    private long countActiveUsersWithRole(UserRole expectedRole) {

        return userRepository.findAll().stream()
                .filter(User::isActive)
                .filter(user -> {
                    try {
                        return UserRole.from(user.getRole()) == expectedRole;
                    } catch (IllegalArgumentException exception) {
                        return false;
                    }
                })
                .count();
    }

    private static String normalizeEmail(String email) {

        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email is required."
            );
        }

        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank()
                ? null
                : value.trim();
    }
}
