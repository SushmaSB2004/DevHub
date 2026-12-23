package com.devhub.workspace;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import com.devhub.auth.AppUser;
import com.devhub.auth.AppUserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api")
@Transactional
public class WorkspaceController {
	private final AppUserRepository users;
	private final ProjectRepository projects;
	private final TaskRepository tasks;
	private final BugReportRepository bugs;
	private final CodeSnippetRepository snippets;
	private final SavedApiRequestRepository apiRequests;

	public WorkspaceController(
			AppUserRepository users,
			ProjectRepository projects,
			TaskRepository tasks,
			BugReportRepository bugs,
			CodeSnippetRepository snippets,
			SavedApiRequestRepository apiRequests) {
		this.users = users;
		this.projects = projects;
		this.tasks = tasks;
		this.bugs = bugs;
		this.snippets = snippets;
		this.apiRequests = apiRequests;
	}

	@GetMapping("/health")
	public HealthResponse health() {
		return new HealthResponse("ok");
	}

	@GetMapping("/projects")
	public List<ProjectResponse> listProjects(Authentication auth) {
		return projects.findAllByOwnerIdOrderByCreatedAtDesc(user(auth).getId()).stream().map(this::projectResponse).toList();
	}

	@PostMapping("/projects")
	public ProjectResponse createProject(Authentication auth, @Valid @RequestBody ProjectInput input) {
		AppUser owner = user(auth);
		return projectResponse(projects.save(new Project(owner, input.name().trim(), input.description(), input.language(), input.color())));
	}

	@PutMapping("/projects/{id}")
	public ProjectResponse updateProject(Authentication auth, @PathVariable Long id, @Valid @RequestBody ProjectInput input) {
		Project project = project(id, user(auth).getId());
		project.update(input.name().trim(), input.description(), input.language(), input.color());
		return projectResponse(projects.save(project));
	}

	@DeleteMapping("/projects/{id}")
	public void deleteProject(Authentication auth, @PathVariable Long id) {
		Long ownerId = user(auth).getId();
		Project project = project(id, ownerId);
		tasks.findAllByOwnerIdOrderByCreatedAtDesc(ownerId).stream()
				.filter(task -> task.getProject() != null && task.getProject().getId().equals(id))
				.forEach(task -> {
					task.update(null, task.getTitle(), task.getDescription(), task.getStatus(), task.getPriority(), task.getDueDate());
					tasks.save(task);
				});
		bugs.findAllByOwnerIdOrderByCreatedAtDesc(ownerId).stream()
				.filter(bug -> bug.getProject() != null && bug.getProject().getId().equals(id))
				.forEach(bug -> {
					bug.update(null, bug.getTitle(), bug.getDescription(), bug.getSeverity(), bug.getPriority(), bug.getStatus(), bug.getScreenshotUrl());
					bugs.save(bug);
				});
		projects.delete(project);
	}

	@GetMapping("/tasks")
	public List<TaskResponse> listTasks(Authentication auth) {
		return tasks.findAllByOwnerIdOrderByCreatedAtDesc(user(auth).getId()).stream().map(this::taskResponse).toList();
	}

	@PostMapping("/tasks")
	public TaskResponse createTask(Authentication auth, @Valid @RequestBody TaskInput input) {
		AppUser owner = user(auth);
		Project project = projectOrNull(input.projectId(), owner.getId());
		Task task = new Task(owner, project, input.title().trim(), input.description(), input.status(), input.priority(), input.dueDate());
		return taskResponse(tasks.save(task));
	}

	@PutMapping("/tasks/{id}")
	public TaskResponse updateTask(Authentication auth, @PathVariable Long id, @Valid @RequestBody TaskInput input) {
		Long ownerId = user(auth).getId();
		Task task = tasks.findByIdAndOwnerId(id, ownerId).orElseThrow(WorkspaceController::notFound);
		task.update(projectOrNull(input.projectId(), ownerId), input.title().trim(), input.description(), input.status(), input.priority(), input.dueDate());
		return taskResponse(tasks.save(task));
	}

	@DeleteMapping("/tasks/{id}")
	public void deleteTask(Authentication auth, @PathVariable Long id) {
		tasks.delete(tasks.findByIdAndOwnerId(id, user(auth).getId()).orElseThrow(WorkspaceController::notFound));
	}

	@GetMapping("/bugs")
	public List<BugResponse> listBugs(Authentication auth) {
		return bugs.findAllByOwnerIdOrderByCreatedAtDesc(user(auth).getId()).stream().map(this::bugResponse).toList();
	}

