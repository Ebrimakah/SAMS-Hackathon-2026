package com.sams.backend.model;

import jakarta.persistence.*;

@Entity
@Table(name = "organization_units", indexes = {
        @Index(name = "idx_organization_units_type_active", columnList = "type, active")
}, uniqueConstraints = {
        @UniqueConstraint(
                name = "uk_organization_units_parent_type_name",
                columnNames = {"parent_id", "type", "name"})
})
public class OrganizationUnit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrganizationUnitType type;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private OrganizationUnit parent;

    @Column(nullable = false, columnDefinition = "boolean default true")
    private boolean active = true;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public OrganizationUnitType getType() {
        return type;
    }

    public void setType(OrganizationUnitType type) {
        this.type = type;
    }

    public OrganizationUnit getParent() {
        return parent;
    }

    public void setParent(OrganizationUnit parent) {
        this.parent = parent;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    @Transient
    public OrganizationUnit getFaculty() {
        return type == OrganizationUnitType.FACULTY ? this : parent;
    }
}
