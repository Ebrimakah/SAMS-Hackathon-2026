package com.sams.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record OrganizationUnitRequest(
        @NotBlank @Size(max = 200) String name,
        @NotBlank String type,
        Long facultyId) {
}
