package com.sams.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.multipart.MultipartFile;

public class ApplicationSubmissionRequest {

    @NotBlank
    @Size(max = 100)
    private String applicationType;

    @NotBlank
    @Size(max = 200)
    private String faculty;

    @NotBlank
    @Size(max = 200)
    private String subject;

    @NotBlank
    @Size(max = 2000)
    private String description;

    private MultipartFile supportingDocument;

    public String getApplicationType() {
        return applicationType;
    }

    public void setApplicationType(String applicationType) {
        this.applicationType = applicationType;
    }

    public String getFaculty() {
        return faculty;
    }

    public void setFaculty(String faculty) {
        this.faculty = faculty;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public MultipartFile getSupportingDocument() {
        return supportingDocument;
    }

    public void setSupportingDocument(MultipartFile supportingDocument) {
        this.supportingDocument = supportingDocument;
    }
}
