package com.sams.backend.service;

import com.sams.backend.dto.AdditionalInformationRequest;
import com.sams.backend.dto.ApplicationDocumentResponse;
import com.sams.backend.dto.ApplicationSubmissionRequest;
import com.sams.backend.dto.StatusUpdateRequest;
import com.sams.backend.model.Application;
import com.sams.backend.model.ApplicationDocument;
import com.sams.backend.model.OrganizationUnit;
import com.sams.backend.model.OrganizationUnitType;
import com.sams.backend.model.User;
import com.sams.backend.repository.ApplicationDocumentRepository;
import com.sams.backend.repository.OrganizationUnitRepository;
import com.sams.backend.repository.ApplicationRepository;
import com.sams.backend.security.FacultyCatalog;
import com.sams.backend.security.UserRole;
import com.sams.backend.service.DocumentStorageService.StoredDocument;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.Year;
import java.util.List;
import java.util.Set;

@Service
public class ApplicationService {

    private static final System.Logger LOGGER =
            System.getLogger(ApplicationService.class.getName());
    public static final String SUBMITTED = "Submitted";
    public static final String UNDER_REVIEW = "Under Review";
    public static final String PROCESSING = "Processing";
    public static final String AWAITING_STUDENT_INFORMATION = "Awaiting Student Information";
    public static final String FORWARDED_TO_ADMINISTRATION = "Forwarded to Administration";
    public static final String COMPLETED = "Completed";

    private static final Set<String> FACULTIES = Set.copyOf(FacultyCatalog.NAMES);

    private static final Set<String> FACULTY_STATUSES = Set.of(
            UNDER_REVIEW, PROCESSING, AWAITING_STUDENT_INFORMATION,
            FORWARDED_TO_ADMINISTRATION, COMPLETED
    );
    private static final Set<String> ADMIN_STATUSES = Set.of(
            PROCESSING, AWAITING_STUDENT_INFORMATION, COMPLETED
    );

    private final ApplicationRepository applicationRepository;
    private final ApplicationDocumentRepository applicationDocumentRepository;
    private final OrganizationUnitRepository organizationUnitRepository;
    private final ApplicationNotificationService notificationService;
    private final UserService userService;
    private final DocumentStorageService documentStorageService;

    public ApplicationService(
            ApplicationRepository applicationRepository,
            ApplicationDocumentRepository applicationDocumentRepository,
            OrganizationUnitRepository organizationUnitRepository,
            ApplicationNotificationService notificationService,
            UserService userService,
            DocumentStorageService documentStorageService) {
        this.applicationRepository = applicationRepository;
        this.applicationDocumentRepository = applicationDocumentRepository;
        this.organizationUnitRepository = organizationUnitRepository;
        this.notificationService = notificationService;
        this.userService = userService;
        this.documentStorageService = documentStorageService;
    }

    @Transactional
    public Application createApplication(ApplicationSubmissionRequest request, String actorEmail) {
        User actor = requireRole(actorEmail, UserRole.STUDENT);
        String faculty = canonicalFaculty(request.getFaculty());

        Application application = new Application();
        application.setStudent(actor);
        application.setStudentName(actor.getFullName());
        application.setStudentEmail(actor.getEmail());
        application.setApplicationType(request.getApplicationType().trim());
        application.setFaculty(faculty);
        OrganizationUnit facultyUnit = organizationUnitRepository
                .findByNameIgnoreCaseAndType(faculty, OrganizationUnitType.FACULTY)
                .filter(unit -> unit.isActive())
                .orElse(null);
        if (facultyUnit != null) {
            application.setFacultyUnit(facultyUnit);
            application.setCurrentDepartment(facultyUnit);
        }
        application.setSubject(request.getSubject().trim());
        application.setDescription(request.getDescription().trim());
        application.setStatus(SUBMITTED);

        StoredDocument stored = null;
        try {
            application = applicationRepository.save(application);
            application.setApplicationNumber(
                    "SAMS-" + Year.now().getValue() + "-" +
                            String.format("%06d", application.getId()));

            MultipartFile supportingDocument = request.getSupportingDocument();
            if (supportingDocument != null && !supportingDocument.isEmpty()) {
                stored = documentStorageService.store(supportingDocument);
                scheduleDeleteOnRollback(stored.key());
                application.setSupportingDocumentKey(stored.key());
                application.setSupportingDocumentName(stored.originalName());
            }

            Application saved = applicationRepository.save(application);
            notificationService.notifyStudent(
                    saved, "Your application " + saved.getApplicationNumber() + " was submitted.");
            return saved;
        } catch (RuntimeException exception) {
            if (stored != null) {
                deleteStoredFile(stored.key());
            }
            throw exception;
        }
    }