	@PostMapping("/bugs")
	public BugResponse createBug(Authentication auth, @Valid @RequestBody BugInput input) {
		AppUser owner = user(auth);
		BugReport bug = new BugReport(owner, projectOrNull(input.projectId(), owner.getId()), input.title().trim(),
				input.description(), input.severity(), input.priority(), input.status(), input.screenshotUrl());
		return bugResponse(bugs.save(bug));
	}

	@PutMapping("/bugs/{id}")
	public BugResponse updateBug(Authentication auth, @PathVariable Long id, @Valid @RequestBody BugInput input) {
		Long ownerId = user(auth).getId();
		BugReport bug = bugs.findByIdAndOwnerId(id, ownerId).orElseThrow(WorkspaceController::notFound);
		bug.update(projectOrNull(input.projectId(), ownerId), input.title().trim(), input.description(), input.severity(),
				input.priority(), input.status(), input.screenshotUrl());
		return bugResponse(bugs.save(bug));
	}

	@DeleteMapping("/bugs/{id}")
	public void deleteBug(Authentication auth, @PathVariable Long id) {
		bugs.delete(bugs.findByIdAndOwnerId(id, user(auth).getId()).orElseThrow(WorkspaceController::notFound));
	}

	@GetMapping("/snippets")
	public List<SnippetResponse> listSnippets(Authentication auth) {
		return snippets.findAllByOwnerIdOrderByUpdatedAtDesc(user(auth).getId()).stream().map(this::snippetResponse).toList();
	}

	@PostMapping("/snippets")
	public SnippetResponse createSnippet(Authentication auth, @Valid @RequestBody SnippetInput input) {
		return snippetResponse(snippets.save(new CodeSnippet(user(auth), input.title().trim(), input.language(),
				input.description(), input.code(), input.tags())));
	}

	@PutMapping("/snippets/{id}")
	public SnippetResponse updateSnippet(Authentication auth, @PathVariable Long id, @Valid @RequestBody SnippetInput input) {
		CodeSnippet snippet = snippets.findByIdAndOwnerId(id, user(auth).getId()).orElseThrow(WorkspaceController::notFound);
		snippet.update(input.title().trim(), input.language(), input.description(), input.code(), input.tags());
		return snippetResponse(snippets.save(snippet));
	}

	@DeleteMapping("/snippets/{id}")
	public void deleteSnippet(Authentication auth, @PathVariable Long id) {
		snippets.delete(snippets.findByIdAndOwnerId(id, user(auth).getId()).orElseThrow(WorkspaceController::notFound));
	}

	@GetMapping("/api-requests")
	public List<ApiRequestResponse> listApiRequests(Authentication auth) {
		return apiRequests.findAllByOwnerIdOrderByUpdatedAtDesc(user(auth).getId()).stream().map(this::apiRequestResponse).toList();
	}

	@PostMapping("/api-requests")
	public ApiRequestResponse createApiRequest(Authentication auth, @Valid @RequestBody ApiRequestInput input) {
		return apiRequestResponse(apiRequests.save(new SavedApiRequest(user(auth), input.name().trim(), input.method(),
				input.url().trim(), input.headers(), input.body())));
	}

	@PutMapping("/api-requests/{id}")
	public ApiRequestResponse updateApiRequest(Authentication auth, @PathVariable Long id, @Valid @RequestBody ApiRequestInput input) {
		SavedApiRequest request = apiRequests.findByIdAndOwnerId(id, user(auth).getId()).orElseThrow(WorkspaceController::notFound);
		request.update(input.name().trim(), input.method(), input.url().trim(), input.headers(), input.body());
		return apiRequestResponse(apiRequests.save(request));
	}

	@DeleteMapping("/api-requests/{id}")
	public void deleteApiRequest(Authentication auth, @PathVariable Long id) {
		apiRequests.delete(apiRequests.findByIdAndOwnerId(id, user(auth).getId()).orElseThrow(WorkspaceController::notFound));
	}

	@GetMapping("/analytics/summary")
	public AnalyticsResponse analytics(Authentication auth) {
		Long ownerId = user(auth).getId();
		return new AnalyticsResponse(
				projects.countByOwnerId(ownerId),
				tasks.countByOwnerIdAndStatus(ownerId, "COMPLETED"),
				tasks.countByOwnerIdAndStatus(ownerId, "TODO") + tasks.countByOwnerIdAndStatus(ownerId, "IN_PROGRESS"),
				bugs.countByOwnerIdAndStatusNot(ownerId, "RESOLVED"));
	}

	private AppUser user(Authentication authentication) {
		return users.findByEmail(authentication.getName()).orElseThrow(WorkspaceController::notFound);
	}

