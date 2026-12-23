package com.sams.backend.service;

import com.sams.backend.dto.ApplicationNotificationResponse;
import com.sams.backend.model.Application;
import com.sams.backend.model.ApplicationNotification;
import com.sams.backend.model.User;
import com.sams.backend.repository.ApplicationNotificationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ApplicationNotificationService {

    private final ApplicationNotificationRepository notificationRepository;
    private final UserService userService;

    public ApplicationNotificationService(
            ApplicationNotificationRepository notificationRepository,
            UserService userService) {
        this.notificationRepository = notificationRepository;
        this.userService = userService;
    }

    @Transactional(readOnly = true)
    public List<ApplicationNotificationResponse> getForUser(String actorEmail) {
        User user = userService.requireActiveUser(actorEmail);
        return notificationRepository.findByRecipient_IdOrderByCreatedAtDesc(user.getId())
                .stream().map(ApplicationNotificationResponse::from).toList();
    }

    @Transactional
    public ApplicationNotificationResponse markRead(Long id, String actorEmail) {
        User user = userService.requireActiveUser(actorEmail);
        ApplicationNotification notification = notificationRepository
                .findByIdAndRecipient_Id(id, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Notification not found."));
        if (notification.getReadAt() == null) {
            notification.setReadAt(LocalDateTime.now());
        }
        return ApplicationNotificationResponse.from(notificationRepository.save(notification));
    }

    @Transactional
    public void notifyStudent(Application application, String message) {
        if (application.getStudent() == null) {
            return;
        }
        ApplicationNotification notification = new ApplicationNotification();
        notification.setRecipient(application.getStudent());
        notification.setApplication(application);
        notification.setMessage(message);
        notificationRepository.save(notification);
    }
}
