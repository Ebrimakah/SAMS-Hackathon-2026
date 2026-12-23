package com.sams.backend.controller;

import com.sams.backend.dto.ApplicationNotificationResponse;
import com.sams.backend.service.ApplicationNotificationService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class ApplicationNotificationController {

    private final ApplicationNotificationService notificationService;

    public ApplicationNotificationController(
            ApplicationNotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<ApplicationNotificationResponse> getNotifications(
            @AuthenticationPrincipal Jwt jwt) {
        return notificationService.getForUser(jwt.getSubject());
    }

    @PatchMapping("/{id}/read")
    public ApplicationNotificationResponse markRead(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {
        return notificationService.markRead(id, jwt.getSubject());
    }
}
