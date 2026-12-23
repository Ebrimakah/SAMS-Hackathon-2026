
package com.sams.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "applications", indexes = {
        @Index(name = "idx_applications_student_email", columnList = "student_email"),
        @Index(name = "idx_applications_faculty", columnList = "faculty"),
        @Index(name = "idx_applications_forwarded", columnList = "forwarded_to_administration")
})
public class Application {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String applicationNumber;

    private String studentName;

    @Column(name = "student_email")
    private String studentEmail;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_user_id")
    private User student;

    private String applicationType;

    private String faculty;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "faculty_unit_id")
    private OrganizationUnit facultyUnit;

    private String subject;

    @Column(length = 2000)
    private String description;

    private String status = "Submitted";

    @Column(length = 4000)
    private String feedback;

    @Column(length = 2000)
    private String forwardingReason;

    @Column(name = "forwarded_to_administration", nullable = false, columnDefinition = "boolean default false")
    private boolean forwardedToAdministration;

    private String assignedStaffEmail;

    private String assignedAdministratorEmail;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "current_department_id")
    private OrganizationUnit currentDepartment;

    @Column(length = 2000)
    private String studentAdditionalInformation;

    private String statusBeforeAwaitingInformation;

    private String supportingDocumentKey;

    private String supportingDocumentName;

    private String completedDocumentKey;

    private String completedDocumentName;

    private LocalDateTime submissionDate = LocalDateTime.now();

    private LocalDateTime lastUpdated = LocalDateTime.now();

    public Application() {
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (submissionDate == null) submissionDate = now;
        lastUpdated = now;
    }

    @PreUpdate
    protected void onUpdate() {
        lastUpdated = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getApplicationNumber() {
        return applicationNumber;
    }

    public void setApplicationNumber(String applicationNumber) {
        this.applicationNumber = applicationNumber;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public String getStudentEmail() {
        return studentEmail;
    }

    public void setStudentEmail(String studentEmail) {
        this.studentEmail = studentEmail;
    }

    public User getStudent() {
        return student;
    }

    public void setStudent(User student) {
        this.student = student;
        if (student != null) {
            this.studentEmail = student.getEmail();
            this.studentName = student.getFullName();
        }
    }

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

    public OrganizationUnit getFacultyUnit() {
        return facultyUnit;
    }

    public void setFacultyUnit(OrganizationUnit facultyUnit) {
        this.facultyUnit = facultyUnit;
        if (facultyUnit != null) {
            this.faculty = facultyUnit.getName();
        }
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getSubmissionDate() {
        return submissionDate;
    }

    public void setSubmissionDate(LocalDateTime submissionDate) {
        this.submissionDate = submissionDate;
    }

    public String getFeedback() {
        return feedback;
    }

    public void setFeedback(String feedback) {
        this.feedback = feedback;
    }

    public String getForwardingReason() {
        return forwardingReason;
    }

    public void setForwardingReason(String forwardingReason) {
        this.forwardingReason = forwardingReason;
    }

    public boolean isForwardedToAdministration() {
        return forwardedToAdministration;
    }

    public void setForwardedToAdministration(boolean forwardedToAdministration) {
        this.forwardedToAdministration = forwardedToAdministration;
    }

    public String getAssignedStaffEmail() {
        return assignedStaffEmail;
    }

    public void setAssignedStaffEmail(String assignedStaffEmail) {
        this.assignedStaffEmail = assignedStaffEmail;
    }

    public String getAssignedAdministratorEmail() {
        return assignedAdministratorEmail;
    }

    public void setAssignedAdministratorEmail(String assignedAdministratorEmail) {
        this.assignedAdministratorEmail = assignedAdministratorEmail;
    }

    public OrganizationUnit getCurrentDepartment() {
        return currentDepartment;
    }

    public void setCurrentDepartment(OrganizationUnit currentDepartment) {
        this.currentDepartment = currentDepartment;
    }

    public String getStudentAdditionalInformation() {
        return studentAdditionalInformation;
    }

    public void setStudentAdditionalInformation(String studentAdditionalInformation) {
        this.studentAdditionalInformation = studentAdditionalInformation;
    }

    @JsonIgnore
    public String getStatusBeforeAwaitingInformation() {
        return statusBeforeAwaitingInformation;
    }

    public void setStatusBeforeAwaitingInformation(String statusBeforeAwaitingInformation) {
        this.statusBeforeAwaitingInformation = statusBeforeAwaitingInformation;
    }

    @JsonIgnore
    public String getSupportingDocumentKey() {
        return supportingDocumentKey;
    }

    public void setSupportingDocumentKey(String supportingDocumentKey) {
        this.supportingDocumentKey = supportingDocumentKey;
    }

    public String getSupportingDocumentName() {
        return supportingDocumentName;
    }

    public void setSupportingDocumentName(String supportingDocumentName) {
        this.supportingDocumentName = supportingDocumentName;
    }

    @JsonIgnore
    public String getCompletedDocumentKey() {
        return completedDocumentKey;
    }

    public void setCompletedDocumentKey(String completedDocumentKey) {
        this.completedDocumentKey = completedDocumentKey;
    }

    public String getCompletedDocumentName() {
        return completedDocumentName;
    }

    public void setCompletedDocumentName(String completedDocumentName) {
        this.completedDocumentName = completedDocumentName;
    }

    @JsonProperty("hasSupportingDocument")
    public boolean hasSupportingDocument() {
        return supportingDocumentKey != null;
    }

    @JsonProperty("hasCompletedDocument")
    public boolean hasCompletedDocument() {
        return completedDocumentKey != null;
    }

    public LocalDateTime getLastUpdated() {
        return lastUpdated;
    }

    public void setLastUpdated(LocalDateTime lastUpdated) {
        this.lastUpdated = lastUpdated;
    }
}
