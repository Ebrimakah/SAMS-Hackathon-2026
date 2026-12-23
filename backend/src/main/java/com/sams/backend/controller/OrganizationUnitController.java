package com.sams.backend.controller;

import com.sams.backend.dto.OrganizationUnitRequest;
import com.sams.backend.dto.OrganizationUnitResponse;
import com.sams.backend.security.UserRole;
import com.sams.backend.service.OrganizationUnitService;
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
@RequestMapping("/api/organization-units")
public class OrganizationUnitController {

    private final OrganizationUnitService organizationUnitService;
    private final UserService userService;

    public OrganizationUnitController(
            OrganizationUnitService organizationUnitService,
            UserService userService) {
        this.organizationUnitService = organizationUnitService;
        this.userService = userService;
    }

    @GetMapping
    public List<OrganizationUnitResponse> getUnits(
            @RequestParam(required = false) String type,
            @RequestParam(defaultValue = "false") boolean includeInactive,
            @AuthenticationPrincipal Jwt jwt) {
        if (includeInactive) {
            userService.requireRole(jwt.getSubject(), UserRole.SUPER_ADMIN);
        }
        return organizationUnitService.getUnits(type, includeInactive)
                .stream().map(OrganizationUnitResponse::from).toList();
    }

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<OrganizationUnitResponse> create(
            @Valid @RequestBody OrganizationUnitRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        userService.requireRole(jwt.getSubject(), UserRole.SUPER_ADMIN);
        return ResponseEntity.status(HttpStatus.CREATED).body(
                OrganizationUnitResponse.from(organizationUnitService.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public OrganizationUnitResponse update(
            @PathVariable Long id,
            @Valid @RequestBody OrganizationUnitRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        userService.requireRole(jwt.getSubject(), UserRole.SUPER_ADMIN);
        return OrganizationUnitResponse.from(organizationUnitService.update(id, request));
    }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public OrganizationUnitResponse setActive(
            @PathVariable Long id,
            @RequestParam boolean active,
            @AuthenticationPrincipal Jwt jwt) {
        userService.requireRole(jwt.getSubject(), UserRole.SUPER_ADMIN);
        return OrganizationUnitResponse.from(organizationUnitService.setActive(id, active));
    }
}