    @Transactional(readOnly = true)
    public List<Application> getApplicationsFor(String actorEmail) {
        User actor = userService.requireActiveUser(actorEmail);
        return switch (roleOf(actor)) {
            case STUDENT -> applicationRepository
                    .findByStudentEmailIgnoreCaseOrderBySubmissionDateDesc(actor.getEmail());
            case FACULTY_STAFF -> {
                requireFaculty(actor);
                yield applicationRepository
                        .findByFacultyIgnoreCaseOrderBySubmissionDateDesc(actor.getFaculty());
            }
            case ADMINISTRATOR -> applicationRepository
                    .findByForwardedToAdministrationTrueOrderBySubmissionDateDesc();
            case SUPER_ADMIN -> applicationRepository.findAllByOrderBySubmissionDateDesc();
        };
    }

    @Transactional(readOnly = true)
    public List<Application> getApplicationsByFaculty(String faculty, String actorEmail) {
        User actor = requireRole(actorEmail, UserRole.FACULTY_STAFF);
        requireFaculty(actor);
        if (!actor.getFaculty().equalsIgnoreCase(faculty)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You cannot access another faculty's requests.");
        }
        return applicationRepository
                .findByFacultyIgnoreCaseOrderBySubmissionDateDesc(actor.getFaculty());
    }

    @Transactional(readOnly = true)
    public Application getAccessibleApplication(Long id, String actorEmail) {
        User actor = userService.requireActiveUser(actorEmail);
        Application application = findApplication(id);
        assertCanAccess(application, actor);
        return application;
    }

