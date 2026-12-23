package com.sams.backend.dto;

import com.sams.backend.model.ApplicationDocument;

import java.time.LocalDateTime;

public record ApplicationDocumentResponse(
        Long id,
        String fileName,
        String uploadedBy,
        LocalDateTime uploadedAt) {

    public static ApplicationDocumentResponse from(ApplicationDocument document) {
        return new ApplicationDocumentResponse(
                document.getId(),
                document.getFileName(),
                document.getUploadedBy().getFullName(),
                document.getUploadedAt());
    }
}
