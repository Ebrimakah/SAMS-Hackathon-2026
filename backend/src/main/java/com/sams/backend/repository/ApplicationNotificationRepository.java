package com.sams.backend.repository;

import com.sams.backend.model.ApplicationNotification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ApplicationNotificationRepository
        extends JpaRepository<ApplicationNotification, Long> {

    @EntityGraph(attributePaths = "application")
    List<ApplicationNotification> findByRecipient_IdOrderByCreatedAtDesc(Long recipientId);

    Optional<ApplicationNotification> findByIdAndRecipient_Id(Long id, Long recipientId);
}
