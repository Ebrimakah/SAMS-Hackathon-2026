
package com.sams.backend.controller;

import com.sams.backend.dto.StatusUpdateRequest;
import com.sams.backend.model.Application;
import com.sams.backend.service.ApplicationService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/applications")
@CrossOrigin(origins = "http://localhost:5173")
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    // Create a new application
    @PostMapping
    public ResponseEntity<Application> createApplication(
            @RequestBody Application application) {

        Application savedApplication =
                applicationService.createApplication(application);

        return new ResponseEntity<>(savedApplication, HttpStatus.CREATED);
    }

    // Get all applications
    @GetMapping
    public ResponseEntity<List<Application>> getAllApplications() {

        List<Application> applications =
                applicationService.getAllApplications();

        return ResponseEntity.ok(applications);
    }

    // Get applications by faculty
    @GetMapping("/faculty/{faculty}")
    public ResponseEntity<List<Application>> getApplicationsByFaculty(
            @PathVariable String faculty) {

        List<Application> applications =
                applicationService.getApplicationsByFaculty(faculty);

        return ResponseEntity.ok(applications);
    }

    // Get one application by ID
    @GetMapping("/{id}")
    public ResponseEntity<Application> getApplicationById(
            @PathVariable Long id) {

        return applicationService.getApplicationById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Update application status
    @PatchMapping("/{id}/status")
    public ResponseEntity<Application> updateApplicationStatus(
            @PathVariable Long id,
            @RequestBody StatusUpdateRequest request) {

        return applicationService.updateApplicationStatus(
                id, request.getStatus()
        )
        .map(ResponseEntity::ok)
        .orElse(ResponseEntity.notFound().build());
    }
}
