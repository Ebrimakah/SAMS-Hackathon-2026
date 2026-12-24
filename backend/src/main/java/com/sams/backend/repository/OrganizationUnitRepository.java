package com.sams.backend.repository;

import com.sams.backend.model.OrganizationUnit;
import com.sams.backend.model.OrganizationUnitType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrganizationUnitRepository extends JpaRepository<OrganizationUnit, Long> {

    Optional<OrganizationUnit> findByNameIgnoreCaseAndType(
            String name, OrganizationUnitType type);

    List<OrganizationUnit> findAllByType(OrganizationUnitType type);

    Optional<OrganizationUnit> findByNameIgnoreCaseAndTypeAndParent_Id(
            String name, OrganizationUnitType type, Long parentId);

    Optional<OrganizationUnit> findByIdAndActiveTrue(Long id);

    boolean existsByNameIgnoreCaseAndTypeAndParent_Id(
            String name, OrganizationUnitType type, Long parentId);

    @EntityGraph(attributePaths = "parent")
    List<OrganizationUnit> findByActiveTrueOrderByTypeAscNameAsc();

    @EntityGraph(attributePaths = "parent")
    List<OrganizationUnit> findAllByOrderByTypeAscNameAsc();

    @EntityGraph(attributePaths = "parent")
    List<OrganizationUnit> findByTypeAndActiveTrueOrderByNameAsc(OrganizationUnitType type);

    boolean existsByParent_Id(Long parentId);
}
