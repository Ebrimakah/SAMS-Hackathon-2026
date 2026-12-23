package com.sams.backend.repository;

import com.sams.backend.model.ApplicationDocument;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ApplicationDocumentRepository extends JpaRepository<ApplicationDocument, Long> {

    @EntityGraph(attributePaths = "uploadedBy")
    List<ApplicationDocument> findByApplication_IdOrderByUploadedAtDesc(Long applicationId);
}
