package com.sams.backend.service;

import com.sams.backend.dto.UserRegistrationRequest;
import com.sams.backend.model.User;
import com.sams.backend.repository.UserRepository;
import com.sams.backend.security.UserRole;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class UserServiceTests {

    @Test
    void publicRegistrationAlwaysCreatesAnActiveStudentWithHashedPassword() {
        UserRepository repository = mock(UserRepository.class);
        UserService service = new UserService(repository, new BCryptPasswordEncoder());
        when(repository.existsByEmailIgnoreCase("student@bsu.edu")).thenReturn(false);
        when(repository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        UserRegistrationRequest request = new UserRegistrationRequest();
        request.setFullName("Student Name");
        request.setEmail(" Student@BSU.edu ");
        request.setPassword("strong-password");

        User created = service.registerStudent(request);

        assertEquals("STUDENT", created.getRole());
        assertEquals("student@bsu.edu", created.getEmail());
        assertTrue(created.isActive());
        assertNotEquals("strong-password", created.getPassword());
        assertTrue(new BCryptPasswordEncoder().matches("strong-password", created.getPassword()));
    }

    @Test
    void bootstrapPasswordResetChangesOnlyAnActiveSuperAdminPassword() {
        UserRepository repository = mock(UserRepository.class);
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        UserService service = new UserService(repository, encoder);
        User admin = new User();
        admin.setEmail("admin@sams.com");
        admin.setRole(UserRole.SUPER_ADMIN.name());
        admin.setActive(true);
        admin.setPassword(encoder.encode("old-password"));
        when(repository.findByEmailIgnoreCase("admin@sams.com")).thenReturn(Optional.of(admin));
        when(repository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.resetSuperAdminPasswordFromBootstrap(" ADMIN@SAMS.COM ", "new-password");

        assertTrue(encoder.matches("new-password", admin.getPassword()));
        assertFalse(encoder.matches("old-password", admin.getPassword()));
        verify(repository).save(admin);
    }

    @Test
    void demoAccountBootstrapCreatesAnActiveAccountWithABcryptPassword() {
        UserRepository repository = mock(UserRepository.class);
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        UserService service = new UserService(repository, encoder);
        when(repository.findByEmailIgnoreCase("faculty@sams.com")).thenReturn(Optional.empty());
        when(repository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.bootstrapDemoAccount(
                "Demo Faculty Staff",
                " FACULTY@SAMS.COM ",
                "Faculty@123",
                UserRole.FACULTY_STAFF,
                "Faculty of Physics");

        var savedUser = org.mockito.ArgumentCaptor.forClass(User.class);
        verify(repository).save(savedUser.capture());
        User created = savedUser.getValue();
        assertEquals("faculty@sams.com", created.getEmail());
        assertEquals(UserRole.FACULTY_STAFF.name(), created.getRole());
        assertEquals("Faculty of Physics", created.getFaculty());
        assertTrue(created.isActive());
        assertTrue(encoder.matches("Faculty@123", created.getPassword()));
    }

    @Test
    void demoAccountBootstrapDoesNotOverwriteAnExistingAccount() {
        UserRepository repository = mock(UserRepository.class);
        UserService service = new UserService(repository, new BCryptPasswordEncoder());
        User existing = new User();
        existing.setEmail("student@sams.com");
        existing.setFullName("Existing User");
        existing.setRole(UserRole.STUDENT.name());
        existing.setPassword(new BCryptPasswordEncoder().encode("existing-password"));
        existing.setFaculty("Faculty of Biology");
        existing.setDepartment("Existing department");
        existing.setActive(false);
        when(repository.findByEmailIgnoreCase("student@sams.com")).thenReturn(Optional.of(existing));

        service.bootstrapDemoAccount(
                "Demo Student", "student@sams.com", "Student@123", UserRole.STUDENT, null);

        verify(repository, never()).save(any(User.class));
        assertTrue(new BCryptPasswordEncoder().matches("existing-password", existing.getPassword()));
        assertEquals("Existing User", existing.getFullName());
        assertEquals("Faculty of Biology", existing.getFaculty());
        assertEquals("Existing department", existing.getDepartment());
        assertFalse(existing.isActive());
    }

    @Test
    void demoBootstrapRepairsOnlyAnExistingCanonicalDemoAccount() {
        UserRepository repository = mock(UserRepository.class);
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        UserService service = new UserService(repository, encoder);
        User existing = new User();
        existing.setEmail("student@sams.com");
        existing.setFullName("Demo Student");
        existing.setRole(UserRole.ADMINISTRATOR.name());
        existing.setPassword(encoder.encode("stale-password"));
        existing.setFaculty("Faculty of Biology");
        existing.setDepartment("Legacy department");
        existing.setActive(false);
        when(repository.findByEmailIgnoreCase("student@sams.com")).thenReturn(Optional.of(existing));
        when(repository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.bootstrapDemoAccount(
                "Demo Student", "student@sams.com", "Student@123", UserRole.STUDENT, null);

        assertEquals(UserRole.STUDENT.name(), existing.getRole());
        assertTrue(existing.isActive());
        assertNull(existing.getFaculty());
        assertNull(existing.getDepartment());
        assertTrue(encoder.matches("Student@123", existing.getPassword()));
        verify(repository).save(existing);
    }

    @Test
    void authenticateRejectsIncorrectPasswords() {
        UserRepository repository = mock(UserRepository.class);
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        User user = new User();
        user.setEmail("student@sams.com");
        user.setRole(UserRole.STUDENT.name());
        user.setPassword(encoder.encode("Student@123"));
        user.setActive(true);
        when(repository.findByEmailIgnoreCase("student@sams.com")).thenReturn(Optional.of(user));

        UserService service = new UserService(repository, encoder);

        assertThrows(ResponseStatusException.class,
                () -> service.authenticate("student@sams.com", "incorrect-password"));
    }

    @Test
    void authenticateRejectsInactiveAccountsEvenWhenPasswordMatches() {
        UserRepository repository = mock(UserRepository.class);
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        User user = new User();
        user.setEmail("student@sams.com");
        user.setRole(UserRole.STUDENT.name());
        user.setPassword(encoder.encode("Student@123"));
        user.setActive(false);
        when(repository.findByEmailIgnoreCase("student@sams.com")).thenReturn(Optional.of(user));

        UserService service = new UserService(repository, encoder);

        assertThrows(ResponseStatusException.class,
                () -> service.authenticate("student@sams.com", "Student@123"));
    }

    @Test
    void bootstrapPasswordResetRejectsNonSuperAdminAccounts() {
        UserRepository repository = mock(UserRepository.class);
        UserService service = new UserService(repository, new BCryptPasswordEncoder());
        User student = new User();
        student.setEmail("student@bsu.edu");
        student.setRole(UserRole.STUDENT.name());
        student.setActive(true);
        when(repository.findByEmailIgnoreCase("student@bsu.edu")).thenReturn(Optional.of(student));

        assertThrows(IllegalStateException.class,
                () -> service.resetSuperAdminPasswordFromBootstrap("student@bsu.edu", "new-password"));
        verify(repository, never()).save(any(User.class));
    }
}
