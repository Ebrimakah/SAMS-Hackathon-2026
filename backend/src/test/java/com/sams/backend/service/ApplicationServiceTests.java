package com.sams.backend.service;

import com.sams.backend.dto.ApplicationSubmissionRequest;
import com.sams.backend.dto.StatusUpdateRequest;
import com.sams.backend.model.Application;
import com.sams.backend.model.User;
import com.sams.backend.repository.ApplicationRepository;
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
    private UserService userService;
    private DocumentStorageService documentStorageService;
    private ApplicationService applicationService;

    @BeforeEach
    void setUp() {
        applicationRepository = mock(ApplicationRepository.class);
        userService = mock(UserService.class);
        documentStorageService = mock(DocumentStorageService.class);
        applicationService = new ApplicationService(
                applicationRepository, userService, documentStorageService);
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

    private static User user(String email, String role, String faculty) {
        User user = new User();
        user.setEmail(email);
        user.setRole(role);
        user.setFaculty(faculty);
        user.setActive(true);
        return user;
    }
}
