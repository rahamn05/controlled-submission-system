import { useState } from "react";
import "./App.css";

function App() {
  const [role, setRole] = useState("USER");
  const [deadline, setDeadline] = useState("");
  const [deadlineInput, setDeadlineInput] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submissions, setSubmissions] = useState([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");

  const expired = deadline
    ? new Date() > new Date(deadline)
    : false;

  const submittedCount = submissions.length;
  const pendingCount = submissions.filter(
    (item) => item.status === "Pending"
  ).length;

  const remainingTime = deadline
    ? Math.max(0, new Date(deadline) - new Date())
    : null;

  const formatRemaining = (milliseconds) => {
    if (milliseconds === null) return "Not announced";
    if (milliseconds <= 0) return "Deadline expired";

    const days = Math.floor(milliseconds / 86400000);
    const hours = Math.floor((milliseconds % 86400000) / 3600000);
    const minutes = Math.floor((milliseconds % 3600000) / 60000);

    return `${days}d ${hours}h ${minutes}m`;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (expired) {
      alert("Submission deadline has expired!");
      return;
    }

    if (!title.trim()) {
      alert("Please enter a submission title.");
      return;
    }

    const newSubmission = {
      id: Date.now(),
      title: title.trim(),
      description: description.trim(),
      submittedAt: new Date().toLocaleString(),
      status: "Submitted",
    };

    setSubmissions((previous) => [
      newSubmission,
      ...previous,
    ]);

    setTitle("");
    setDescription("");

    alert("Submission successful!");
    setActiveTab("submissions");
  };

  const handleSetDeadline = (e) => {
    e.preventDefault();

    if (
      !deadlineInput ||
      new Date(deadlineInput) <= new Date()
    ) {
      alert("Please select a future deadline.");
      return;
    }

    setDeadline(deadlineInput);
    alert("Submission deadline updated successfully!");
  };

  const filteredSubmissions = submissions.filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase())
  );

  const navItems =
    role === "ADMIN"
      ? [
          { id: "overview", icon: "▦", label: "Overview" },
          { id: "deadline", icon: "◷", label: "Manage Deadline" },
          { id: "submissions", icon: "▤", label: "All Submissions" },
        ]
      : [
          { id: "overview", icon: "▦", label: "Dashboard" },
          { id: "submit", icon: "＋", label: "Submit Assignment" },
          { id: "submissions", icon: "▤", label: "My Submissions" },
        ];

  const pageTitle = {
    overview: role === "ADMIN" ? "Admin Overview" : "Student Dashboard",
    submit: "Submit Assignment",
    submissions: role === "ADMIN" ? "All Submissions" : "My Submissions",
    deadline: "Deadline Management",
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">CS</div>
          <div>
            <h2>SubmitFlow</h2>
            <span>ACADEMIC PORTAL</span>
          </div>
        </div>

        <div className="sidebar-section">
          <span className="sidebar-label">WORKSPACE</span>

          <nav className="sidebar-nav">
            {navItems.map((item) => (
              <button
                key={item.id}
                className={`nav-item ${
                  activeTab === item.id ? "active" : ""
                }`}
                onClick={() => setActiveTab(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="help-icon">?</div>
            <strong>Need assistance?</strong>
            <p>Contact your administrator for support.</p>
          </div>

          <div className="sidebar-profile">
            <div className="avatar">
              {role === "ADMIN" ? "A" : "S"}
            </div>
            <div className="profile-info">
              <strong>
                {role === "ADMIN" ? "Administrator" : "Student"}
              </strong>
              <span>{role === "ADMIN" ? "Admin Account" : "User Account"}</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace / </span>
            <strong>{pageTitle[activeTab]}</strong>
          </div>

          <div className="topbar-actions">
            <div className="system-status">
              <span className="status-dot"></span>
              System Online
            </div>

            <select
              className="role-select"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setActiveTab("overview");
              }}
            >
              <option value="USER">Student Dashboard</option>
              <option value="ADMIN">Admin Dashboard</option>
            </select>
          </div>
        </header>

        <div className="page-content">
          {activeTab === "overview" && (
            <>
              <section className="welcome-section">
                <div>
                  <span className="eyebrow">
                    {role === "ADMIN" ? "ADMINISTRATION" : "STUDENT PORTAL"}
                  </span>
                  <h1>
                    {role === "ADMIN"
                      ? "Welcome, Administrator"
                      : "Welcome back, Student"} 
                  </h1>
                  <p>
                    {role === "ADMIN"
                      ? "Manage deadlines and monitor student submissions."
                      : "Stay organized and keep your assignments on track."}
                  </p>
                </div>

                <div className="welcome-decoration">✦</div>
              </section>

              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon purple">▤</div>
                  <span>Total Submissions</span>
                  <h2>{submittedCount}</h2>
                  <small>All recorded submissions</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon blue">◷</div>
                  <span>Pending</span>
                  <h2>{pendingCount}</h2>
                  <small>Awaiting review</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green">✓</div>
                  <span>Submitted</span>
                  <h2>{submittedCount - pendingCount}</h2>
                  <small>Successfully submitted</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon orange">◉</div>
                  <span>Deadline Status</span>
                  <h2 className="status-heading">
                    {expired ? "Closed" : deadline ? "Open" : "Pending"}
                  </h2>
                  <small>
                    {deadline
                      ? new Date(deadline).toLocaleDateString()
                      : "Awaiting announcement"}
                  </small>
                </div>
              </section>

              <section className="content-grid">
                <div className="panel deadline-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">IMPORTANT NOTICE</span>
                      <h2>Submission Deadline</h2>
                    </div>
                    <div className="panel-icon">◷</div>
                  </div>

                  <div className="deadline-time">
                    {formatRemaining(remainingTime)}
                  </div>

                  <p>
                    {deadline
                      ? `Final date: ${new Date(deadline).toLocaleString()}`
                      : "The administrator has not announced a deadline yet."}
                  </p>

                  <div
                    className={`deadline-status ${
                      expired ? "closed" : "open"
                    }`}
                  >
                    <span className="status-dot"></span>
                    {expired
                      ? "Submission period closed"
                      : deadline
                      ? "Submission period active"
                      : "Deadline not announced"}
                  </div>

                  {role === "ADMIN" && (
                    <button
                      className="primary-button"
                      onClick={() => setActiveTab("deadline")}
                    >
                      Manage Deadline →
                    </button>
                  )}

                  {role === "USER" && (
                    <button
                      className="primary-button"
                      onClick={() => setActiveTab("submit")}
                      disabled={expired}
                    >
                      Submit Assignment →
                    </button>
                  )}
                </div>

                <div className="panel quick-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">QUICK ACCESS</span>
                      <h2>Quick Actions</h2>
                    </div>
                    <div className="panel-icon">✦</div>
                  </div>

                  <button
                    className="quick-action"
                    onClick={() =>
                      setActiveTab(
                        role === "ADMIN" ? "deadline" : "submit"
                      )
                    }
                  >
                    <span className="quick-icon">＋</span>
                    <span>
                      <strong>
                        {role === "ADMIN"
                          ? "Configure Deadline"
                          : "New Submission"}
                      </strong>
                      <small>
                        {role === "ADMIN"
                          ? "Set a new submission cut-off"
                          : "Submit your assignment"}
                      </small>
                    </span>
                    <span className="arrow">→</span>
                  </button>

                  <button
                    className="quick-action"
                    onClick={() => setActiveTab("submissions")}
                  >
                    <span className="quick-icon">▤</span>
                    <span>
                      <strong>View Submissions</strong>
                      <small>Track assignment activity</small>
                    </span>
                    <span className="arrow">→</span>
                  </button>
                </div>
              </section>

              <section className="panel recent-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">ACTIVITY</span>
                    <h2>Recent Submissions</h2>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => setActiveTab("submissions")}
                  >
                    View all →
                  </button>
                </div>

                {submissions.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">▤</div>
                    <h3>No submissions yet</h3>
                    <p>Your assignment activity will appear here.</p>
                  </div>
                ) : (
                  submissions.slice(0, 5).map((item) => (
                    <div className="submission-row" key={item.id}>
                      <div className="file-icon">▧</div>
                      <div className="submission-details">
                        <strong>{item.title}</strong>
                        <span>{item.submittedAt}</span>
                      </div>
                      <span className="badge submitted">{item.status}</span>
                    </div>
                  ))
                )}
              </section>
            </>
          )}

          {activeTab === "submit" && role === "USER" && (
            <section className="panel form-panel">
              <div className="section-intro">
                <span className="eyebrow">ASSIGNMENT WORKSPACE</span>
                <h1>Submit Your Assignment</h1>
                <p>Complete the details below to submit your academic work.</p>
              </div>

              <div className="notice-box">
                <span>◷</span>
                <div>
                  <strong>Submission deadline</strong>
                  <p>
                    {deadline
                      ? new Date(deadline).toLocaleString()
                      : "Not announced yet"}
                  </p>
                </div>
                <span className={`badge ${expired ? "closed" : "submitted"}`}>
                  {expired ? "Closed" : "Open"}
                </span>
              </div>

              <form className="submission-form" onSubmit={handleSubmit}>
                <div className="field-group">
                  <label>Assignment Title *</label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Data Structures Assignment"
                    required
                    disabled={expired}
                  />
                </div>

                <div className="field-group">
                  <label>Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide a brief description of your assignment..."
                    rows="6"
                    disabled={expired}
                  />
                </div>

                <div className="form-footer">
                  <span>* Required fields</span>
                  <button
                    className="primary-button"
                    type="submit"
                    disabled={expired}
                  >
                    Submit Assignment →
                  </button>
                </div>
              </form>
            </section>
          )}

          {activeTab === "deadline" && role === "ADMIN" && (
            <section className="panel form-panel">
              <div className="section-intro">
                <span className="eyebrow">ADMINISTRATION</span>
                <h1>Manage Submission Deadline</h1>
                <p>Set the official cut-off date and time for submissions.</p>
              </div>

              <div className="notice-box">
                <span>◷</span>
                <div>
                  <strong>Current deadline</strong>
                  <p>
                    {deadline
                      ? new Date(deadline).toLocaleString()
                      : "No deadline configured"}
                  </p>
                </div>
                <span className={`badge ${expired ? "closed" : "submitted"}`}>
                  {expired ? "Expired" : deadline ? "Active" : "Not set"}
                </span>
              </div>

              <form className="submission-form" onSubmit={handleSetDeadline}>
                <div className="field-group">
                  <label>New deadline *</label>
                  <input
                    type="datetime-local"
                    value={deadlineInput}
                    onChange={(e) => setDeadlineInput(e.target.value)}
                    required
                  />
                </div>

                <div className="form-footer">
                  <span>Choose a future date and time.</span>
                  <button className="primary-button" type="submit">
                    Save Deadline →
                  </button>
                </div>
              </form>
            </section>
          )}

          {activeTab === "submissions" && (
            <section className="panel submissions-panel">
              <div className="section-intro">
                <span className="eyebrow">RECORD MANAGEMENT</span>
                <h1>
                  {role === "ADMIN" ? "All Submissions" : "My Submissions"}
                </h1>
                <p>
                  {role === "ADMIN"
                    ? "Review and monitor all recorded assignments."
                    : "View your submitted assignment records."}
                </p>
              </div>

              <div className="table-toolbar">
                <input
                  className="search-input"
                  placeholder="Search assignments..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <span className="record-count">
                  {filteredSubmissions.length} records
                </span>
              </div>

              {filteredSubmissions.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">▤</div>
                  <h3>No matching submissions</h3>
                  <p>Try another search or submit a new assignment.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="submission-table">
                    <thead>
                      <tr>
                        <th>Assignment</th>
                        <th>Description</th>
                        <th>Submitted At</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSubmissions.map((item) => (
                        <tr key={item.id}>
                          <td><strong>{item.title}</strong></td>
                          <td>{item.description || "—"}</td>
                          <td>{item.submittedAt}</td>
                          <td>
                            <span className="badge submitted">
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          <footer className="footer">
            <span>© 2026 SubmitFlow. Academic Submission Portal.</span>
            <span>Designed for smarter academic management.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;