package com.devhub.workspace;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface BugReportRepository extends JpaRepository<BugReport, Long> {
	List<BugReport> findAllByOwnerIdOrderByCreatedAtDesc(Long ownerId);
	Optional<BugReport> findByIdAndOwnerId(Long id, Long ownerId);
	long countByOwnerIdAndStatusNot(Long ownerId, String status);
}
