package com.sams.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record StudentProfileUpdateRequest(
        @NotBlank @Size(max = 120) String fullName,
        @Size(max = 200) String programme) {
}
