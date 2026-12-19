package com.sams.backend.security;

import java.util.Locale;
import java.util.Map;

public enum UserRole {
    STUDENT,
    FACULTY_STAFF,
    ADMINISTRATOR,
    SUPER_ADMIN;

    private static final Map<String, UserRole> ALIASES = Map.of(
            "FACULTY", FACULTY_STAFF,
            "ADMIN", ADMINISTRATOR,
            "SUPERADMIN", SUPER_ADMIN,
            "SUPER_ADMINISTRATOR", SUPER_ADMIN
    );

    public static UserRole from(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("A user role is required.");
        }

        String normalized = value.trim()
                .toUpperCase(Locale.ROOT)
                .replace('-', '_')
                .replace(' ', '_');

        UserRole alias = ALIASES.get(normalized);
        return alias == null ? UserRole.valueOf(normalized) : alias;
    }

    public boolean isStaff() {
        return this == FACULTY_STAFF || this == ADMINISTRATOR || this == SUPER_ADMIN;
    }
}
