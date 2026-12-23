import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  Bug,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Code2,
  Command,
  FileCode2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Plus,
  Search,
  Sparkles,
  Terminal,
  Trash2,
  Zap,
} from "lucide-react";
import { authApi, clearAccessToken, getAccessToken, saveAccessToken, workspaceApi } from "./api.js";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Projects", icon: FolderKanban },
  { label: "Tasks", icon: Check },
  { label: "Bug reports", icon: Bug },
  { label: "Code snippets", icon: FileCode2 },
  { label: "API workspace", icon: Terminal },
  { label: "Analytics", icon: Activity },
];

const pageCopy = {
  Overview: ["Your workspace", "Your personal development work, all in one place."],
  Projects: ["Your projects", "Create and organize the projects you’re building."],
  Tasks: ["Your tasks", "Plan the work and keep track of what’s next."],
  "Bug reports": ["Bug reports", "Record issues, set severity, and track fixes."],
  "Code snippets": ["Code snippets", "Save and reuse helpful pieces of code."],
  "API workspace": ["API workspace", "Save requests and try out your APIs."],
  Analytics: ["Your analytics", "A summary of your project and task progress."],
};

const emptyData = { projects: [], tasks: [], bugs: [], snippets: [], requests: [], analytics: null };

function App() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("register");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [authBusy, setAuthBusy] = useState(false);
  const [activePage, setActivePage] = useState("Overview");
  const [data, setData] = useState(emptyData);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState("");
  const [requestResult, setRequestResult] = useState(null);
  const [runningRequest, setRunningRequest] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [projects, tasks, bugs, snippets, requests, analytics] = await Promise.all([
        workspaceApi.projects(),
        workspaceApi.tasks(),
        workspaceApi.bugs(),
        workspaceApi.snippets(),
        workspaceApi.requests(),
        workspaceApi.analytics(),
      ]);
      setData({ projects, tasks, bugs, snippets, requests, analytics });
      setSelectedRequestId((current) => current || (requests[0] ? String(requests[0].id) : ""));
    } catch (requestError) {
      if (!getAccessToken()) setUser(null);
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getAccessToken()) return;
    authApi.me()
      .then(setUser)
      .catch((requestError) => {
        clearAccessToken();
        setError(requestError.message);
      });
  }, []);

  useEffect(() => {
    if (user) loadWorkspace();
  }, [user, loadWorkspace]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return data;
    const matches = (item, fields) => fields.some((field) => String(item[field] ?? "").toLowerCase().includes(needle));
    return {
      ...data,
      projects: data.projects.filter((item) => matches(item, ["name", "description", "language"])),
      tasks: data.tasks.filter((item) => matches(item, ["title", "description", "projectName", "status"])),
      bugs: data.bugs.filter((item) => matches(item, ["title", "description", "projectName", "status"])),
      snippets: data.snippets.filter((item) => matches(item, ["title", "description", "language", "tags", "code"])),
      requests: data.requests.filter((item) => matches(item, ["name", "method", "url"])),
    };
  }, [data, query]);

  async function submitAuth(event) {
    event.preventDefault();
    setAuthBusy(true);
    setError("");
    try {
      const response = authMode === "register"
        ? await authApi.register(authForm)
        : await authApi.login({ email: authForm.email, password: authForm.password });
      saveAccessToken(response.token);
      setUser(response.user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setAuthBusy(false);
    }
  }

  async function saveResource(resource, payload) {
    setSaving(true);
    setError("");
    try {
      await workspaceApi.create(resource, payload);
      setFormOpen(false);
      await loadWorkspace();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateResource(resource, id, payload) {
    setError("");
    try {
      await workspaceApi.update(resource, id, payload);
      await loadWorkspace();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteResource(resource, id) {
    if (!window.confirm("Delete this item? This action cannot be undone.")) return;
    setError("");
    try {
      await workspaceApi.remove(resource, id);
      await loadWorkspace();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function startCreate(page) {
    setActivePage(page);
    setFormOpen(true);
  }

  function logout() {
    clearAccessToken();
    setUser(null);
    setData(emptyData);
    setActivePage("Overview");
  }

  if (!user) {
    return <AuthScreen
      mode={authMode}
      setMode={(mode) => { setAuthMode(mode); setError(""); }}
      form={authForm}
      setForm={setAuthForm}
      onSubmit={submitAuth}
      busy={authBusy}
      error={error}
    />;
  }

  const [title, subtitle] = pageCopy[activePage] ?? pageCopy.Overview;
  const selectedRequest = data.requests.find((request) => String(request.id) === selectedRequestId);
  const createPage = {
    Overview: "Projects",
    Projects: "Projects",
    Tasks: "Tasks",
    "Bug reports": "Bug reports",
    "Code snippets": "Code snippets",
    "API workspace": "API workspace",
  }[activePage] ?? "Projects";

  async function runApiRequest(request) {
    if (!request) return;
    setRunningRequest(true);
    setRequestResult(null);
    try {
      const requestUrl = new URL(request.url);
      if (!["http:", "https:"].includes(requestUrl.protocol)) {
        throw new Error("API requests must use an http or https URL.");
      }
      const headers = request.headers ? JSON.parse(request.headers) : {};
      const start = performance.now();
      const response = await fetch(requestUrl, {
        method: request.method,
        headers,
        body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body || undefined,
      });
      const body = await response.text();
      setRequestResult({ status: response.status, duration: Math.round(performance.now() - start), body });
    } catch (requestError) {
      setRequestResult({ error: requestError.message });
    } finally {
      setRunningRequest(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setActivePage("Overview"); }}>
          <span className="brand-mark"><Code2 size={19} strokeWidth={2.4} /></span>
          <span>dev<span className="brand-light">hub</span></span>
          <span className="brand-beta">BETA</span>
        </a>
        <button className="workspace-switcher">
          <span className="workspace-icon"><Command size={16} /></span>
          <span className="workspace-details"><strong>Personal workspace</strong><small>Signed in</small></span>
          <ChevronDown size={15} className="muted-icon" />
        </button>
        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${activePage === label ? "active" : ""}`} onClick={() => { setActivePage(label); setFormOpen(false); }}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="nav-label projects-label"><span>YOUR PROJECTS</span><button aria-label="Add project" className="icon-button tiny" onClick={() => startCreate("Projects")}><Plus size={15} /></button></div>
        <div className="project-nav">
          {data.projects.slice(0, 5).map((project, index) => (
            <button key={project.id} className="project-nav-item" onClick={() => setActivePage("Projects")}>
              <span className={`project-dot ${["violet", "blue", "orange"][index % 3]}`} /><span>{project.name}</span><span className="project-nav-status" />
            </button>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon"><Sparkles size={16} /></div><strong>Your personal dev space</strong>
            <p>Projects, tasks, bugs, snippets, and API requests in one place.</p>
            <button onClick={() => setActivePage("Analytics")}>View your activity <ArrowRight size={13} /></button>
          </div>
          <button className="nav-item settings-link" onClick={logout}><LogOut size={17} /><span>Sign out</span></button>
          <button className="user-profile" onClick={logout}>
            <span className="avatar avatar-me">{initials(user.name)}</span>
            <span className="profile-copy"><strong>{user.name}</strong><small>{user.email}</small></span>
            <MoreHorizontal size={18} className="muted-icon" />
          </button>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{activePage}</strong></div>
          <div className="topbar-actions">
            <label className="search-box"><Search size={16} /><input aria-label="Search workspace" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your workspace..." /><kbd>⌘ K</kbd></label>
            <span className="topbar-divider" /><button className="help-button"><CircleHelp size={17} /><span>Personal workspace</span></button>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="online-pulse" /> {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }).toUpperCase()}</div>
              <h1>{activePage === "Overview" ? `Welcome back, ${user.name.split(" ")[0]}` : title}<span className="wave">✳</span></h1>
              <p>{subtitle}</p>
            </div>
            <button className="primary-button" onClick={() => startCreate(createPage)}><Plus size={17} /> New {createPage === "API workspace" ? "request" : createPage === "Bug reports" ? "bug" : createPage === "Code snippets" ? "snippet" : createPage.slice(0, -1).toLowerCase()}</button>
          </section>

          {error && <div className="error-banner" role="alert">{error}<button onClick={() => setError("")}>Dismiss</button></div>}
          {loading && <div className="loading-banner">Loading your workspace…</div>}
          {!loading && renderPage({
            activePage, data, filtered, formOpen, setFormOpen, saving, saveResource, updateResource, deleteResource,
            startCreate, selectedRequestId, setSelectedRequestId, selectedRequest, runApiRequest, runningRequest, requestResult,
            setError,
          })}
          <footer className="page-footer"><span><span className="footer-status" /> Connected to your workspace</span><span>Personal workspace · <button onClick={logout}>Sign out</button></span></footer>
        </div>
      </main>
    </div>
  );
}

function renderPage(props) {
  switch (props.activePage) {
    case "Projects": return <ProjectsPage {...props} />;
    case "Tasks": return <TasksPage {...props} />;
    case "Bug reports": return <BugsPage {...props} />;
    case "Code snippets": return <SnippetsPage {...props} />;
    case "API workspace": return <ApiWorkspacePage {...props} />;
    case "Analytics": return <AnalyticsPage {...props} />;
    default: return <OverviewPage {...props} />;
  }
}

function AuthScreen({ mode, setMode, form, setForm, onSubmit, busy, error }) {
  const register = mode === "register";
  return <main className="auth-screen">
    <section className="auth-card">
      <a className="brand auth-brand" href="#"><span className="brand-mark"><Code2 size={19} /></span><span>dev<span className="brand-light">hub</span></span></a>
      <div className="auth-eyebrow"><Sparkles size={14} /> YOUR PERSONAL DEVELOPER WORKSPACE</div>
      <h1>{register ? "Make space to build." : "Welcome back."}</h1>
      <p className="auth-subtitle">{register ? "Create an account to keep your projects, tasks, and ideas together." : "Sign in to pick up where you left off."}</p>
      {error && <div className="error-banner" role="alert">{error}</div>}
      <form className="auth-form" onSubmit={onSubmit}>
        {register && <label>Your name<input required maxLength="80" autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Alex Chen" /></label>}
        <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
        <label>Password<input required type="password" minLength={register ? 8 : 1} autoComplete={register ? "new-password" : "current-password"} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder={register ? "At least 8 characters" : "Your password"} /></label>
        <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : register ? "Create my workspace" : "Sign in"} <ArrowRight size={16} /></button>
      </form>
      <p className="auth-switch">{register ? "Already have an account?" : "New to DevHub?"} <button onClick={() => setMode(register ? "login" : "register")}>{register ? "Sign in" : "Create an account"}</button></p>
      <div className="auth-footnote"><span className="footer-status" /> Your data is private to your account</div>
    </section>
    <div className="auth-decoration auth-decoration-one" /><div className="auth-decoration auth-decoration-two" />
  </main>;
}

function OverviewPage({ data, filtered, startCreate, updateResource, deleteResource }) {
  const summary = data.analytics ?? { projectCount: 0, completedTaskCount: 0, openTaskCount: 0, openBugCount: 0 };
  return <>
    <section className="stats-grid" aria-label="Workspace summary">
      <StatCard label="Projects" value={summary.projectCount} trend={`${data.projects.length} in your workspace`} icon={FolderKanban} tone="purple" />
      <StatCard label="Completed tasks" value={summary.completedTaskCount} trend={`${summary.openTaskCount} still in progress`} icon={Check} tone="green" trendUp />
      <StatCard label="Open bugs" value={summary.openBugCount} trend="Across your projects" icon={Bug} tone="red" />
      <StatCard label="Saved snippets" value={data.snippets.length} trend={`${data.requests.length} saved API requests`} icon={Code2} tone="blue" />
    </section>
    <section className="section-block">
      <div className="section-heading"><div><h2>Projects</h2><p>Your latest project work</p></div><button className="text-link" onClick={() => startCreate("Projects")}>New project <Plus size={15} /></button></div>
      {filtered.projects.length ? <div className="projects-grid">{filtered.projects.slice(0, 4).map((project, index) => <ProjectCard key={project.id} project={project} tasks={data.tasks} tone={["violet", "blue", "orange"][index % 3]} onDelete={() => deleteResource("projects", project.id)} />)}</div> : <EmptyState title="No projects yet" text="Create a project to start organizing your work." action="Create project" onAction={() => startCreate("Projects")} />}
    </section>
    <section className="lower-grid">
      <div className="panel tasks-panel"><div className="section-heading compact"><div><h2>My tasks <span className="heading-count">{filtered.tasks.filter((task) => task.status !== "COMPLETED").length}</span></h2><p>Your next steps</p></div><button className="icon-button" aria-label="Add task" onClick={() => startCreate("Tasks")}><Plus size={18} /></button></div>
        {filtered.tasks.length ? <TaskList tasks={filtered.tasks.slice(0, 5)} updateResource={updateResource} deleteResource={deleteResource} /> : <EmptyState title="No tasks yet" text="Add a task to turn your next step into a plan." action="Add task" onAction={() => startCreate("Tasks")} />}
      </div>
      <div className="panel activity-panel"><div className="section-heading compact"><div><h2>Open bugs</h2><p>Issues that need attention</p></div><button className="icon-button" aria-label="Report a bug" onClick={() => startCreate("Bug reports")}><Plus size={18} /></button></div>
        {filtered.bugs.filter((bug) => bug.status !== "RESOLVED").slice(0, 4).map((bug) => <BugRow key={bug.id} bug={bug} onDelete={() => deleteResource("bugs", bug.id)} />)}
        {!filtered.bugs.some((bug) => bug.status !== "RESOLVED") && <EmptyState title="Nothing broken (yet)" text="New bug reports will show up here." action="Report a bug" onAction={() => startCreate("Bug reports")} />}
      </div>
    </section>
    <section className="bottom-grid"><div className="focus-card"><div className="focus-copy"><span className="focus-kicker"><Zap size={13} /> QUICK START</span><h2>Keep your useful code close.</h2><p>Save small wins as snippets and find them when you need them.</p><button onClick={() => startCreate("Code snippets")}>Save a code snippet <ArrowRight size={14} /></button></div><Code2 size={56} className="overview-decoration" /></div>
      <div className="tip-card"><div className="tip-icon"><Terminal size={17} /></div><div><span className="tip-label">API WORKSPACE</span><h3>Try an API request</h3><p>Save requests and inspect responses from your workspace.</p><button onClick={() => startCreate("API workspace")}>Create a request <ArrowRight size={14} /></button></div></div>
    </section>
  </>;
}

function ProjectsPage({ data, filtered, formOpen, setFormOpen, saving, saveResource, deleteResource }) {
  return <section className="content-stack">
    {formOpen && <ProjectForm saving={saving} onCancel={() => setFormOpen(false)} onSave={(payload) => saveResource("projects", payload)} />}
    <div className="section-heading"><div><h2>Projects <span className="heading-count">{data.projects.length}</span></h2><p>Project data is saved to your account.</p></div></div>
    {filtered.projects.length ? <div className="projects-grid">{filtered.projects.map((project, index) => <ProjectCard key={project.id} project={project} tasks={data.tasks} tone={["violet", "blue", "orange"][index % 3]} onDelete={() => deleteResource("projects", project.id)} />)}</div> : <EmptyState title="No matching projects" text="Create your first project or try another search." />}
  </section>;
}

function TasksPage({ data, filtered, formOpen, setFormOpen, saving, saveResource, updateResource, deleteResource }) {
  return <section className="content-stack">
    {formOpen && <TaskForm projects={data.projects} saving={saving} onCancel={() => setFormOpen(false)} onSave={(payload) => saveResource("tasks", payload)} />}
    <div className="panel"><div className="section-heading compact"><div><h2>Tasks <span className="heading-count">{filtered.tasks.length}</span></h2><p>Change a task’s status with its checkbox.</p></div></div>
      {filtered.tasks.length ? <TaskList tasks={filtered.tasks} updateResource={updateResource} deleteResource={deleteResource} /> : <EmptyState title="No matching tasks" text="Create a task or try another search." />}
    </div>
  </section>;
}

function BugsPage({ data, filtered, formOpen, setFormOpen, saving, saveResource, updateResource, deleteResource }) {
  return <section className="content-stack">
    {formOpen && <BugForm projects={data.projects} saving={saving} onCancel={() => setFormOpen(false)} onSave={(payload) => saveResource("bugs", payload)} />}
    <div className="panel"><div className="section-heading compact"><div><h2>Bug reports <span className="heading-count">{filtered.bugs.length}</span></h2><p>Track the status and priority of issues you’ve found.</p></div></div>
      {filtered.bugs.length ? filtered.bugs.map((bug) => <BugRow key={bug.id} bug={bug} onStatusChange={(status) => updateResource("bugs", bug.id, { title: bug.title, description: bug.description, severity: bug.severity, priority: bug.priority, status, screenshotUrl: bug.screenshotUrl, projectId: bug.projectId })} onDelete={() => deleteResource("bugs", bug.id)} />) : <EmptyState title="No matching bug reports" text="Report a bug or try another search." />}
    </div>
  </section>;
}

function SnippetsPage({ data, filtered, formOpen, setFormOpen, saving, saveResource, deleteResource, setError }) {
  const [copied, setCopied] = useState("");
  async function copySnippet(snippet) {
    setError("");
    try {
      await navigator.clipboard.writeText(snippet.code);
      setCopied(String(snippet.id));
      window.setTimeout(() => setCopied(""), 1800);
    } catch (copyError) {
      setError(copyError.message);
    }
  }
  return <section className="content-stack">
    {formOpen && <SnippetForm saving={saving} onCancel={() => setFormOpen(false)} onSave={(payload) => saveResource("snippets", payload)} />}
    <div className="section-heading"><div><h2>Code library <span className="heading-count">{filtered.snippets.length}</span></h2><p>Search by name, language, tags, or code.</p></div></div>
    {filtered.snippets.length ? <div className="snippet-grid">{filtered.snippets.map((snippet) => <article className="snippet-card" key={snippet.id}><div className="snippet-header"><span className="snippet-language">{snippet.language}</span><div><button className="text-link" onClick={() => copySnippet(snippet)}>{copied === String(snippet.id) ? "Copied!" : "Copy code"}</button><button className="icon-button" aria-label={`Delete ${snippet.title}`} onClick={() => deleteResource("snippets", snippet.id)}><Trash2 size={15} /></button></div></div><h3>{snippet.title}</h3><p>{snippet.description || snippet.tags || "Reusable code snippet"}</p><pre><code>{snippet.code}</code></pre></article>)}</div> : <EmptyState title="Your code library is empty" text="Save a useful code pattern to find it again quickly." />}
  </section>;
}

function ApiWorkspacePage({ data, filtered, formOpen, setFormOpen, saving, saveResource, deleteResource, selectedRequestId, setSelectedRequestId, selectedRequest, runApiRequest, runningRequest, requestResult }) {
  return <section className="content-stack">
    {formOpen && <ApiRequestForm saving={saving} onCancel={() => setFormOpen(false)} onSave={(payload) => saveResource("api-requests", payload)} />}
    <div className="api-workspace-grid">
      <div className="panel api-saved-panel"><div className="section-heading compact"><div><h2>Saved requests <span className="heading-count">{filtered.requests.length}</span></h2><p>Choose a request to run or edit.</p></div></div>
        {filtered.requests.map((request) => <div className={`saved-request ${String(request.id) === selectedRequestId ? "selected" : ""}`} key={request.id}><button onClick={() => setSelectedRequestId(String(request.id))}><span className={`method-pill ${request.method.toLowerCase()}`}>{request.method}</span><span><strong>{request.name}</strong><small>{request.url}</small></span></button><button className="icon-button" aria-label={`Delete ${request.name}`} onClick={() => deleteResource("api-requests", request.id)}><Trash2 size={14} /></button></div>)}
        {!filtered.requests.length && <EmptyState title="No saved requests" text="Create one to start testing an API." />}
      </div>
      <div className="panel api-run-panel">{selectedRequest ? <><div className="section-heading compact"><div><h2>{selectedRequest.name}</h2><p>Send this request from your browser.</p></div></div><div className="api-url-row"><span className={`method-pill ${selectedRequest.method.toLowerCase()}`}>{selectedRequest.method}</span><input readOnly value={selectedRequest.url} aria-label="Request URL" /><button className="primary-button" onClick={() => runApiRequest(selectedRequest)} disabled={runningRequest}>{runningRequest ? "Sending…" : "Send"}</button></div><div className="api-body"><label>Headers (JSON)<pre>{selectedRequest.headers || "{}"}</pre></label>{selectedRequest.body && <label>Request body<pre>{selectedRequest.body}</pre></label>}</div>{requestResult && <div className="api-response"><strong>{requestResult.error ? "Request failed" : `Response ${requestResult.status} · ${requestResult.duration} ms`}</strong><pre>{requestResult.error || requestResult.body}</pre></div>}</> : <EmptyState title="Select or create a request" text="Saved requests appear here when you add them." />}</div>
    </div>
  </section>;
}

function AnalyticsPage({ data }) {
  const summary = data.analytics ?? { projectCount: 0, completedTaskCount: 0, openTaskCount: 0, openBugCount: 0 };
  const completion = summary.completedTaskCount + summary.openTaskCount ? Math.round(summary.completedTaskCount / (summary.completedTaskCount + summary.openTaskCount) * 100) : 0;
  return <section className="content-stack"><div className="stats-grid"><StatCard label="Projects" value={summary.projectCount} trend="In your workspace" icon={FolderKanban} tone="purple" /><StatCard label="Completed tasks" value={summary.completedTaskCount} trend={`${completion}% of tracked tasks`} icon={Check} tone="green" trendUp /><StatCard label="Open tasks" value={summary.openTaskCount} trend="To do or in progress" icon={Clock3} tone="blue" /><StatCard label="Open bugs" value={summary.openBugCount} trend="Not yet resolved" icon={Bug} tone="red" /></div><div className="panel analytics-panel"><div className="section-heading compact"><div><h2>Workspace overview</h2><p>Your data, summarized from saved projects and tasks.</p></div></div><div className="analytics-summary"><div><strong>{data.projects.length}</strong><span>Projects</span></div><div><strong>{data.tasks.length}</strong><span>Total tasks</span></div><div><strong>{data.bugs.length}</strong><span>Bug reports</span></div><div><strong>{data.snippets.length}</strong><span>Code snippets</span></div><div><strong>{data.requests.length}</strong><span>Saved API requests</span></div></div></div></section>;
}

function ProjectForm({ saving, onCancel, onSave }) {
  return <ResourceForm title="Create a project" saving={saving} onCancel={onCancel} onSave={onSave} fields={[
    { name: "name", label: "Project name", required: true, maxLength: 120, placeholder: "e.g. Atlas API" },
    { name: "description", label: "Description", placeholder: "What are you building?" },
    { name: "language", label: "Main language", maxLength: 120, placeholder: "e.g. JavaScript" },
  ]} />;
}

function TaskForm({ projects, saving, onCancel, onSave }) {
  return <ResourceForm title="Create a task" saving={saving} onCancel={onCancel} onSave={(form) => onSave({ ...form, dueDate: form.dueDate || null, projectId: form.projectId ? Number(form.projectId) : null, status: "TODO" })} fields={[
    { name: "title", label: "Task", required: true, maxLength: 180, placeholder: "What needs to be done?" },
    { name: "description", label: "Details", placeholder: "Add context (optional)" },
    { name: "projectId", label: "Project", type: "select", options: [{ value: "", label: "No project" }, ...projects.map((project) => ({ value: project.id, label: project.name }))] },
    { name: "priority", label: "Priority", type: "select", value: "MEDIUM", options: priorityOptions },
    { name: "dueDate", label: "Due date", type: "date" },
  ]} />;
}

function BugForm({ projects, saving, onCancel, onSave }) {
  return <ResourceForm title="Report a bug" saving={saving} onCancel={onCancel} onSave={(form) => onSave({ ...form, projectId: form.projectId ? Number(form.projectId) : null, status: "OPEN" })} fields={[
    { name: "title", label: "Bug title", required: true, maxLength: 180, placeholder: "What went wrong?" },
    { name: "description", label: "Steps to reproduce", type: "textarea", placeholder: "Describe what happened and what you expected." },
    { name: "projectId", label: "Project", type: "select", options: [{ value: "", label: "No project" }, ...projects.map((project) => ({ value: project.id, label: project.name }))] },
    { name: "severity", label: "Severity", type: "select", value: "MEDIUM", options: [{ value: "LOW", label: "Low" }, { value: "MEDIUM", label: "Medium" }, { value: "HIGH", label: "High" }, { value: "CRITICAL", label: "Critical" }] },
    { name: "priority", label: "Priority", type: "select", value: "MEDIUM", options: priorityOptions },
    { name: "screenshotUrl", label: "Screenshot URL", placeholder: "Optional image link" },
  ]} />;
}

function SnippetForm({ saving, onCancel, onSave }) {
  return <ResourceForm title="Save a code snippet" saving={saving} onCancel={onCancel} onSave={onSave} fields={[
    { name: "title", label: "Snippet name", required: true, maxLength: 160, placeholder: "e.g. Fetch with timeout" },
    { name: "language", label: "Language", required: true, maxLength: 40, placeholder: "e.g. Java" },
    { name: "description", label: "Description", placeholder: "What does this snippet do?" },
    { name: "tags", label: "Tags", placeholder: "http, helper, auth" },
    { name: "code", label: "Code", required: true, type: "textarea", placeholder: "Paste reusable code here", rows: 7 },
  ]} />;
}

function ApiRequestForm({ saving, onCancel, onSave }) {
  return <ResourceForm title="Save an API request" saving={saving} onCancel={onCancel} onSave={onSave} fields={[
    { name: "name", label: "Request name", required: true, maxLength: 120, placeholder: "e.g. List users" },
    { name: "method", label: "Method", type: "select", value: "GET", options: ["GET", "POST", "PUT", "PATCH", "DELETE"].map((method) => ({ value: method, label: method })) },
    { name: "url", label: "URL", required: true, maxLength: 2000, placeholder: "https://api.example.com/users" },
    { name: "headers", label: "Headers (JSON)", type: "textarea", placeholder: '{\n  "Accept": "application/json"\n}', rows: 3 },
    { name: "body", label: "JSON body", type: "textarea", placeholder: '{\n  "name": "Alex"\n}', rows: 4 },
  ]} />;
}

const priorityOptions = [{ value: "LOW", label: "Low" }, { value: "MEDIUM", label: "Medium" }, { value: "HIGH", label: "High" }];

function ResourceForm({ title, fields, saving, onCancel, onSave }) {
  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    fields.forEach((field) => { if (field.type === "select" && field.name !== "projectId") payload[field.name] = payload[field.name] || field.value || field.options?.[0]?.value; });
    onSave(payload);
  }
  return <form className="resource-form" onSubmit={submit}><div className="form-heading"><h2>{title}</h2><button type="button" className="icon-button" aria-label="Close form" onClick={onCancel}>×</button></div><div className="resource-fields">{fields.map((field) => <label className={field.type === "textarea" ? "field-wide" : ""} key={field.name}>{field.label}{field.type === "select" ? <select name={field.name} defaultValue={field.value ?? field.options?.[0]?.value ?? ""}>{field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : field.type === "textarea" ? <textarea name={field.name} required={field.required} maxLength={field.maxLength} placeholder={field.placeholder} rows={field.rows ?? 3} /> : <input name={field.name} type={field.type ?? "text"} required={field.required} maxLength={field.maxLength} placeholder={field.placeholder} />}</label>)}</div><div className="form-actions"><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? "Saving…" : "Save"}</button></div></form>;
}

function ProjectCard({ project, tasks, tone, onDelete }) {
  const projectTasks = tasks.filter((task) => task.projectId === project.id);
  const completed = projectTasks.filter((task) => task.status === "COMPLETED").length;
  const progress = projectTasks.length ? Math.round(completed / projectTasks.length * 100) : 0;
  return <article className="project-card"><div className="project-card-top"><span className={`project-avatar ${tone}`}>{initials(project.name)}</span><button className="icon-button card-more" aria-label={`Delete ${project.name}`} onClick={onDelete}><Trash2 size={15} /></button></div><h3>{project.name}</h3><p className="project-description">{project.description || "Personal project"}</p><div className="project-meta"><span className={`language-dot ${tone}`} />{project.language || "No language"}<span className="meta-separator">·</span>{completed}/{projectTasks.length} tasks</div><div className="progress-track"><span className={tone} style={{ width: `${progress}%` }} /></div><div className="project-card-footer"><span>{new Date(project.createdAt).toLocaleDateString()}</span><span className="progress-label">{progress}%</span></div></article>;
}

function TaskList({ tasks, updateResource, deleteResource }) {
  return <div className="task-list">{tasks.map((task) => <div className={`task-row ${task.status === "COMPLETED" ? "task-done" : ""}`} key={task.id}><button className={`task-checkbox ${task.status === "COMPLETED" ? "checked" : ""}`} aria-label={`${task.status === "COMPLETED" ? "Reopen" : "Complete"} ${task.title}`} onClick={() => updateResource("tasks", task.id, { title: task.title, description: task.description, status: task.status === "COMPLETED" ? "TODO" : "COMPLETED", priority: task.priority, dueDate: task.dueDate, projectId: task.projectId })}>{task.status === "COMPLETED" && <Check size={12} />}</button><div className="task-main"><strong>{task.title}</strong><span><i className="project-dot violet" />{task.projectName || "No project"}</span></div><select className="task-status-select" aria-label={`Status for ${task.title}`} value={task.status} onChange={(event) => updateResource("tasks", task.id, { title: task.title, description: task.description, status: event.target.value, priority: task.priority, dueDate: task.dueDate, projectId: task.projectId })}><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></select><span className={`priority ${task.priority.toLowerCase()}`}><i />{capitalize(task.priority)}</span><span className={`task-due ${task.dueDate === new Date().toISOString().slice(0, 10) ? "due-today" : ""}`}>{task.dueDate || "No date"}</span><button className="icon-button task-delete" aria-label={`Delete ${task.title}`} onClick={() => deleteResource("tasks", task.id)}><Trash2 size={14} /></button></div>)}</div>;
}

function BugRow({ bug, onStatusChange, onDelete }) {
  return <div className="bug-row"><span className={`bug-severity ${bug.severity.toLowerCase()}`}><Bug size={14} /></span><div className="bug-copy"><strong>{bug.title}</strong><span>{bug.projectName || "No project"} · {capitalize(bug.severity)} severity · {capitalize(bug.priority)} priority</span>{bug.screenshotUrl && <a href={bug.screenshotUrl} target="_blank" rel="noreferrer">View screenshot</a>}</div>{onStatusChange ? <select aria-label={`Status for ${bug.title}`} value={bug.status} onChange={(event) => onStatusChange(event.target.value)}><option value="OPEN">Open</option><option value="IN_PROGRESS">In progress</option><option value="RESOLVED">Resolved</option></select> : <span className={`bug-status ${bug.status.toLowerCase()}`}>{capitalize(bug.status.replace("_", " "))}</span>}<button className="icon-button" aria-label={`Delete ${bug.title}`} onClick={onDelete}><Trash2 size={14} /></button></div>;
}

function EmptyState({ title, text, action, onAction }) {
  return <div className="empty-state"><strong>{title}</strong><span>{text}</span>{action && onAction && <button className="text-link" onClick={onAction}>{action} <ArrowRight size={14} /></button>}</div>;
}

function StatCard({ label, value, trend, icon: Icon, tone, trendUp }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={18} strokeWidth={1.9} /></div><span className="stat-label">{label}</span><div className="stat-value">{value}</div><div className="stat-trend">{trendUp ? <ArrowRight size={13} /> : <Activity size={13} />}<span>{trend}</span></div></article>;
}

function initials(value = "") {
  return value.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("");
}

function capitalize(value = "") {
  return value.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default App;