	private Project project(Long id, Long ownerId) {
		return projects.findByIdAndOwnerId(id, ownerId).orElseThrow(WorkspaceController::notFound);
	}

	private Project projectOrNull(Long projectId, Long ownerId) {
		return projectId == null ? null : project(projectId, ownerId);
	}

	private ProjectResponse projectResponse(Project project) {
		return new ProjectResponse(project.getId(), project.getName(), project.getDescription(), project.getLanguage(),
				project.getColor(), project.getCreatedAt());
	}

	private TaskResponse taskResponse(Task task) {
		return new TaskResponse(task.getId(), task.getTitle(), task.getDescription(), task.getStatus(), task.getPriority(),
				task.getDueDate(), task.getProject() == null ? null : task.getProject().getId(),
				task.getProject() == null ? null : task.getProject().getName(), task.getCreatedAt());
	}

	private BugResponse bugResponse(BugReport bug) {
		return new BugResponse(bug.getId(), bug.getTitle(), bug.getDescription(), bug.getSeverity(), bug.getPriority(),
				bug.getStatus(), bug.getScreenshotUrl(), bug.getProject() == null ? null : bug.getProject().getId(),
				bug.getProject() == null ? null : bug.getProject().getName(), bug.getCreatedAt());
	}

	private SnippetResponse snippetResponse(CodeSnippet snippet) {
		return new SnippetResponse(snippet.getId(), snippet.getTitle(), snippet.getLanguage(), snippet.getDescription(),
				snippet.getCode(), snippet.getTags(), snippet.getCreatedAt(), snippet.getUpdatedAt());
	}

	private ApiRequestResponse apiRequestResponse(SavedApiRequest request) {
		return new ApiRequestResponse(request.getId(), request.getName(), request.getMethod(), request.getUrl(),
				request.getHeaders(), request.getBody(), request.getCreatedAt(), request.getUpdatedAt());
	}

	private static ResponseStatusException notFound() {
		return new ResponseStatusException(HttpStatus.NOT_FOUND, "The requested item was not found.");
	}

	public record ProjectInput(@NotBlank @Size(max = 120) String name, @Size(max = 1000) String description,
			@Size(max = 120) String language, @Size(max = 20) String color) {
	}
	public record ProjectResponse(Long id, String name, String description, String language, String color, Instant createdAt) {
	}
	public record TaskInput(@NotBlank @Size(max = 180) String title, @Size(max = 2000) String description,
			@NotNull @Pattern(regexp = "TODO|IN_PROGRESS|COMPLETED") String status,
			@NotNull @Pattern(regexp = "LOW|MEDIUM|HIGH") String priority, LocalDate dueDate, Long projectId) {
	}
	public record TaskResponse(Long id, String title, String description, String status, String priority,
			LocalDate dueDate, Long projectId, String projectName, Instant createdAt) {
	}
	public record BugInput(@NotBlank @Size(max = 180) String title, @Size(max = 4000) String description,
			@NotNull @Pattern(regexp = "LOW|MEDIUM|HIGH|CRITICAL") String severity,
			@NotNull @Pattern(regexp = "LOW|MEDIUM|HIGH") String priority,
			@NotNull @Pattern(regexp = "OPEN|IN_PROGRESS|RESOLVED") String status,
			@Pattern(regexp = "^$|https?://[^\\s]+") @Size(max = 500) String screenshotUrl, Long projectId) {
	}
	public record BugResponse(Long id, String title, String description, String severity, String priority, String status,
			String screenshotUrl, Long projectId, String projectName, Instant createdAt) {
	}
	public record SnippetInput(@NotBlank @Size(max = 160) String title, @NotBlank @Size(max = 40) String language,
			@Size(max = 1000) String description, @NotBlank String code, @Size(max = 500) String tags) {
	}
	public record SnippetResponse(Long id, String title, String language, String description, String code, String tags,
			Instant createdAt, Instant updatedAt) {
	}
	public record ApiRequestInput(@NotBlank @Size(max = 120) String name,
			@NotNull @Pattern(regexp = "GET|POST|PUT|PATCH|DELETE") String method,
			@NotBlank @Pattern(regexp = "https?://[^\\s]+") @Size(max = 2000) String url, String headers, String body) {
	}
	public record ApiRequestResponse(Long id, String name, String method, String url, String headers, String body,
			Instant createdAt, Instant updatedAt) {
	}
	public record AnalyticsResponse(long projectCount, long completedTaskCount, long openTaskCount, long openBugCount) {
	}
	public record HealthResponse(String status) {
	}
}
