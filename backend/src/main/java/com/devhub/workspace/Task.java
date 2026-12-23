package com.devhub.workspace;

import java.time.Instant;
import java.time.LocalDate;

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
@Table(name = "tasks")
public class Task {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "owner_id", nullable = false)
	private AppUser owner;
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "project_id")
	private Project project;
	@Column(nullable = false, length = 180)
	private String title;
	@Column(length = 2000)
	private String description;
	@Column(nullable = false, length = 20)
	private String status;
	@Column(nullable = false, length = 20)
	private String priority;
	private LocalDate dueDate;
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	protected Task() {
	}

	public Task(AppUser owner, Project project, String title, String description, String status, String priority, LocalDate dueDate) {
		this.owner = owner;
		this.project = project;
		this.title = title;
		this.description = description;
		this.status = status;
		this.priority = priority;
		this.dueDate = dueDate;
	}

	@PrePersist
	void onCreate() { createdAt = Instant.now(); }

	public Long getId() { return id; }
	public AppUser getOwner() { return owner; }
	public Project getProject() { return project; }
	public String getTitle() { return title; }
	public String getDescription() { return description; }
	public String getStatus() { return status; }
	public String getPriority() { return priority; }
	public LocalDate getDueDate() { return dueDate; }
	public Instant getCreatedAt() { return createdAt; }
	public void update(Project project, String title, String description, String status, String priority, LocalDate dueDate) {
		this.project = project;
		this.title = title;
		this.description = description;
		this.status = status;
		this.priority = priority;
		this.dueDate = dueDate;
	}
}
