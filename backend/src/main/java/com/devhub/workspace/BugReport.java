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
@Table(name = "bugs")
public class BugReport {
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
	@Column(length = 4000)
	private String description;
	@Column(nullable = false, length = 20)
	private String severity;
	@Column(nullable = false, length = 20)
	private String priority;
	@Column(nullable = false, length = 24)
	private String status;
	@Column(length = 500)
	private String screenshotUrl;
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	protected BugReport() {
	}

	public BugReport(AppUser owner, Project project, String title, String description, String severity, String priority, String status, String screenshotUrl) {
		this.owner = owner;
		this.project = project;
		this.title = title;
		this.description = description;
		this.severity = severity;
		this.priority = priority;
		this.status = status;
		this.screenshotUrl = screenshotUrl;
	}

	@PrePersist
	void onCreate() { createdAt = Instant.now(); }

	public Long getId() { return id; }
	public AppUser getOwner() { return owner; }
	public Project getProject() { return project; }
	public String getTitle() { return title; }
	public String getDescription() { return description; }
	public String getSeverity() { return severity; }
	public String getPriority() { return priority; }
	public String getStatus() { return status; }
	public String getScreenshotUrl() { return screenshotUrl; }
	public Instant getCreatedAt() { return createdAt; }
	public void update(Project project, String title, String description, String severity, String priority, String status, String screenshotUrl) {
		this.project = project;
		this.title = title;
		this.description = description;
		this.severity = severity;
		this.priority = priority;
		this.status = status;
		this.screenshotUrl = screenshotUrl;
	}
}
