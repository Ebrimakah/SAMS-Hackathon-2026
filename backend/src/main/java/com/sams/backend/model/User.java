
package com.sams.backend.model;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonProperty;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String fullName;

    @Column(unique = true, nullable = false)
    private String email;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;

    private String role;

    private String faculty;

    private String department;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "faculty_unit_id")
    private OrganizationUnit facultyUnit;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_unit_id")
    private OrganizationUnit departmentUnit;

    @Column(name = "student_id", length = 80, unique = true)
    private String studentId;

    @Column(length = 200)
    private String programme;

    @Column(nullable = false, columnDefinition = "boolean default true")
    private boolean active = true;

    public User() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getFaculty() {
        return faculty;
    }

    public void setFaculty(String faculty) {
        this.faculty = faculty;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    public OrganizationUnit getFacultyUnit() {
        return facultyUnit;
    }

    public void setFacultyUnit(OrganizationUnit facultyUnit) {
        this.facultyUnit = facultyUnit;
        if (facultyUnit != null) {
            this.faculty = facultyUnit.getName();
        }
    }

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    public OrganizationUnit getDepartmentUnit() {
        return departmentUnit;
    }

    public void setDepartmentUnit(OrganizationUnit departmentUnit) {
        this.departmentUnit = departmentUnit;
        if (departmentUnit != null) {
            this.department = departmentUnit.getName();
        }
    }

    public String getStudentId() {
        return studentId;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }

    public String getProgramme() {
        return programme;
    }

    public void setProgramme(String programme) {
        this.programme = programme;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