    @Transactional
    public Application updateStatus(Long id, StatusUpdateRequest request, String actorEmail) {
        User actor = userService.requireActiveUser(actorEmail);
        UserRole role = roleOf(actor);
        Application application = findApplication(id);
        String nextStatus = normalizeStatus(request.getStatus());

        if (role == UserRole.FACULTY_STAFF) {
            requireFaculty(actor);
            assertFacultyOwns(application, actor);
            if (application.isForwardedToAdministration()) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Forwarded requests are managed by Administration.");
            }
            if (!FACULTY_STATUSES.contains(nextStatus)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Invalid faculty workflow status.");
            }
            validateTransition(application.getStatus(), nextStatus, false);
            application.setAssignedStaffEmail(actor.getEmail());
        } else if (role == UserRole.ADMINISTRATOR) {
            if (!application.isForwardedToAdministration()) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Administrators can only process forwarded requests.");
            }
            if (!ADMIN_STATUSES.contains(nextStatus)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Invalid administrator workflow status.");
            }
            validateTransition(application.getStatus(), nextStatus, true);
            application.setAssignedAdministratorEmail(actor.getEmail());
        } else {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Staff permissions are required.");
        }

        if (COMPLETED.equals(nextStatus) && isBlank(request.getFeedback())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Provide feedback to the student before completing the request.");
        }
        if (AWAITING_STUDENT_INFORMATION.equals(nextStatus)) {
            if (isBlank(request.getFeedback())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Explain what information the student needs to provide.");
            }
            application.setStatusBeforeAwaitingInformation(application.getStatus());
        }
        if (FORWARDED_TO_ADMINISTRATION.equals(nextStatus)) {
            if (isBlank(request.getForwardingReason())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "A forwarding explanation is required.");
            }
            application.setForwardingReason(request.getForwardingReason().trim());
            application.setForwardedToAdministration(true);
        }
        if (request.getFeedback() != null) {
            application.setFeedback(request.getFeedback().trim());
        }

        String previousStatus = application.getStatus();
        application.setStatus(nextStatus);
        Application saved = applicationRepository.save(application);
        if (!previousStatus.equals(nextStatus)) {
            notificationService.notifyStudent(
                    saved, "Your application status changed to " + nextStatus + ".");
        }
        return saved;
    }

    @Transactional
    public Application forwardToAdministration(Long id, String actorEmail) {
        User actor = requireRole(actorEmail, UserRole.FACULTY_STAFF);
        requireFaculty(actor);
        Application application = findApplication(id);
        assertFacultyOwns(application, actor);
        if (application.isForwardedToAdministration()
                || !(UNDER_REVIEW.equals(application.getStatus())
                || PROCESSING.equals(application.getStatus()))) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Only an in-review request can be forwarded.");
        }

        application.setForwardingReason("Forwarded to Administration for central processing.");
        application.setForwardedToAdministration(true);
        application.setAssignedStaffEmail(actor.getEmail());
        application.setStatus(FORWARDED_TO_ADMINISTRATION);
        Application saved = applicationRepository.save(application);
        notificationService.notifyStudent(
                saved, "Your application was forwarded to Administration.");
        return saved;
    }

    @Transactional
    public Application submitAdditionalInformation(
            Long id, AdditionalInformationRequest request, String actorEmail) {
        User actor = requireRole(actorEmail, UserRole.STUDENT);
        Application application = findApplication(id);
        assertStudentOwns(application, actor);
        if (!AWAITING_STUDENT_INFORMATION.equals(application.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "This request is not waiting for student information.");
        }

        application.setStudentAdditionalInformation(request.getInformation().trim());
        String previousStatus = application.getStatusBeforeAwaitingInformation();
        application.setStatus(isBlank(previousStatus) ? SUBMITTED : previousStatus);
        application.setStatusBeforeAwaitingInformation(null);
        return applicationRepository.save(application);
    }

    @Transactional
    public Application uploadCompletedDocument(Long id, MultipartFile file, String actorEmail) {
        User actor = userService.requireActiveUser(actorEmail);
        Application application = findApplication(id);
        assertCanProcess(application, actor);
        if (!isDocumentUploadAllowed(application, actor)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The request must be in review or processing before its document is uploaded.");
        }

        StoredDocument stored = documentStorageService.store(file);
        if (stored == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Choose a completed document to upload.");
        }
        scheduleDeleteOnRollback(stored.key());

        String previousKey = application.getCompletedDocumentKey();
        application.setCompletedDocumentKey(stored.key());
        application.setCompletedDocumentName(stored.originalName());
        if (previousKey != null) {
            scheduleDeleteAfterCommit(previousKey);
        }
        try {
            Application saved = applicationRepository.save(application);
            notificationService.notifyStudent(
                    saved, "A document is available for your application.");
            return saved;
        } catch (RuntimeException exception) {
            deleteStoredFile(stored.key());
            throw exception;
        }
    }

    @Transactional
    public ApplicationDocumentResponse uploadResponseDocument(
            Long id, MultipartFile file, String actorEmail) {
        User actor = userService.requireActiveUser(actorEmail);
        Application application = findApplication(id);
        assertCanProcess(application, actor);
        if (!isDocumentUploadAllowed(application, actor)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The request must be in review or processing before a document is uploaded.");
        }

        StoredDocument stored = documentStorageService.store(file);
        if (stored == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Choose a document to upload.");
        }
        scheduleDeleteOnRollback(stored.key());

        ApplicationDocument document = new ApplicationDocument();
        document.setApplication(application);
        document.setUploadedBy(actor);
        document.setStorageKey(stored.key());
        document.setFileName(stored.originalName());

        try {
            ApplicationDocument saved = applicationDocumentRepository.save(document);
            notificationService.notifyStudent(
                    application, "A document is available for your application.");
            return ApplicationDocumentResponse.from(saved);
        } catch (RuntimeException exception) {
            deleteStoredFile(stored.key());
            throw exception;
        }
    }

    @Transactional(readOnly = true)
    public List<ApplicationDocumentResponse> getResponseDocuments(
            Long id, String actorEmail) {
        User actor = userService.requireActiveUser(actorEmail);
        Application application = findApplication(id);
        assertCanAccess(application, actor);
        return applicationDocumentRepository
                .findByApplication_IdOrderByUploadedAtDesc(id)
                .stream()
                .map(ApplicationDocumentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public DocumentDownload downloadResponseDocument(
            Long id, Long documentId, String actorEmail) {
        User actor = userService.requireActiveUser(actorEmail);
        Application application = findApplication(id);
        assertCanAccess(application, actor);

        ApplicationDocument document = applicationDocumentRepository.findById(documentId)
                .filter(candidate -> candidate.getApplication().getId().equals(application.getId()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Document not found."));
        Resource resource = documentStorageService.load(document.getStorageKey());
        return new DocumentDownload(
                resource,
                document.getFileName(),
                documentStorageService.mediaTypeFor(document.getStorageKey()));
    }

    private void scheduleDeleteOnRollback(String key) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) {
                    deleteStoredFile(key);
                }
            }
        });
    }

    private void scheduleDeleteAfterCommit(String key) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                deleteStoredFile(key);
            }
        });
    }

    private void deleteStoredFile(String key) {
        try {
            documentStorageService.delete(key);
        } catch (RuntimeException exception) {
            LOGGER.log(
                    System.Logger.Level.WARNING,
                    "Unable to clean up an application document.",
                    exception);
        }
    }

    @Transactional(readOnly = true)
    public DocumentDownload downloadDocument(Long id, String kind, String actorEmail) {
        User actor = userService.requireActiveUser(actorEmail);
        Application application = findApplication(id);
        assertCanAccess(application, actor);

        String key;
        String name;
        if ("supporting".equals(kind)) {
            key = application.getSupportingDocumentKey();
            name = application.getSupportingDocumentName();
        } else if ("completed".equals(kind)) {
            if (roleOf(actor) == UserRole.STUDENT
                    && !COMPLETED.equals(application.getStatus())) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found.");
            }
            key = application.getCompletedDocumentKey();
            name = application.getCompletedDocumentName();
        } else {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found.");
        }

        if (isBlank(key) || isBlank(name)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found.");
        }
        Resource resource = documentStorageService.load(key);
        return new DocumentDownload(
                resource, name, documentStorageService.mediaTypeFor(key));
    }

    private User requireRole(String email, UserRole expected) {
        User user = userService.requireActiveUser(email);
        if (roleOf(user) != expected) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "This account does not have permission.");
        }
        return user;
    }

    private static UserRole roleOf(User user) {
        try {
            return UserRole.from(user.getRole());
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "This account has an unsupported role.");
        }
    }

    private static String canonicalFaculty(String faculty) {
        if (isBlank(faculty)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select your faculty.");
        }
        return FACULTIES.stream()
                .filter(knownFaculty -> knownFaculty.equalsIgnoreCase(faculty.trim()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Select a faculty from the Baku State University faculty list."));
    }

    private static void requireFaculty(User user) {
        if (isBlank(user.getFaculty())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "A faculty must be assigned to this staff account.");
        }
    }

    private static void assertCanAccess(Application application, User actor) {
        switch (roleOf(actor)) {
            case STUDENT -> assertStudentOwns(application, actor);
            case FACULTY_STAFF -> assertFacultyOwns(application, actor);
            case ADMINISTRATOR -> {
                if (!application.isForwardedToAdministration()) {
                    throw new ResponseStatusException(
                            HttpStatus.FORBIDDEN, "This request was not forwarded to Administration.");
                }
            }
            case SUPER_ADMIN -> {
            }
        }
    }

    private static void assertCanProcess(Application application, User actor) {
        UserRole role = roleOf(actor);
        if (role == UserRole.FACULTY_STAFF) {
            assertFacultyOwns(application, actor);
            if (application.isForwardedToAdministration()) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "This request has been forwarded to Administration.");
            }
            return;
        }
        if (role == UserRole.ADMINISTRATOR && application.isForwardedToAdministration()) {
            return;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Staff permissions are required.");
    }

    private static boolean isDocumentUploadAllowed(Application application, User actor) {
        Set<String> uploadableStatuses = roleOf(actor) == UserRole.FACULTY_STAFF
                ? Set.of(UNDER_REVIEW, PROCESSING)
                : Set.of(FORWARDED_TO_ADMINISTRATION, PROCESSING);
        return uploadableStatuses.contains(application.getStatus());
    }

    private static void assertStudentOwns(Application application, User actor) {
        if (application.getStudentEmail() == null
                || !application.getStudentEmail().equalsIgnoreCase(actor.getEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You cannot access another student's request.");
        }
    }

    private static void assertFacultyOwns(Application application, User actor) {
        requireFaculty(actor);
        if (application.getFaculty() == null
                || !application.getFaculty().equalsIgnoreCase(actor.getFaculty())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You cannot access another faculty's request.");
        }
    }

    private Application findApplication(Long id) {
        return applicationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Application not found."));
    }

    private static void validateTransition(String current, String next, boolean administrator) {
        if (current.equals(next)) {
            return;
        }
        Set<String> allowedNext = switch (current) {
            case SUBMITTED, "Pending" -> administrator
                    ? Set.of()
                    : Set.of(UNDER_REVIEW, AWAITING_STUDENT_INFORMATION);
            case UNDER_REVIEW -> administrator
                    ? Set.of(PROCESSING, AWAITING_STUDENT_INFORMATION, COMPLETED)
                    : Set.of(PROCESSING, AWAITING_STUDENT_INFORMATION,
                            FORWARDED_TO_ADMINISTRATION, COMPLETED);
            case PROCESSING -> administrator
                    ? Set.of(AWAITING_STUDENT_INFORMATION, COMPLETED)
                    : Set.of(AWAITING_STUDENT_INFORMATION,
                            FORWARDED_TO_ADMINISTRATION, COMPLETED);
            case FORWARDED_TO_ADMINISTRATION -> administrator
                    ? Set.of(PROCESSING, AWAITING_STUDENT_INFORMATION, COMPLETED)
                    : Set.of();
            case AWAITING_STUDENT_INFORMATION, COMPLETED -> Set.of();
            default -> Set.of(UNDER_REVIEW);
        };
        if (!allowedNext.contains(next)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "The request cannot move from " + current + " to " + next + ".");
        }
    }

    private static String normalizeStatus(String status) {
        String normalized = status == null ? "" : status.trim();
        if (normalized.equalsIgnoreCase("Forwarded")) return FORWARDED_TO_ADMINISTRATION;
        if (normalized.equalsIgnoreCase(COMPLETED)) return COMPLETED;
        if (normalized.equalsIgnoreCase(SUBMITTED)) return SUBMITTED;
        if (normalized.equalsIgnoreCase(UNDER_REVIEW)) return UNDER_REVIEW;
        if (normalized.equalsIgnoreCase(PROCESSING)) return PROCESSING;
        if (normalized.equalsIgnoreCase(AWAITING_STUDENT_INFORMATION)) {
            return AWAITING_STUDENT_INFORMATION;
        }
        return normalized;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    public record DocumentDownload(Resource resource, String filename, String mediaType) {
    }
}
