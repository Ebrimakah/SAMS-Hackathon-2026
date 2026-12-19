
package com.sams.backend.service;

import com.sams.backend.model.Application;
import com.sams.backend.repository.ApplicationRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ApplicationService {

    private final ApplicationRepository applicationRepository;

    public ApplicationService(ApplicationRepository applicationRepository) {
        this.applicationRepository = applicationRepository;
    }

    // Save a new application
    public Application createApplication(Application application) {
        application.setStatus("Submitted");
        return applicationRepository.save(application);
    }

    // Get all applications
    public List<Application> getAllApplications() {
        return applicationRepository.findAll();
    }

    // Get applications belonging to a particular faculty
    public List<Application> getApplicationsByFaculty(String faculty) {
        return applicationRepository.findByFaculty(faculty);
    }

    // Get an application by ID
    public Optional<Application> getApplicationById(Long id) {
        return applicationRepository.findById(id);
    }

    // Update application status
    public Optional<Application> updateApplicationStatus(Long id, String status) {
        return applicationRepository.findById(id).map(application -> {
            application.setStatus(status);
            return applicationRepository.save(application);
        });
    }

    // Delete an application
    public void deleteApplication(Long id) {
        applicationRepository.deleteById(id);
    }
}
