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
import jakarta.persistence.Table;

@Entity
@Table(name = "projects")
public class Project {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "owner_id", nullable = false)
	private AppUser owner;
	@Column(nullable = false, length = 120)
	private String name;
	@Column(length = 1000)
	private String description;
	@Column(length = 120)
	private String language;
	@Column(length = 20)
	private String color;
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	protected Project() {
	}

	public Project(AppUser owner, String name, String description, String language, String color) {
		this.owner = owner;
		this.name = name;
		this.description = description;
		this.language = language;
		this.color = color;
	}

	@PrePersist
	void onCreate() {
		createdAt = Instant.now();
	}

	public Long getId() { return id; }
	public AppUser getOwner() { return owner; }
	public String getName() { return name; }
	public String getDescription() { return description; }
	public String getLanguage() { return language; }
	public String getColor() { return color; }
	public Instant getCreatedAt() { return createdAt; }
	public void update(String name, String description, String language, String color) {
		this.name = name;
		this.description = description;
		this.language = language;
		this.color = color;
	}
}
