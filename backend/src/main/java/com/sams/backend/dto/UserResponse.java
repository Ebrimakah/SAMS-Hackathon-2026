package com.sams.backend.dto;

import com.sams.backend.model.User;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        String role,
        String faculty,
        String department,
        boolean active) {

    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getFaculty(),
                user.getDepartment(),
                user.isActive()
        );
    }
}
