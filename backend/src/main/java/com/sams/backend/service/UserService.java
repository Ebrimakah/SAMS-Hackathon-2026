
package com.sams.backend.service;

import com.sams.backend.dto.ManagedUserRequest;
import com.sams.backend.dto.UserRegistrationRequest;
import com.sams.backend.dto.UserUpdateRequest;
import com.sams.backend.model.User;
import com.sams.backend.model.OrganizationUnit;
import com.sams.backend.model.OrganizationUnitType;
import com.sams.backend.repository.OrganizationUnitRepository;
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
    private final OrganizationUnitRepository organizationUnitRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            OrganizationUnitRepository organizationUnitRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.organizationUnitRepository = organizationUnitRepository;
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
            boolean passwordMatches = matchesPassword(rawPassword, user.getPassword());
            if (!passwordMatches) {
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
                logger.info(
                        "Demo account reconciliation completed: email={}, role={}, active=true, password={}.",
                        normalizedEmail, role.name(), passwordMatches ? "verified" : "updated");
            } else {
                logger.info(
                        "Demo account verified: email={}, role={}, active=true, password=verified.",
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
        logger.info(
                "Demo account created: email={}, role={}, active=true, password=encoded.",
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
                .orElseThrow(() -> authenticationFailure("account_not_found"));

        if (!user.isActive()) {
            throw authenticationFailure("account_inactive");
        }

        if (user.getPassword() == null || !user.getPassword().startsWith("$2")) {
            throw authenticationFailure("stored_password_not_bcrypt");
        }

        if (!matchesPassword(rawPassword, user.getPassword())) {
            throw authenticationFailure("password_mismatch");
        }

        try {
            user.setRole(UserRole.from(user.getRole()).name());
        } catch (IllegalArgumentException exception) {
            logger.warn("Login rejected: account has an unsupported role.");
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password.");
        }

        return user;
    }

    private boolean matchesPassword(String rawPassword, String encodedPassword) {
        if (encodedPassword == null || !encodedPassword.startsWith("$2")) {
            return false;
        }
        try {
            return passwordEncoder.matches(rawPassword, encodedPassword);
        } catch (IllegalArgumentException exception) {
            logger.error("Password verification failed because a stored BCrypt hash is malformed.");
            return false;
        }
    }

    private ResponseStatusException authenticationFailure(String reason) {
        logger.warn("Login rejected: {}.", reason);
        return new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Invalid email or password.");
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

    @Transactional
    public User updateStudentProfile(String email, String fullName, String programme) {
        User user = requireRole(email, UserRole.STUDENT);
        if (fullName == null || fullName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Full name is required.");
        }
        user.setFullName(fullName.trim());
        user.setProgramme(blankToNull(programme));
        return userRepository.save(user);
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
                request.getDepartment(),
                request.getStudentId(),
                request.getProgramme()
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
                request.getDepartment(),
                request.getStudentId(),
                request.getProgramme()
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
            String department,
            String studentId,
            String programme) {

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
        String normalizedStudentId = blankToNull(studentId);
        if (normalizedStudentId != null) {
            userRepository.findByStudentIdIgnoreCase(normalizedStudentId)
                    .filter(existing -> !Objects.equals(existing.getId(), user.getId()))
                    .ifPresent(existing -> {
                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT, "Student ID is already assigned.");
                    });
        }
        OrganizationUnit facultyUnit = resolveUnit(
                faculty, OrganizationUnitType.FACULTY, null);
        OrganizationUnit departmentUnit = resolveUnit(
                department,
                OrganizationUnitType.DEPARTMENT,
                facultyUnit == null ? null : facultyUnit.getId());

        if (!isBlank(faculty) && facultyUnit == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Select a faculty from the organization catalog.");
        }
        if (!isBlank(department) && departmentUnit == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Select a department from the organization catalog.");
        }

        user.setFacultyUnit(facultyUnit);
        user.setDepartmentUnit(departmentUnit);
        if (facultyUnit == null) user.setFaculty(blankToNull(faculty));
        if (departmentUnit == null) user.setDepartment(blankToNull(department));
        user.setStudentId(normalizedStudentId);
        user.setProgramme(blankToNull(programme));
    }

    private OrganizationUnit resolveUnit(
            String name, OrganizationUnitType type, Long facultyId) {
        if (isBlank(name)) return null;
        if (type == OrganizationUnitType.DEPARTMENT && facultyId == null) {
            return null;
        }
        var unit = type == OrganizationUnitType.DEPARTMENT
                ? organizationUnitRepository.findByNameIgnoreCaseAndTypeAndParent_Id(
                        name.trim(), type, facultyId)
                : organizationUnitRepository.findByNameIgnoreCaseAndType(name.trim(), type);
        return unit
                .filter(OrganizationUnit::isActive)
                .orElse(null);
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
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
