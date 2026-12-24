package com.sams.backend.service;

import com.sams.backend.dto.OrganizationUnitRequest;
import com.sams.backend.model.OrganizationUnit;
import com.sams.backend.model.OrganizationUnitType;
import com.sams.backend.repository.OrganizationUnitRepository;
import com.sams.backend.security.FacultyCatalog;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
public class OrganizationUnitService {

    private final OrganizationUnitRepository organizationUnitRepository;

    public OrganizationUnitService(OrganizationUnitRepository organizationUnitRepository) {
        this.organizationUnitRepository = organizationUnitRepository;
    }

    @Transactional
    public int ensureFacultyCatalog() {
        List<OrganizationUnit> existingFaculties =
                organizationUnitRepository.findAllByType(OrganizationUnitType.FACULTY);
        int changed = 0;

        for (String facultyName : FacultyCatalog.NAMES) {
            OrganizationUnit existing = existingFaculties.stream()
                    .filter(faculty -> faculty.getName().equalsIgnoreCase(facultyName))
                    .findFirst()
                    .orElse(null);

            if (existing == null) {
                OrganizationUnit faculty = new OrganizationUnit();
                faculty.setName(facultyName);
                faculty.setType(OrganizationUnitType.FACULTY);
                faculty.setActive(true);
                existingFaculties.add(organizationUnitRepository.save(faculty));
                changed++;
            } else if (!existing.isActive()) {
                existing.setActive(true);
                organizationUnitRepository.save(existing);
                changed++;
            }
        }

        return changed;
    }

    @Transactional(readOnly = true)
    public List<OrganizationUnit> getUnits(String type, boolean includeInactive) {
        if (includeInactive) {
            return organizationUnitRepository.findAllByOrderByTypeAscNameAsc();
        }
        if (type == null || type.isBlank()) {
            return organizationUnitRepository.findByActiveTrueOrderByTypeAscNameAsc();
        }
        return organizationUnitRepository.findByTypeAndActiveTrueOrderByNameAsc(parseType(type));
    }

    @Transactional
    public OrganizationUnit create(OrganizationUnitRequest request) {
        OrganizationUnitType type = parseType(request.type());
        if (type == OrganizationUnitType.FACULTY) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Faculties are managed by the system catalog.");
        }
        requireFacultyForDepartment(type, request.facultyId());

        OrganizationUnit unit = new OrganizationUnit();
        apply(unit, request, type);
        unit.setActive(true);
        return organizationUnitRepository.save(unit);
    }

    @Transactional
    public OrganizationUnit update(Long id, OrganizationUnitRequest request) {
        OrganizationUnit unit = findUnit(id);
        if (unit.getType() == OrganizationUnitType.FACULTY) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Faculty catalog entries cannot be edited here.");
        }
        OrganizationUnitType type = parseType(request.type());
        if (type == OrganizationUnitType.FACULTY) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Faculties are managed by the system catalog.");
        }
        requireFacultyForDepartment(type, request.facultyId());
        apply(unit, request, type);
        return organizationUnitRepository.save(unit);
    }

    @Transactional
    public OrganizationUnit setActive(Long id, boolean active) {
        OrganizationUnit unit = findUnit(id);
        if (!active && unit.getType() == OrganizationUnitType.FACULTY) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Faculty catalog entries cannot be deactivated.");
        }
        if (!active && organizationUnitRepository.existsByParent_Id(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "A unit with child departments or offices cannot be deactivated.");
        }
        unit.setActive(active);
        return organizationUnitRepository.save(unit);
    }

    @Transactional(readOnly = true)
    public OrganizationUnit requireActiveUnit(Long id) {
        return organizationUnitRepository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Select an active organization unit."));
    }

    private void apply(
            OrganizationUnit unit, OrganizationUnitRequest request, OrganizationUnitType type) {
        unit.setName(request.name().trim());
        unit.setType(type);

        if (request.facultyId() == null) {
            unit.setParent(null);
            return;
        }

        OrganizationUnit parent = organizationUnitRepository.findByIdAndActiveTrue(request.facultyId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Select an active faculty."));
        if (parent.getType() != OrganizationUnitType.FACULTY) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Departments and offices can only belong to a faculty.");
        }
        unit.setParent(parent);
    }

    private static void requireFacultyForDepartment(
            OrganizationUnitType type, Long facultyId) {
        if (type == OrganizationUnitType.DEPARTMENT && facultyId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Departments must belong to a faculty.");
        }
    }

    private OrganizationUnit findUnit(Long id) {
        return organizationUnitRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Organization unit not found."));
    }

    private static OrganizationUnitType parseType(String type) {
        try {
            return OrganizationUnitType.valueOf(type.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException | NullPointerException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Choose a valid organization unit type.");
        }
    }
}
