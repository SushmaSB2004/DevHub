package com.devhub.workspace;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SavedApiRequestRepository extends JpaRepository<SavedApiRequest, Long> {
	List<SavedApiRequest> findAllByOwnerIdOrderByUpdatedAtDesc(Long ownerId);
	Optional<SavedApiRequest> findByIdAndOwnerId(Long id, Long ownerId);
}
