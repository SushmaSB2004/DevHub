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
@Table(name = "api_requests")
public class SavedApiRequest {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "owner_id", nullable = false)
	private AppUser owner;
	@Column(nullable = false, length = 120)
	private String name;
	@Column(nullable = false, length = 10)
	private String method;
	@Column(nullable = false, length = 2000)
	private String url;
	@Column(columnDefinition = "TEXT")
	private String headers;
	@Column(columnDefinition = "MEDIUMTEXT")
	private String body;
	@Column(nullable = false, updatable = false)
	private Instant createdAt;
	@Column(nullable = false)
	private Instant updatedAt;

	protected SavedApiRequest() {
	}

	public SavedApiRequest(AppUser owner, String name, String method, String url, String headers, String body) {
		this.owner = owner;
		this.name = name;
		this.method = method;
		this.url = url;
		this.headers = headers;
		this.body = body;
	}

	@PrePersist
	void onCreate() { createdAt = Instant.now(); updatedAt = createdAt; }
	@PreUpdate
	void onUpdate() { updatedAt = Instant.now(); }

	public Long getId() { return id; }
	public AppUser getOwner() { return owner; }
	public String getName() { return name; }
	public String getMethod() { return method; }
	public String getUrl() { return url; }
	public String getHeaders() { return headers; }
	public String getBody() { return body; }
	public Instant getCreatedAt() { return createdAt; }
	public Instant getUpdatedAt() { return updatedAt; }
	public void update(String name, String method, String url, String headers, String body) {
		this.name = name;
		this.method = method;
		this.url = url;
		this.headers = headers;
		this.body = body;
	}
}
