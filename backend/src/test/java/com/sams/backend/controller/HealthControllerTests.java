package com.sams.backend.controller;

import com.sams.backend.repository.ApplicationRepository;
import com.sams.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class HealthControllerTests {

    @Test
    void healthCheckVerifiesDatabaseAndRequiredTables() {
        UserRepository userRepository = mock(UserRepository.class);
        ApplicationRepository applicationRepository = mock(ApplicationRepository.class);
        HealthController controller = new HealthController(userRepository, applicationRepository);

        assertEquals("S.A.M.S. Backend is running successfully!", controller.healthCheck());

        verify(userRepository).count();
        verify(applicationRepository).count();
    }
}
