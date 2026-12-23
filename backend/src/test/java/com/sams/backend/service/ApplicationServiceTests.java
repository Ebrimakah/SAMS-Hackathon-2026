package com.sams.backend.service;

import com.sams.backend.dto.ApplicationSubmissionRequest;
import com.sams.backend.dto.StatusUpdateRequest;
import com.sams.backend.model.Application;
import com.sams.backend.model.ApplicationDocument;
import com.sams.backend.model.User;
import com.sams.backend.repository.ApplicationDocumentRepository;
import com.sams.backend.repository.ApplicationRepository;
import com.sams.backend.repository.OrganizationUnitRepository;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mock.web.MockMultipartFile;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.*;

class ApplicationServiceTests {

    private ApplicationRepository applicationRepository;
    private ApplicationDocumentRepository applicationDocumentRepository;
    private OrganizationUnitRepository organizationUnitRepository;
    private ApplicationNotificationService notificationService;
    private UserService userService;
    private DocumentStorageService documentStorageService;
    private ApplicationService applicationService;

    @BeforeEach
    void setUp() {
        applicationRepository = mock(ApplicationRepository.class);
        applicationDocumentRepository = mock(ApplicationDocumentRepository.class);
        organizationUnitRepository = mock(OrganizationUnitRepository.class);
        notificationService = mock(ApplicationNotificationService.class);
        userService = mock(UserService.class);
        documentStorageService = mock(DocumentStorageService.class);
        applicationService = new ApplicationService(
                applicationRepository, applicationDocumentRepository,
                organizationUnitRepository, notificationService,
                userService, documentStorageService);
    }

    @Test
    void studentApplicationListIsQueriedByAuthenticatedEmail() {
        User student = user("student@bsu.edu", "STUDENT", null);
        when(userService.requireActiveUser(student.getEmail())).thenReturn(student);
        when(applicationRepository.findByStudentEmailIgnoreCaseOrderBySubmissionDateDesc(
                student.getEmail())).thenReturn(List.of(new Application()));

        assertEquals(1, applicationService.getApplicationsFor(student.getEmail()).size());
        verify(applicationRepository)
                .findByStudentEmailIgnoreCaseOrderBySubmissionDateDesc(student.getEmail());
        verify(applicationRepository, never()).findAllByOrderBySubmissionDateDesc();
    }

