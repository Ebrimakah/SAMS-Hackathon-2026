
package com.sams.backend.controller;

import com.sams.backend.repository.ApplicationRepository;
import com.sams.backend.repository.UserRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {

    private final UserRepository userRepository;
    private final ApplicationRepository applicationRepository;

    public HealthController(
            UserRepository userRepository,
            ApplicationRepository applicationRepository) {
        this.userRepository = userRepository;
        this.applicationRepository = applicationRepository;
    }

    @GetMapping("/api/health")
    public String healthCheck() {
        userRepository.count();
        applicationRepository.count();
        return "S.A.M.S. Backend is running successfully!";
    }
}