package com.sams.backend.dto;

import com.sams.backend.model.User;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        String role,
        String faculty,
        String department,
        String studentId,
        String programme,
        Long facultyUnitId,
        Long departmentUnitId,
        boolean active) {

    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getFaculty(),
                user.getDepartment(),
                user.getStudentId(),
                user.getProgramme(),
                user.getFacultyUnit() == null ? null : user.getFacultyUnit().getId(),
                user.getDepartmentUnit() == null ? null : user.getDepartmentUnit().getId(),
                user.isActive()
        );
    }
}
