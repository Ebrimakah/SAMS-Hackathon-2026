package com.sams.backend.controller;

import com.sams.backend.dto.AdditionalInformationRequest;
import com.sams.backend.dto.ApplicationSubmissionRequest;
import com.sams.backend.dto.StatusUpdateRequest;
import com.sams.backend.model.Application;
import com.sams.backend.service.ApplicationService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Application> createApplication(
            @Valid @ModelAttribute ApplicationSubmissionRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        Application saved = applicationService.createApplication(request, jwt.getSubject());
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping
    public List<Application> getApplications(@AuthenticationPrincipal Jwt jwt) {
        return applicationService.getApplicationsFor(jwt.getSubject());
    }

    @GetMapping("/faculty/{faculty}")
    public List<Application> getApplicationsByFaculty(
            @PathVariable String faculty,
            @AuthenticationPrincipal Jwt jwt) {
        return applicationService.getApplicationsByFaculty(faculty, jwt.getSubject());
    }

    @GetMapping("/{id}")
    public Application getApplicationById(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {
        return applicationService.getAccessibleApplication(id, jwt.getSubject());
    }

    @PatchMapping("/{id}/status")
    public Application updateApplicationStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return applicationService.updateStatus(id, request, jwt.getSubject());
    }

    @PostMapping("/{id}/additional-information")
    public Application submitAdditionalInformation(
            @PathVariable Long id,
            @Valid @RequestBody AdditionalInformationRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return applicationService.submitAdditionalInformation(
                id, request, jwt.getSubject());
    }

    @PutMapping(value = "/{id}/completed-document", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Application uploadCompletedDocument(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal Jwt jwt) {
        return applicationService.uploadCompletedDocument(id, file, jwt.getSubject());
    }

    @GetMapping("/{id}/documents/{kind}")
    public ResponseEntity<Resource> downloadDocument(
            @PathVariable Long id,
            @PathVariable String kind,
            @AuthenticationPrincipal Jwt jwt) {
        ApplicationService.DocumentDownload document =
                applicationService.downloadDocument(id, kind, jwt.getSubject());
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(document.filename(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(document.mediaType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(document.resource());
    }
}
