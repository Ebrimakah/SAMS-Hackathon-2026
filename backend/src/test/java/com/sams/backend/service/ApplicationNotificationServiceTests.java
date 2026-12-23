package com.sams.backend.service;

import com.sams.backend.model.Application;
import com.sams.backend.model.ApplicationNotification;
import com.sams.backend.model.User;
import com.sams.backend.repository.ApplicationNotificationRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class ApplicationNotificationServiceTests {

    @Test
    void notificationCanOnlyBeMarkedReadByItsRecipient() {
        User user = new User();
        user.setId(11L);
        user.setEmail("student@bsu.edu");
        user.setActive(true);

        ApplicationNotificationRepository notifications =
                mock(ApplicationNotificationRepository.class);
        UserService users = mock(UserService.class);
        when(users.requireActiveUser(user.getEmail())).thenReturn(user);
        when(notifications.findByIdAndRecipient_Id(3L, user.getId()))
                .thenReturn(Optional.empty());

        ApplicationNotificationService service =
                new ApplicationNotificationService(notifications, users);
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.markRead(3L, user.getEmail()));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(notifications, never()).save(any());
    }

    @Test
    void listingNotificationsIsScopedToTheAuthenticatedUser() {
        User user = new User();
        user.setId(12L);
        user.setEmail("student@bsu.edu");
        user.setActive(true);
        Application application = new Application();
        application.setId(8L);
        application.setApplicationNumber("SAMS-2026-000008");
        ApplicationNotification notification = new ApplicationNotification();
        notification.setId(9L);
        notification.setRecipient(user);
        notification.setApplication(application);
        notification.setMessage("Your request was updated.");

        ApplicationNotificationRepository notifications =
                mock(ApplicationNotificationRepository.class);
        UserService users = mock(UserService.class);
        when(users.requireActiveUser(user.getEmail())).thenReturn(user);
        when(notifications.findByRecipient_IdOrderByCreatedAtDesc(user.getId()))
                .thenReturn(java.util.List.of(notification));

        var result = new ApplicationNotificationService(notifications, users)
                .getForUser(user.getEmail());

        assertEquals(1, result.size());
        assertEquals(8L, result.get(0).applicationId());
        assertEquals("SAMS-2026-000008", result.get(0).applicationNumber());
        verify(notifications).findByRecipient_IdOrderByCreatedAtDesc(user.getId());
    }
}
