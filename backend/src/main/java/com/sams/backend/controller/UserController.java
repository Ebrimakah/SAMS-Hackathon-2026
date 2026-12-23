package com.sams.backend.controller;

import com.sams.backend.dto.*;
import com.sams.backend.model.User;
import com.sams.backend.security.JwtTokenService;
import com.sams.backend.security.UserRole;
import com.sams.backend.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final JwtTokenService jwtTokenService;

    public UserController(UserService userService, JwtTokenService jwtTokenService) {
        this.userService = userService;
        this.jwtTokenService = jwtTokenService;
    }

    @PostMapping
    public ResponseEntity<UserResponse> registerStudent(
            @Valid @RequestBody UserRegistrationRequest request) {
        User user = userService.registerStudent(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(UserResponse.from(user));
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        User user = userService.authenticate(request.getEmail(), request.getPassword());
        return new LoginResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getFaculty(),
                user.getDepartment(),
                "Login successful",
                jwtTokenService.issue(user)
        );
    }

    @GetMapping("/me")
    public UserResponse currentUser(@AuthenticationPrincipal Jwt jwt) {
        return UserResponse.from(userService.requireActiveUser(jwt.getSubject()));
    }

    @PutMapping("/me")
    public UserResponse updateCurrentStudentProfile(
            @Valid @RequestBody StudentProfileUpdateRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return UserResponse.from(userService.updateStudentProfile(
                jwt.getSubject(), request.fullName(), request.programme()));
    }

    @GetMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<UserResponse> getAllUsers(@AuthenticationPrincipal Jwt jwt) {
        userService.requireRole(jwt.getSubject(), UserRole.SUPER_ADMIN);
        return userService.getAllUsers().stream().map(UserResponse::from).toList();
    }

    @PostMapping("/managed")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<UserResponse> createManagedUser(
            @Valid @RequestBody ManagedUserRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        userService.requireRole(jwt.getSubject(), UserRole.SUPER_ADMIN);
        User user = userService.createManagedUser(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(UserResponse.from(user));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public UserResponse updateManagedUser(
            @PathVariable Long id,
            @Valid @RequestBody UserUpdateRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        userService.requireRole(jwt.getSubject(), UserRole.SUPER_ADMIN);
        return UserResponse.from(userService.updateManagedUser(id, request));
    }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public UserResponse setActive(
            @PathVariable Long id,
            @RequestParam boolean active,
            @AuthenticationPrincipal Jwt jwt) {
        userService.requireRole(jwt.getSubject(), UserRole.SUPER_ADMIN);
        return UserResponse.from(userService.setActive(id, active));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Void> deactivate(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {
        userService.requireRole(jwt.getSubject(), UserRole.SUPER_ADMIN);
        userService.setActive(id, false);
        return ResponseEntity.noContent().build();
    }
}
