package com.devhub.workspace;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CodeSnippetRepository extends JpaRepository<CodeSnippet, Long> {
	List<CodeSnippet> findAllByOwnerIdOrderByUpdatedAtDesc(Long ownerId);
	Optional<CodeSnippet> findByIdAndOwnerId(Long id, Long ownerId);
}
