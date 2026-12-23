package com.sams.backend.dto;

import com.sams.backend.model.OrganizationUnit;

public record OrganizationUnitResponse(
        Long id,
        String name,
        String type,
        Long facultyId,
        String facultyName,
        boolean active) {

    public static OrganizationUnitResponse from(OrganizationUnit unit) {
        OrganizationUnit faculty = unit.getFaculty();
        return new OrganizationUnitResponse(
                unit.getId(),
                unit.getName(),
                unit.getType().name(),
                faculty == null || faculty == unit ? null : faculty.getId(),
                faculty == null ? null : faculty.getName(),
                unit.isActive());
    }
}
