package com.devhub.workspace;

import java.time.Instant;

import com.devhub.auth.AppUser;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "code_snippets")
public class CodeSnippet {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "owner_id", nullable = false)
	private AppUser owner;
	@Column(nullable = false, length = 160)
	private String title;
	@Column(nullable = false, length = 40)
	private String language;
	@Column(length = 1000)
	private String description;
	@Column(nullable = false, columnDefinition = "MEDIUMTEXT")
	private String code;
	@Column(length = 500)
	private String tags;
	@Column(nullable = false, updatable = false)
	private Instant createdAt;
	@Column(nullable = false)
	private Instant updatedAt;

	protected CodeSnippet() {
	}

	public CodeSnippet(AppUser owner, String title, String language, String description, String code, String tags) {
		this.owner = owner;
		this.title = title;
		this.language = language;
		this.description = description;
		this.code = code;
		this.tags = tags;
	}

	@PrePersist
	void onCreate() { createdAt = Instant.now(); updatedAt = createdAt; }
	@PreUpdate
	void onUpdate() { updatedAt = Instant.now(); }

	public Long getId() { return id; }
	public AppUser getOwner() { return owner; }
	public String getTitle() { return title; }
	public String getLanguage() { return language; }
	public String getDescription() { return description; }
	public String getCode() { return code; }
	public String getTags() { return tags; }
	public Instant getCreatedAt() { return createdAt; }
	public Instant getUpdatedAt() { return updatedAt; }
	public void update(String title, String language, String description, String code, String tags) {
		this.title = title;
		this.language = language;
		this.description = description;
		this.code = code;
		this.tags = tags;
	}
}