    @Test
    void facultyCannotListAnotherFacultyByChangingTheRequestedFaculty() {
        User facultyStaff = user("staff@bsu.edu", "FACULTY_STAFF", "Faculty of Physics");
        when(userService.requireActiveUser(facultyStaff.getEmail())).thenReturn(facultyStaff);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> applicationService.getApplicationsByFaculty(
                        "Faculty of Biology", facultyStaff.getEmail()));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verifyNoInteractions(applicationRepository);
    }

    @Test
    void studentCannotReadAnotherStudentsApplication() {
        User student = user("student@bsu.edu", "STUDENT", null);
        Application application = new Application();
        application.setStudentEmail("someone-else@bsu.edu");
        when(userService.requireActiveUser(student.getEmail())).thenReturn(student);
        when(applicationRepository.findById(9L)).thenReturn(Optional.of(application));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> applicationService.getAccessibleApplication(9L, student.getEmail()));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
    }

    @Test
    void forwardingRequiresAnExplanation() {
        User facultyStaff = user("staff@bsu.edu", "FACULTY_STAFF", "Faculty of Physics");
        Application application = new Application();
        application.setFaculty("Faculty of Physics");
        application.setStatus(ApplicationService.UNDER_REVIEW);
        when(userService.requireActiveUser(facultyStaff.getEmail())).thenReturn(facultyStaff);
        when(applicationRepository.findById(7L)).thenReturn(Optional.of(application));

        StatusUpdateRequest request = new StatusUpdateRequest();
        request.setStatus(ApplicationService.FORWARDED_TO_ADMINISTRATION);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> applicationService.updateStatus(7L, request, facultyStaff.getEmail()));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(applicationRepository, never()).save(any());
    }

    @Test
    void facultyCannotRejectAStudentApplication() {
        User facultyStaff = user("staff@bsu.edu", "FACULTY_STAFF", "Faculty of Physics");
        Application application = new Application();
        application.setFaculty("Faculty of Physics");
        application.setStatus(ApplicationService.UNDER_REVIEW);
        when(userService.requireActiveUser(facultyStaff.getEmail())).thenReturn(facultyStaff);
        when(applicationRepository.findById(12L)).thenReturn(Optional.of(application));

        StatusUpdateRequest request = new StatusUpdateRequest();
        request.setStatus("Rejected");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> applicationService.updateStatus(12L, request, facultyStaff.getEmail()));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(applicationRepository, never()).save(any());
    }

    @Test
    void submissionMustSelectAFacultyFromTheBsuList() {
        User student = user("student@bsu.edu", "STUDENT", null);
        when(userService.requireActiveUser(student.getEmail())).thenReturn(student);

        ApplicationSubmissionRequest request = new ApplicationSubmissionRequest();
        request.setApplicationType("transcript");
        request.setFaculty("Not a Baku State University faculty");
        request.setSubject("Transcript request");
        request.setDescription("Please issue my transcript.");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> applicationService.createApplication(request, student.getEmail()));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(applicationRepository);
    }

    @Test
    void studentCanRouteARequestToTheFacultyTheySelect() {
        User student = user("student@bsu.edu", "STUDENT", "Faculty of Biology");
        when(userService.requireActiveUser(student.getEmail())).thenReturn(student);
        when(applicationRepository.save(any(Application.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ApplicationSubmissionRequest request = new ApplicationSubmissionRequest();
        request.setApplicationType("transcript");
        request.setFaculty("Faculty of Physics");
        request.setSubject("Transcript request");
        request.setDescription("Please issue my transcript.");

        Application created = applicationService.createApplication(request, student.getEmail());

        assertEquals("Faculty of Physics", created.getFaculty());
        assertEquals(ApplicationService.SUBMITTED, created.getStatus());
    }

    @Test
    void completingARequestRequiresFeedbackForTheStudent() {
        User facultyStaff = user("staff@bsu.edu", "FACULTY_STAFF", "Faculty of Physics");
        Application application = new Application();
        application.setFaculty("Faculty of Physics");
        application.setStatus(ApplicationService.UNDER_REVIEW);
        when(userService.requireActiveUser(facultyStaff.getEmail())).thenReturn(facultyStaff);
        when(applicationRepository.findById(13L)).thenReturn(Optional.of(application));

        StatusUpdateRequest request = new StatusUpdateRequest();
        request.setStatus(ApplicationService.COMPLETED);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> applicationService.updateStatus(13L, request, facultyStaff.getEmail()));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertTrue(exception.getReason().contains("feedback"));
        verify(applicationRepository, never()).save(any());
    }

    @Test
    void completedRequestStoresFeedbackForTheStudent() {
        User facultyStaff = user("staff@bsu.edu", "FACULTY_STAFF", "Faculty of Physics");
        Application application = new Application();
        application.setFaculty("Faculty of Physics");
        application.setStatus(ApplicationService.UNDER_REVIEW);
        when(userService.requireActiveUser(facultyStaff.getEmail())).thenReturn(facultyStaff);
        when(applicationRepository.findById(14L)).thenReturn(Optional.of(application));
        when(applicationRepository.save(application)).thenReturn(application);

        StatusUpdateRequest request = new StatusUpdateRequest();
        request.setStatus(ApplicationService.COMPLETED);
        request.setFeedback("Your transcript is ready in the completed documents section.");

        Application completed = applicationService.updateStatus(
                14L, request, facultyStaff.getEmail());

        assertEquals(ApplicationService.COMPLETED, completed.getStatus());
        assertEquals(request.getFeedback(), completed.getFeedback());
    }

    @Test
    void facultyForwardingStoresTheReasonAndRoutesToAdministration() {
        User facultyStaff = user("staff@bsu.edu", "FACULTY_STAFF", "Faculty of Physics");
        Application application = new Application();
        application.setFaculty("Faculty of Physics");
        application.setStatus(ApplicationService.UNDER_REVIEW);
        when(userService.requireActiveUser(facultyStaff.getEmail())).thenReturn(facultyStaff);
        when(applicationRepository.findById(11L)).thenReturn(Optional.of(application));
        when(applicationRepository.save(application)).thenReturn(application);

        StatusUpdateRequest request = new StatusUpdateRequest();
        request.setStatus(ApplicationService.FORWARDED_TO_ADMINISTRATION);
        request.setForwardingReason("This request requires central processing.");

        Application updated = applicationService.updateStatus(
                11L, request, facultyStaff.getEmail());

        assertEquals(ApplicationService.FORWARDED_TO_ADMINISTRATION, updated.getStatus());
        assertEquals("This request requires central processing.", updated.getForwardingReason());
        org.junit.jupiter.api.Assertions.assertTrue(updated.isForwardedToAdministration());
    }

    @Test
    void facultyCanUploadAStudentFacingDocumentForAnApplicationInReview() {
        User facultyStaff = user("staff@bsu.edu", "FACULTY_STAFF", "Faculty of Physics");
        facultyStaff.setFullName("Physics Staff");
        Application application = application(21L, "student@bsu.edu");
        application.setFaculty("Faculty of Physics");
        application.setStatus(ApplicationService.UNDER_REVIEW);
        MockMultipartFile file = new MockMultipartFile(
                "file", "review-result.pdf", "application/pdf", "%PDF-test".getBytes());
        when(userService.requireActiveUser(facultyStaff.getEmail())).thenReturn(facultyStaff);
        when(applicationRepository.findById(21L)).thenReturn(Optional.of(application));
        when(documentStorageService.store(file)).thenReturn(
                new DocumentStorageService.StoredDocument(
                        "4bb7d5d9-79b0-469f-a5e5-2f86ab965ac0.pdf",
                        "review-result.pdf",
                        "application/pdf"));
        when(applicationDocumentRepository.save(any(ApplicationDocument.class)))
                .thenAnswer(invocation -> {
                    ApplicationDocument document = invocation.getArgument(0);
                    document.setId(5L);
                    return document;
                });

        var saved = applicationService.uploadResponseDocument(
                21L, file, facultyStaff.getEmail());

        assertEquals(5L, saved.id());
        assertEquals("review-result.pdf", saved.fileName());
        assertEquals("Physics Staff", saved.uploadedBy());
        verify(applicationDocumentRepository).save(any(ApplicationDocument.class));
    }

    @Test
    void administratorCanUploadAStudentFacingDocumentForAForwardedApplication() {
        User administrator = user("admin@bsu.edu", "ADMINISTRATOR", null);
        administrator.setFullName("Central Administrator");
        Application application = application(26L, "student@bsu.edu");
        application.setForwardedToAdministration(true);
        application.setStatus(ApplicationService.FORWARDED_TO_ADMINISTRATION);
        MockMultipartFile file = new MockMultipartFile(
                "file", "office-response.pdf", "application/pdf", "%PDF-test".getBytes());
        when(userService.requireActiveUser(administrator.getEmail())).thenReturn(administrator);
        when(applicationRepository.findById(26L)).thenReturn(Optional.of(application));
        when(documentStorageService.store(file)).thenReturn(
                new DocumentStorageService.StoredDocument(
                        "03d32c07-e187-44ca-97bc-73d8a2f58528.pdf",
                        "office-response.pdf",
                        "application/pdf"));
        when(applicationDocumentRepository.save(any(ApplicationDocument.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var saved = applicationService.uploadResponseDocument(
                26L, file, administrator.getEmail());

        assertEquals("office-response.pdf", saved.fileName());
        assertEquals("Central Administrator", saved.uploadedBy());
        verify(applicationDocumentRepository).save(any(ApplicationDocument.class));
    }

    @Test
    void studentCanListDocumentsForTheirOwnApplication() {
        User student = user("student@bsu.edu", "STUDENT", null);
        Application application = application(22L, student.getEmail());
        User uploader = user("staff@bsu.edu", "FACULTY_STAFF", "Faculty of Physics");
        uploader.setFullName("Physics Staff");
        ApplicationDocument document = responseDocument(
                6L, application, uploader, "result.pdf", "generated-key.pdf");
        when(userService.requireActiveUser(student.getEmail())).thenReturn(student);
        when(applicationRepository.findById(22L)).thenReturn(Optional.of(application));
        when(applicationDocumentRepository
                .findByApplication_IdOrderByUploadedAtDesc(22L))
                .thenReturn(List.of(document));

        var documents = applicationService.getResponseDocuments(22L, student.getEmail());

        assertEquals(1, documents.size());
        assertEquals(6L, documents.get(0).id());
        assertEquals("result.pdf", documents.get(0).fileName());
        assertEquals("Physics Staff", documents.get(0).uploadedBy());
    }

    @Test
    void studentCanDownloadAnAttachedDocumentBeforeTheApplicationIsCompleted() {
        User student = user("student@bsu.edu", "STUDENT", null);
        Application application = application(23L, student.getEmail());
        User uploader = user("staff@bsu.edu", "FACULTY_STAFF", "Faculty of Physics");
        ApplicationDocument document = responseDocument(
                7L, application, uploader, "interim-result.pdf", "generated-key.pdf");
        when(userService.requireActiveUser(student.getEmail())).thenReturn(student);
        when(applicationRepository.findById(23L)).thenReturn(Optional.of(application));
        when(applicationDocumentRepository.findById(7L)).thenReturn(Optional.of(document));
        when(documentStorageService.load("generated-key.pdf"))
                .thenReturn(new ByteArrayResource(new byte[] {1, 2, 3}));
        when(documentStorageService.mediaTypeFor("generated-key.pdf"))
                .thenReturn("application/pdf");

        var downloaded = applicationService.downloadResponseDocument(
                23L, 7L, student.getEmail());

        assertEquals("interim-result.pdf", downloaded.filename());
        assertEquals("application/pdf", downloaded.mediaType());
        assertTrue(downloaded.resource().exists());
    }

    @Test
    void studentCannotDownloadADocumentAttachedToAnotherApplication() {
        User student = user("student@bsu.edu", "STUDENT", null);
        Application ownedApplication = application(27L, student.getEmail());
        Application otherApplication = application(28L, "someone-else@bsu.edu");
        User uploader = user("staff@bsu.edu", "FACULTY_STAFF", "Faculty of Physics");
        ApplicationDocument document = responseDocument(
                8L, otherApplication, uploader, "private.pdf", "generated-key.pdf");
        when(userService.requireActiveUser(student.getEmail())).thenReturn(student);
        when(applicationRepository.findById(27L)).thenReturn(Optional.of(ownedApplication));
        when(applicationDocumentRepository.findById(8L)).thenReturn(Optional.of(document));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> applicationService.downloadResponseDocument(
                        27L, 8L, student.getEmail()));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verifyNoInteractions(documentStorageService);
    }

    @Test
    void studentCannotListAnotherStudentsResponseDocuments() {
        User student = user("student@bsu.edu", "STUDENT", null);
        Application application = application(24L, "someone-else@bsu.edu");
        when(userService.requireActiveUser(student.getEmail())).thenReturn(student);
        when(applicationRepository.findById(24L)).thenReturn(Optional.of(application));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> applicationService.getResponseDocuments(24L, student.getEmail()));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verifyNoInteractions(applicationDocumentRepository);
    }

    @Test
    void facultyCannotUploadResponseDocumentsForAnotherFaculty() {
        User facultyStaff = user("staff@bsu.edu", "FACULTY_STAFF", "Faculty of Physics");
        Application application = application(25L, "student@bsu.edu");
        application.setFaculty("Faculty of Biology");
        application.setStatus(ApplicationService.UNDER_REVIEW);
        when(userService.requireActiveUser(facultyStaff.getEmail())).thenReturn(facultyStaff);
        when(applicationRepository.findById(25L)).thenReturn(Optional.of(application));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> applicationService.uploadResponseDocument(
                        25L, new MockMultipartFile("file", "result.pdf", "application/pdf",
                                "%PDF-test".getBytes()), facultyStaff.getEmail()));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verifyNoInteractions(documentStorageService, applicationDocumentRepository);
    }

    private static Application application(Long id, String studentEmail) {
        Application application = new Application();
        application.setId(id);
        application.setStudentEmail(studentEmail);
        return application;
    }

    private static ApplicationDocument responseDocument(
            Long id, Application application, User uploader, String fileName, String storageKey) {
        ApplicationDocument document = new ApplicationDocument();
        document.setId(id);
        document.setApplication(application);
        document.setUploadedBy(uploader);
        document.setFileName(fileName);
        document.setStorageKey(storageKey);
        return document;
    }

    private static User user(String email, String role, String faculty) {
        User user = new User();
        user.setEmail(email);
        user.setRole(role);
        user.setFaculty(faculty);
        user.setActive(true);
        return user;
    }
}
