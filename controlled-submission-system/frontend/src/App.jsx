import React, { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5000/api";

function App() {
  const today =new Date();
  const minData = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const [token, setToken] = useState(
    sessionStorage.getItem("submitflow_token") || ""
  );

  const [user, setUser] = useState(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [students, setStudents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  const [studentForm, setStudentForm] = useState({
    name: "",
    email: "",
    password: "",
    studentId: ""
  });

  const [assignmentForm, setAssignmentForm] = useState({
    title: "",
    description: "",
    deadline: ""
  });

  const [selectedAssignment, setSelectedAssignment] = useState("");
  const [description, setDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);

  const [page, setPage] = useState("dashboard");
  const [loading, setLoading] = useState(false);

  async function api(path, options = {}) {
    const headers = {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    };

    const response = await fetch(`${API}${path}`, {
      ...options,
      headers
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Request failed");
    }

    return data;
  }

  async function login(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      sessionStorage.setItem("submitflow_token", data.token);
      setToken(data.token);
      setUser(data.user);
      setLoginPassword("");
      setMessage("Welcome to SubmitFlow!");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    sessionStorage.removeItem("submitflow_token");
    setToken("");
    setUser(null);
    setStudents([]);
    setAssignments([]);
    setSubmissions([]);
    setPage("dashboard");
    setMessage("");
  }

  async function loadData() {
    try {
      const me = await api("/auth/me");
      setUser(me);

      const [assignmentData, submissionData] = await Promise.all([
        api("/assignments"),
        api("/submissions")
      ]);

      setAssignments(assignmentData);
      setSubmissions(submissionData);

      if (me.role === "admin") {
        const studentData = await api("/users");
        setStudents(studentData);
      }
    } catch (err) {
      logout();
      setError(err.message);
    }
  }

  useEffect(() => {
    if (token) loadData();
  }, [token]);

  async function createStudent(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      await api("/users", {
        method: "POST",
        body: JSON.stringify(studentForm)
      });

      setStudentForm({
        name: "",
        email: "",
        password: "",
        studentId: ""
      });

      setMessage("Student account created successfully.");
      setStudents(await api("/users"));
    } catch (err) {
      setError(err.message);
    }
  }

  async function createAssignment(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      await api("/assignments", {
        method: "POST",
        body: JSON.stringify(assignmentForm)
      });

      setAssignmentForm({
        title: "",
        description: "",
        deadline: ""
      });

      setMessage("Assignment created successfully.");
      setAssignments(await api("/assignments"));
    } catch (err) {
      setError(err.message);
    }
  }

  async function submitAssignment(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!selectedAssignment || !selectedFile) {
      setError("Choose an assignment and PDF file.");
      return;
    }

    const formData = new FormData();
    formData.append("assignmentId", selectedAssignment);
    formData.append("description", description);
    formData.append("pdf", selectedFile);

    try {
      await api("/submissions", {
        method: "POST",
        body: formData
      });

      setMessage("Assignment submitted successfully!");
      setSelectedFile(null);
      setDescription("");
      setSubmissions(await api("/submissions"));
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateStudent(student) {
    try {
      await api(`/users/${student._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ active: !student.active })
      });

      setStudents(await api("/users"));
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateSubmission(id, status) {
    try {
      await api(`/submissions/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });

      setSubmissions(await api("/submissions"));
      setMessage("Submission status updated.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function downloadFile(id, fileName) {
    try {
      const response = await fetch(
        `${API}/submissions/${id}/download`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Download failed");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = fileName || "assignment.pdf";
      link.click();

      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!token || !user) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={login}>
          <div className="logo">SF</div>
          <h1>SubmitFlow</h1>
          <p>Academic Submission Portal</p>

          <h2>Welcome Back</h2>
          <label>Email Address</label>
          <input
            type="email"
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            placeholder="Enter your email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={loginPassword}
            onChange={(e) => setLoginPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />

          {error && <div className="alert error">{error}</div>}

          <button className="primary-button" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>

          <small>
            Student accounts are provided by the administrator.
          </small>
        </form>
      </div>
    );
  }

  const isAdmin = user.role === "admin";

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <h2>🔴 SubmitFlow</h2>
        <p className="sidebar-caption">ACADEMIC PORTAL</p>

        <button onClick={() => setPage("dashboard")}>
          ▦ Dashboard
        </button>

        {isAdmin && (
          <>
            <button onClick={() => setPage("students")}>
              👥 Manage Students
            </button>
            <button onClick={() => setPage("create-assignment")}>
              + Create Assignment
            </button>
          </>
        )}

        {!isAdmin && (
          <button onClick={() => setPage("submit")}>
            + Submit Assignment
          </button>
        )}

        <button onClick={() => setPage("submissions")}>
          ▤ My Submissions
        </button>

        <div className="sidebar-bottom">
          <strong>{user.name}</strong>
          <span>{isAdmin ? "Administrator" : "Student"}</span>
          <button className="logout-button" onClick={logout}>
            Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span>WORKSPACE</span>
            <h2>{isAdmin ? "Admin Dashboard" : "Student Dashboard"}</h2>
          </div>
          <span className="role-badge">
            {isAdmin ? "ADMIN" : "STUDENT"}
          </span>
        </header>

        {error && <div className="alert error">{error}</div>}
        {message && <div className="alert success">{message}</div>}

        {page === "dashboard" && (
          <>
            <h1>Welcome, {user.name}</h1>
            <p>Here is your SubmitFlow workspace.</p>

            <div className="stats-grid">
              <div className="stat-card">
                <span>{isAdmin ? "Total Students" : "Available Assignments"}</span>
                <h2>{isAdmin ? students.length : assignments.length}</h2>
              </div>

              <div className="stat-card">
                <span>{isAdmin ? "All Submissions" : "My Submissions"}</span>
                <h2>{submissions.length}</h2>
              </div>

              <div className="stat-card">
                <span>{isAdmin ? "Active Assignments" : "Account Status"}</span>
                <h2>{isAdmin ? assignments.length : "Active"}</h2>
              </div>
            </div>

            <div className="panel">
              <h2>Quick Information</h2>
              <p>Name: {user.name}</p>
              <p>Email: {user.email}</p>
              <p>Role: {user.role}</p>
              {user.studentId && <p>Student ID: {user.studentId}</p>}
            </div>
          </>
        )}

        {page === "students" && isAdmin && (
          <section className="panel">
            <h1>Manage Students</h1>

            <form className="form-grid" onSubmit={createStudent}>
              <input
                placeholder="Student Name"
                value={studentForm.name}
                onChange={(e) => setStudentForm({
                  ...studentForm, name: e.target.value
                })}
                required
              />

              <input
                type="email"
                placeholder="Student Email"
                value={studentForm.email}
                onChange={(e) => setStudentForm({
                  ...studentForm, email: e.target.value
                })}
                required
              />

              <input
                placeholder="Student ID"
                value={studentForm.studentId}
                onChange={(e) => setStudentForm({
                  ...studentForm, studentId: e.target.value
                })}
                required
              />

              <input
                type="password"
                placeholder="Temporary Password (minimum 8 characters)"
                value={studentForm.password}
                onChange={(e) => setStudentForm({
                  ...studentForm, password: e.target.value
                })}
                minLength="8"
                required
              />

              <button className="primary-button">
                Create Student Account
              </button>
            </form>

            <h2>Registered Students ({students.length})</h2>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Student ID</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {students.map((student) => (
                    <tr key={student._id}>
                      <td>{student.name}</td>
                      <td>{student.studentId}</td>
                      <td>{student.email}</td>
                      <td>{student.active ? "Active" : "Disabled"}</td>
                      <td>
                        <button
                          className="small-button"
                          onClick={() => updateStudent(student)}
                        >
                          {student.active ? "Disable" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {page === "create-assignment" && isAdmin && (
          <section className="panel">
            <h1>Create Assignment</h1>

            <form className="form-grid" onSubmit={createAssignment}>
              <input
                placeholder="Assignment Title"
                value={assignmentForm.title}
                onChange={(e) => setAssignmentForm({
                  ...assignmentForm, title: e.target.value
                })}
                required
              />

              <textarea
                placeholder="Assignment Description"
                value={assignmentForm.description}
                onChange={(e) => setAssignmentForm({
                  ...assignmentForm, description: e.target.value
                })}
              />

             <label className="form-label">Submission Deadline</label>

<input
  type="date"
  className="form-input"
  value={assignmentForm.deadline}
  min={minData}
  onChange={(e) =>
    setAssignmentForm({
      ...assignmentForm,
      deadline: e.target.value,
    })
  }
  required
/>

              <button className="primary-button">
                Publish Assignment
              </button>
            </form>
          </section>
        )}

        {page === "submit" && !isAdmin && (
          <section className="panel">
            <h1>Submit Your Assignment</h1>

            <form className="form-grid" onSubmit={submitAssignment}>
              <label>Select Assignment</label>
              <select
                value={selectedAssignment}
                onChange={(e) => setSelectedAssignment(e.target.value)}
                required
              >
                <option value="">Choose assignment</option>
                {assignments.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.title} — Deadline: {new Date(a.deadline).toLocaleString()}
                  </option>
                ))}
              </select>

              <label>Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter your description"
              />

              <label>Upload PDF (maximum 10 MB)</label>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={(e) => setSelectedFile(e.target.files[0])}
                required
              />

              {selectedFile && (
                <p>Selected: {selectedFile.name}</p>
              )}

              <button className="primary-button">
                Submit Assignment
              </button>
            </form>
          </section>
        )}

        {page === "submissions" && (
          <section className="panel">
            <h1>{isAdmin ? "All Student Submissions" : "My Submissions"}</h1>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {isAdmin && <th>Student</th>}
                    <th>Assignment</th>
                    <th>Uploaded File</th>
                    <th>Submitted At</th>
                    <th>Status</th>
                    <th>Download</th>
                    {isAdmin && <th>Review</th>}
                  </tr>
                </thead>

                <tbody>
                  {submissions.map((s) => (
                    <tr key={s._id}>
                      {isAdmin && (
                        <td>
                          {s.student?.name}
                          <br />
                          <small>{s.student?.studentId}</small>
                        </td>
                      )}

                      <td>{s.assignment?.title || s.title}</td>
                      <td>{s.originalFileName || "No file"}</td>
                      <td>{new Date(s.createdAt).toLocaleString()}</td>
                      <td>{s.status}</td>

                      <td>
                        {s.filePath && (
                          <button
                            className="small-button"
                            onClick={() => downloadFile(
                              s._id,
                              s.originalFileName
                            )}
                          >
                            Download
                          </button>
                        )}
                      </td>

                      {isAdmin && (
                        <td>
                          <select
                            value={s.status}
                            onChange={(e) => updateSubmission(
                              s._id, e.target.value
                            )}
                          >
                            <option>Submitted</option>
                            <option>Reviewed</option>
                            <option>Rejected</option>
                          </select>
                        </td>
                      )}
                    </tr>
                  ))}

                  {submissions.length === 0 && (
                    <tr>
                      <td colSpan={isAdmin ? 7 : 5}>
                        No submissions found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;