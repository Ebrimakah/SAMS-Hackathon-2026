package com.sams.backend.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.sams.backend.controller.UserController;
import com.sams.backend.dto.LoginRequest;
import com.sams.backend.dto.LoginResponse;
import com.sams.backend.model.User;
import com.sams.backend.repository.UserRepository;
import com.sams.backend.repository.OrganizationUnitRepository;
import com.sams.backend.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthenticationFlowTests {

    private static final List<DemoCredentials> DEMO_ACCOUNTS = List.of(
            new DemoCredentials("student@sams.com", "Student@123", UserRole.STUDENT),
            new DemoCredentials("faculty@sams.com", "Faculty@123", UserRole.FACULTY_STAFF),
            new DemoCredentials("admin@sams.com", "Admin@123", UserRole.ADMINISTRATOR),
            new DemoCredentials("superadmin@sams.com", "Super@123", UserRole.SUPER_ADMIN)
    );

    @Test
    void allDemoAccountsLoginAndReceiveRoleBearingJwtTokens() {
        Map<String, User> users = new HashMap<>();
        UserRepository repository = mock(UserRepository.class);
        when(repository.findByEmailIgnoreCase(any())).thenAnswer(invocation ->
                Optional.ofNullable(users.get((String) invocation.getArgument(0))));
        when(repository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            users.put(saved.getEmail(), saved);
            return saved;
        });

        BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
        UserService userService = new UserService(
                repository, mock(OrganizationUnitRepository.class), passwordEncoder);
        DemoAccountsBootstrap demoBootstrap = new DemoAccountsBootstrap(userService, true);
        DefaultApplicationArguments arguments = new DefaultApplicationArguments(new String[0]);
        demoBootstrap.run(arguments);
        demoBootstrap.run(arguments);
        verify(repository, times(DEMO_ACCOUNTS.size())).save(any(User.class));

        SecretKey jwtKey = new SecretKeySpec(
                "test-only-jwt-secret-with-at-least-32-bytes".getBytes(StandardCharsets.UTF_8),
                "HmacSHA256");
        JwtEncoder jwtEncoder = new NimbusJwtEncoder(new ImmutableSecret<>(jwtKey));
        JwtDecoder jwtDecoder = NimbusJwtDecoder.withSecretKey(jwtKey)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
        SecretKey wrongJwtKey = new SecretKeySpec(
                "another-test-only-jwt-secret-at-least-32-bytes".getBytes(StandardCharsets.UTF_8),
                "HmacSHA256");
        JwtDecoder wrongKeyDecoder = NimbusJwtDecoder.withSecretKey(wrongJwtKey)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
        UserController controller = new UserController(
                userService, new JwtTokenService(jwtEncoder, 30));
        JwtAuthenticationConverter authenticationConverter =
                new SecurityConfiguration().jwtAuthenticationConverter();

        for (DemoCredentials credentials : DEMO_ACCOUNTS) {
            User stored = users.get(credentials.email());
            assertNotNull(stored);
            assertTrue(stored.isActive());
            assertTrue(stored.getPassword().startsWith("$2"));
            assertTrue(passwordEncoder.matches(credentials.password(), stored.getPassword()));

            LoginRequest request = new LoginRequest();
            request.setEmail(credentials.email());
            request.setPassword(credentials.password());
            LoginResponse response = controller.login(request);

            assertEquals(credentials.role().name(), response.getRole());
            var decodedToken = jwtDecoder.decode(response.getAccessToken());
            assertThrows(JwtException.class,
                    () -> wrongKeyDecoder.decode(response.getAccessToken()));
            assertEquals(credentials.email(), decodedToken.getSubject());
            assertEquals(credentials.role().name(), decodedToken.getClaimAsString("role"));

            AbstractAuthenticationToken authentication = authenticationConverter.convert(decodedToken);
            assertNotNull(authentication);
            assertTrue(authentication.getAuthorities().stream()
                    .anyMatch(authority -> authority.getAuthority()
                            .equals("ROLE_" + credentials.role().name())));
            assertEquals(credentials.role().name(),
                    userService.requireRole(credentials.email(), credentials.role()).getRole());
            UserRole restrictedRole = credentials.role() == UserRole.SUPER_ADMIN
                    ? UserRole.STUDENT
                    : UserRole.SUPER_ADMIN;
            assertThrows(ResponseStatusException.class,
                    () -> userService.requireRole(credentials.email(), restrictedRole));
            assertThrows(ResponseStatusException.class,
                    () -> userService.authenticate(
                            credentials.email(), "incorrect-" + credentials.password()));
        }

        assertTrue(DEMO_ACCOUNTS.stream()
                .allMatch(credentials ->
                        DemoAccountsBootstrap.isReservedDemoEmail(credentials.email())));
        assertFalse(DemoAccountsBootstrap.isReservedDemoEmail("staff@example.com"));
    }

    @Test
    void customSuperAdminBootstrapCannotTargetAReservedDemoEmail() {
        UserService userService = mock(UserService.class);
        SuperAdminBootstrap bootstrap = new SuperAdminBootstrap(
                userService,
                "Custom Administrator",
                "admin@sams.com",
                "custom-password",
                true);

        bootstrap.run(new DefaultApplicationArguments(new String[0]));

        verifyNoInteractions(userService);
    }

    @Test
    void disabledDemoBootstrapDoesNotModifyAccounts() {
        UserService userService = mock(UserService.class);
        DemoAccountsBootstrap bootstrap = new DemoAccountsBootstrap(userService, false);

        bootstrap.run(new DefaultApplicationArguments(new String[0]));

        verifyNoInteractions(userService);
    }

    @Test
    void bootstrapRepairsLegacyFacultyAndAdministratorDemoRows() {
        Map<String, User> users = new HashMap<>();
        User faculty = existingUser(
                "faculty@sams.com",
                "Faculty Member",
                UserRole.FACULTY_STAFF,
                "old-faculty-password",
                false);
        faculty.setFaculty("Faculty of Biology");
        User administrator = existingUser(
                "admin@sams.com",
                "BDU System Administrator",
                UserRole.SUPER_ADMIN,
                "old-admin-password",
                true);
        users.put(faculty.getEmail(), faculty);
        users.put(administrator.getEmail(), administrator);

        UserRepository repository = mock(UserRepository.class);
        when(repository.findByEmailIgnoreCase(any())).thenAnswer(invocation ->
                Optional.ofNullable(users.get((String) invocation.getArgument(0))));
        when(repository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            users.put(saved.getEmail(), saved);
            return saved;
        });

        BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
        UserService userService = new UserService(
                repository, mock(OrganizationUnitRepository.class), passwordEncoder);
        DemoAccountsBootstrap bootstrap = new DemoAccountsBootstrap(userService, true);
        DefaultApplicationArguments arguments = new DefaultApplicationArguments(new String[0]);
        bootstrap.run(arguments);

        assertTrue(faculty.isActive());
        assertEquals(UserRole.FACULTY_STAFF.name(), faculty.getRole());
        assertEquals("Faculty of Physics", faculty.getFaculty());
        assertEquals("Faculty Member", faculty.getFullName());
        assertTrue(passwordEncoder.matches("Faculty@123", faculty.getPassword()));

        assertTrue(administrator.isActive());
        assertEquals(UserRole.ADMINISTRATOR.name(), administrator.getRole());
        assertEquals("BDU System Administrator", administrator.getFullName());
        assertTrue(passwordEncoder.matches("Admin@123", administrator.getPassword()));
        assertNotEquals(faculty.getEmail(), administrator.getEmail());

        assertEquals(UserRole.FACULTY_STAFF.name(),
                userService.authenticate("faculty@sams.com", "Faculty@123").getRole());
        assertEquals(UserRole.ADMINISTRATOR.name(),
                userService.authenticate("admin@sams.com", "Admin@123").getRole());
    }

    @Test
    void configuredBcryptEncoderCreatesAdministratorCredentialsAcceptedByLoginEndpoint() {
        Map<String, User> users = new HashMap<>();
        UserRepository repository = mock(UserRepository.class);
        when(repository.findByEmailIgnoreCase(any())).thenAnswer(invocation ->
                Optional.ofNullable(users.get((String) invocation.getArgument(0))));
        when(repository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            users.put(saved.getEmail(), saved);
            return saved;
        });

        PasswordEncoder encoder = new SecurityConfiguration().passwordEncoder();
        UserService userService = new UserService(
                repository, mock(OrganizationUnitRepository.class), encoder);
        new DemoAccountsBootstrap(userService, true)
                .run(new DefaultApplicationArguments(new String[0]));

        User admin = users.get("admin@sams.com");
        assertNotNull(admin);
        assertTrue(admin.isActive());
        assertEquals(UserRole.ADMINISTRATOR.name(), admin.getRole());
        assertTrue(encoder.matches("Admin@123", admin.getPassword()));

        SecretKey jwtKey = new SecretKeySpec(
                "test-only-jwt-secret-with-at-least-32-bytes".getBytes(StandardCharsets.UTF_8),
                "HmacSHA256");
        UserController controller = new UserController(
                userService,
                new JwtTokenService(new NimbusJwtEncoder(new ImmutableSecret<>(jwtKey)), 30));
        LoginRequest request = new LoginRequest();
        request.setEmail("admin@sams.com");
        request.setPassword("Admin@123");

        LoginResponse response = controller.login(request);

        assertEquals(UserRole.ADMINISTRATOR.name(), response.getRole());
        assertNotNull(response.getAccessToken());
    }

    private static User existingUser(
            String email,
            String fullName,
            UserRole role,
            String password,
            boolean active) {
        User user = new User();
        user.setEmail(email);
        user.setFullName(fullName);
        user.setRole(role.name());
        user.setPassword(new SecurityConfiguration().passwordEncoder().encode(password));
        user.setActive(active);
        return user;
    }

    private record DemoCredentials(String email, String password, UserRole role) {
    }
}
