package com.sams.backend.service;

import com.sams.backend.model.Application;
import com.sams.backend.repository.ApplicationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class LegacyApplicationMigrationService {

    private final ApplicationRepository applicationRepository;

    public LegacyApplicationMigrationService(ApplicationRepository applicationRepository) {
        this.applicationRepository = applicationRepository;
    }

    @Transactional
    public void migrate() {
        List<Application> changed = new ArrayList<>();

        for (Application application : applicationRepository.findByStatusIn(
                List.of("Approved", "Rejected", "Forwarded"))) {
            switch (application.getStatus()) {
                case "Approved" -> application.setStatus(ApplicationService.COMPLETED);
                case "Rejected" -> {
                    application.setStatus(ApplicationService.SUBMITTED);
                    String reviewNote =
                            "This request was marked rejected under the previous workflow and has been returned for staff review.";
                    String previousFeedback = application.getFeedback();
                    application.setFeedback(previousFeedback == null || previousFeedback.isBlank()
                            ? reviewNote
                            : previousFeedback + "\n\n" + reviewNote);
                }
                case "Forwarded" -> {
                    application.setStatus(ApplicationService.FORWARDED_TO_ADMINISTRATION);
                    application.setForwardedToAdministration(true);
                }
                default -> {
                }
            }
            changed.add(application);
        }

        if (!changed.isEmpty()) applicationRepository.saveAll(changed);
    }
}
