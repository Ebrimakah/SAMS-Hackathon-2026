package com.sams.backend.service;

import com.sams.backend.dto.OrganizationUnitRequest;
import com.sams.backend.model.OrganizationUnit;
import com.sams.backend.model.OrganizationUnitType;
import com.sams.backend.repository.OrganizationUnitRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class OrganizationUnitServiceTests {

    private OrganizationUnitRepository repository;
    private OrganizationUnitService service;

    @BeforeEach
    void setUp() {
        repository = mock(OrganizationUnitRepository.class);
        service = new OrganizationUnitService(repository);
        when(repository.save(any(OrganizationUnit.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void departmentsMustBelongToAnActiveFaculty() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.create(new OrganizationUnitRequest(
                        "Computer Science", "DEPARTMENT", null)));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(repository);
    }

    @Test
    void departmentCannotUseAnotherDepartmentAsItsFaculty() {
        OrganizationUnit parent = new OrganizationUnit();
        parent.setId(8L);
        parent.setType(OrganizationUnitType.OFFICE);
        when(repository.findByIdAndActiveTrue(8L)).thenReturn(Optional.of(parent));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.create(new OrganizationUnitRequest(
                        "Computer Science", "DEPARTMENT", 8L)));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(repository, never()).save(any());
    }

    @Test
    void createsDepartmentLinkedToItsFaculty() {
        OrganizationUnit faculty = new OrganizationUnit();
        faculty.setId(3L);
        faculty.setName("Faculty of Physics");
        faculty.setType(OrganizationUnitType.FACULTY);
        when(repository.findByIdAndActiveTrue(3L)).thenReturn(Optional.of(faculty));

        OrganizationUnit created = service.create(new OrganizationUnitRequest(
                "Physics Department", "DEPARTMENT", 3L));

        assertEquals("Physics Department", created.getName());
        assertEquals(OrganizationUnitType.DEPARTMENT, created.getType());
        assertSame(faculty, created.getParent());
        assertTrue(created.isActive());
    }

    @Test
    void cannotDeactivateFacultyCatalogEntries() {
        OrganizationUnit faculty = new OrganizationUnit();
        faculty.setId(4L);
        faculty.setType(OrganizationUnitType.FACULTY);
        when(repository.findById(4L)).thenReturn(Optional.of(faculty));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.setActive(4L, false));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(repository, never()).save(any());
    }
}
