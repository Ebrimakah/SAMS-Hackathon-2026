package com.sams.backend.dto;

import com.sams.backend.model.ApplicationNotification;

import java.time.LocalDateTime;

public record ApplicationNotificationResponse(
        Long id,
        Long applicationId,
        String applicationNumber,
        String message,
        LocalDateTime createdAt,
        LocalDateTime readAt) {

    public static ApplicationNotificationResponse from(ApplicationNotification notification) {
        return new ApplicationNotificationResponse(
                notification.getId(),
                notification.getApplication().getId(),
                notification.getApplication().getApplicationNumber(),
                notification.getMessage(),
                notification.getCreatedAt(),
                notification.getReadAt());
    }
}
