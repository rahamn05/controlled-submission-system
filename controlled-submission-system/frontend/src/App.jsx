import React from "react";
import {
  useNavigate,
  useLocation
} from "react-router-dom";
import {
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";

import {
  LayoutDashboard,
  Users,
  BookOpen,
  FileText,
  Upload,
  LogOut,
  GraduationCap,
  Plus,
  Search,
  Menu,
  X,
  Download,
  ShieldCheck,
  CalendarDays,
  FileCheck2,
  Clock3,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

import "./App.css";

const API = "http://localhost:5000/api";
const TOKEN_KEY = "submitflow_token";

function getLocalDateTime() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
}

function getGraduationCountdown(deleteDate) {
  if (!deleteDate) return "Deletion date unavailable";

  const remaining = new Date(deleteDate).getTime() - Date.now();

  if (Number.isNaN(remaining)) return "Deletion date unavailable";
  if (remaining <= 0) return "Deletion pending";

  return `${Math.ceil(remaining / 86400000)} days remaining`;
}

function getUserName(user) {
  return user?.name || user?.fullName || user?.email || "User";
}

function StatusBadge({ status }) {
  const normalized = String(status || "pending").toLowerCase();

  let className = "status-badge status-amber";

  if (["active", "approved", "reviewed", "submitted", "completed"].includes(normalized)) {
    className = "status-badge status-green";
  } else if (normalized === "graduated") {
    className = "status-badge status-graduated";
  } else if (["rejected", "inactive", "failed"].includes(normalized)) {
    className = "status-badge status-red";
  }

  return (
    <span className={className}>
      {normalized.charAt(0).toUpperCase() + normalized.slice(1)}
    </span>
  );
}

function EmptyRow({ colSpan, children = "No records found." }) {
  return (
    <tr>
      <td className="empty-row" colSpan={colSpan}>
        {children}
      </td>
    </tr>
  );
}
function toDateTimeInput(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}
function App() {
  const navigate = useNavigate();
const location = useLocation();
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_KEY) || ""
  );

  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(
    Boolean(localStorage.getItem(TOKEN_KEY))
  );

  const pagePaths = {
  dashboard: "/dashboard",
  students: "/students",
  assignments: "/assignments",
  submissions: "/submissions"
};

const pathPages = {
  "/": "dashboard",
  "/dashboard": "dashboard",
  "/students": "students",
  "/assignments": "assignments",
  "/submissions": "submissions"
};

const [page, setPage] = useState(
  pathPages[location.pathname] || "dashboard"
);

useEffect(() => {
  const nextPage = pathPages[location.pathname];

  const isAssignmentDetail =
    /^\/assignments\/[^/]+$/.test(location.pathname);

  if (nextPage) {
    setPage(nextPage);
  } else if (isAssignmentDetail) {
    setPage("assignments");
  } else if (location.pathname !== "/profile") {
    navigate("/dashboard", { replace: true });
  }
}, [location.pathname, navigate]);
  // Navigate between sections using browser history
const navigatePage = (nextPage) => {
  if (!pagePaths[nextPage]) return;
  if (nextPage === "students" && !isAdmin) return;
  if (nextPage === page) return;

  setMenuOpen(false);

  navigate(pagePaths[nextPage]);

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
};
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [students, setStudents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  const [search, setSearch] = useState("");

  const [graduateTarget, setGraduateTarget] = useState(null);
  const [graduationLoading, setGraduationLoading] = useState(false);

  const [loginData, setLoginData] = useState({
    email: "",
    password: ""
  });

  const [studentData, setStudentData] = useState({
    name: "",
    email: "",
    studentId: "",
    password: ""
  });

  const [assignmentData, setAssignmentData] = useState({
    title: "",
    description: "",
    deadline: ""
  });
  const [editingDeadline, setEditingDeadline] = useState(false);
const [deadlineValue, setDeadlineValue] = useState("");

  const [submissionData, setSubmissionData] = useState({
    assignmentId: "",
    file: null
  });
  const assignmentDetailMatch =
  location.pathname.match(/^\/assignments\/([^/]+)$/);

const selectedAssignmentId = assignmentDetailMatch
  ? assignmentDetailMatch[1]
  : null;

const selectedAssignment = assignments.find(
  (assignment) => assignment._id === selectedAssignmentId
);

const selectedAssignmentSubmissions = submissions.filter(
  (submission) => {
    const submissionAssignmentId =
      submission.assignment?._id || submission.assignment;

    return String(submissionAssignmentId) ===
      String(selectedAssignmentId);
  }
);

  const isAdmin = String(user?.role || "").toLowerCase() === "admin";

  const request = useCallback(async (path, options = {}) => {
    const headers = { ...(options.headers || {}) };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const isForm = options.body instanceof FormData;

    if (options.body && !isForm && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${API}${path}`, {
      ...options,
      headers
    });

    const contentType = response.headers.get("content-type") || "";

    const data = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        setToken("");
        setUser(null);
      }

      throw new Error(
        data?.message ||
        data?.error ||
        (typeof data === "string" ? data : "Request failed.")
      );
    }

    return data;
  }, [token]);

  const showMessage = (message, type = "success") => {
    if (type === "error") {
      setError(message);
      setSuccess("");
    } else {
      setSuccess(message);
      setError("");
    }

    window.setTimeout(() => {
      setError("");
      setSuccess("");
    }, 4500);
  };

  const loadData = useCallback(async () => {
    if (!token) return;

    setLoading(true);

    try {
      const [assignmentResult, submissionResult] = await Promise.all([
        request("/assignments"),
        request("/submissions")
      ]);

      setAssignments(
        Array.isArray(assignmentResult)
          ? assignmentResult
          : assignmentResult.assignments || []
      );

      setSubmissions(
        Array.isArray(submissionResult)
          ? submissionResult
          : submissionResult.submissions || []
      );

      if (String(user?.role || "").toLowerCase() === "admin") {
        const usersResult = await request("/users");

        setStudents(
          Array.isArray(usersResult)
            ? usersResult
            : usersResult.users || []
        );
      }
    } catch (err) {
      showMessage(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [token, request, user?.role]);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      if (!token) {
        setAuthChecking(false);
        return;
      }

      try {
        const result = await request("/auth/me");

        if (active) {
          setUser(result.user || result);
        }
      } catch {
        if (active) {
          localStorage.removeItem(TOKEN_KEY);
          setToken("");
          setUser(null);
        }
      } finally {
        if (active) {
          setAuthChecking(false);
        }
      }
    }

    verifySession();

    return () => {
      active = false;
    };
  }, [token, request]);

  useEffect(() => {
    if (user && token) {
      loadData();
    }
  }, [user, token, loadData]);

  const handleLogin = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const result = await request("/auth/login", {
        method: "POST",
        body: JSON.stringify(loginData)
      });

      const receivedToken = result.token || result.accessToken;
      const receivedUser = result.user || result;

      if (!receivedToken) {
        throw new Error(
          "The login response did not include an authentication token."
        );
      }

      localStorage.setItem(TOKEN_KEY, receivedToken);

      setToken(receivedToken);
      setUser(receivedUser);
window.history.replaceState(
  { submitflow: true, page: "dashboard" },
  "",
  window.location.pathname + window.location.search + window.location.hash
);

setPage("dashboard");

      setLoginData({
        email: "",
        password: ""
      });

      showMessage("Welcome to SubmitFlow.");
    } catch (err) {
      showMessage(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);

    setToken("");
    setUser(null);

    setStudents([]);
    setAssignments([]);
    setSubmissions([]);

 window.history.replaceState(
  null,
  "",
  window.location.pathname + window.location.search + window.location.hash
);

setPage("dashboard");
  };

  const createStudent = async (event) => {
    event.preventDefault();

    try {
      await request("/users", {
        method: "POST",
        body: JSON.stringify(studentData)
      });

      setStudentData({
        name: "",
        email: "",
        studentId: "",
        password: ""
      });

      await loadData();

      showMessage("Student account created.");
    } catch (err) {
      showMessage(err.message, "error");
    }
  };

  const toggleStudentStatus = async (student) => {
    try {
      const nextStatus =
        student.status === "inactive" || student.isActive === false
          ? "active"
          : "inactive";

      await request(`/users/${student._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          isActive: nextStatus === "active"
        })
      });

      await loadData();

      showMessage(`${getUserName(student)} is now ${nextStatus}.`);
    } catch (err) {
      showMessage(err.message, "error");
    }
  };

  const graduateStudent = async () => {
    if (!graduateTarget) return;

    setGraduationLoading(true);

    try {
      await request(`/users/${graduateTarget._id}/graduate`, {
        method: "PATCH"
      });

      const name = getUserName(graduateTarget);

      setGraduateTarget(null);

      await loadData();

      showMessage(`${name} has been marked as graduated.`);
    } catch (err) {
      showMessage(err.message, "error");
    } finally {
      setGraduationLoading(false);
    }
  };

  const createAssignment = async (event) => {
    event.preventDefault();

    try {
      await request("/assignments", {
        method: "POST",
        body: JSON.stringify({
          ...assignmentData,
          deadline: assignmentData.deadline
            ? new Date(assignmentData.deadline).toISOString()
            : ""
        })
      });

      setAssignmentData({
        title: "",
        description: "",
        deadline: ""
      });

      await loadData();

      showMessage("Assignment created.");
    } catch (err) {
      showMessage(err.message, "error");
    }
  };
const updateAssignmentDeadline = async (event) => {
  event.preventDefault();

  if (!selectedAssignmentId || !deadlineValue) {
    return showMessage("Please select a valid deadline.", "error");
  }

  const newDeadline = new Date(deadlineValue);

  if (Number.isNaN(newDeadline.getTime())) {
    return showMessage("Invalid deadline.", "error");
  }

  if (newDeadline <= new Date()) {
    return showMessage("Please select a future date and time.", "error");
  }

  try {
    await request(`/assignments/${selectedAssignmentId}`, {
      method: "PATCH",
      body: JSON.stringify({
        deadline: newDeadline.toISOString()
      })
    });

    await loadData();

    setEditingDeadline(false);
    showMessage("Assignment deadline updated successfully.");
  } catch (err) {
    showMessage(err.message, "error");
  }
};
  const submitPdf = async (event) => {
    event.preventDefault();

    if (!submissionData.file) {
      return showMessage("Choose a PDF file first.", "error");
    }

    if (
      submissionData.file.type !== "application/pdf" &&
      !submissionData.file.name.toLowerCase().endsWith(".pdf")
    ) {
      return showMessage("Only PDF files are allowed.", "error");
    }

    const body = new FormData();

    body.append("assignmentId", submissionData.assignmentId);
    body.append("pdf", submissionData.file);

    try {
      await request("/submissions", {
        method: "POST",
        body
      });

      setSubmissionData({
        assignmentId: "",
        file: null
      });

      event.target.reset();

      await loadData();

      showMessage("PDF submitted successfully.");
    } catch (err) {
      showMessage(err.message, "error");
    }
  };

  const updateSubmissionStatus = async (submissionId, status) => {
    try {
      await request(`/submissions/${submissionId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });

      await loadData();

      showMessage("Submission status updated.");
    } catch (err) {
      showMessage(err.message, "error");
    }
  };

  const downloadSubmission = async (submission) => {
    try {
      const fileUrl =
        submission.fileUrl ||
        submission.filePath ||
        submission.url;

      if (!fileUrl) {
        throw new Error("No download link is available for this submission.");
      }

      const absoluteUrl = fileUrl.startsWith("http")
        ? fileUrl
        : `http://localhost:5000${fileUrl.startsWith("/") ? "" : "/"}${fileUrl}`;

      const response = await fetch(absoluteUrl, {
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {}
      });

      if (!response.ok) {
        throw new Error("Unable to download this PDF.");
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = objectUrl;
      link.download =
        submission.fileName ||
        submission.originalName ||
        "submission.pdf";

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      showMessage(err.message, "error");
    }
  };

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const query = search.toLowerCase();

      return [
        student.name,
        student.fullName,
        student.email,
        student.studentId
      ].some((value) =>
        String(value || "").toLowerCase().includes(query)
      );
    });
  }, [students, search]);

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((submission) => {
      const query = search.toLowerCase();

      return [
        submission.student?.name,
        submission.studentName,
        submission.assignment?.title,
        submission.assignmentTitle,
        submission.status
      ].some((value) =>
        String(value || "").toLowerCase().includes(query)
      );
    });
  }, [submissions, search]);

  const stats = [
    {
      label: "Total students",
      value: students.length,
      icon: Users,
      tone: "blue"
    },
    {
      label: "Assignments",
      value: assignments.length,
      icon: BookOpen,
      tone: "purple"
    },
    {
      label: "Submissions",
      value: submissions.length,
      icon: FileText,
      tone: "green"
    },
    {
      label: "Pending review",
      value: submissions.filter(
        (s) => String(s.status || "pending").toLowerCase() === "pending"
      ).length,
      icon: Clock3,
      tone: "amber"
    }
  ];

  if (authChecking) {
    return (
      <div className="loading-screen">
        <div className="loader" />
        <p>Checking your session…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="login-page">
        <div className="login-decoration">
          <div className="login-decoration-circle circle-one" />
          <div className="login-decoration-circle circle-two" />

          <div className="login-decoration-content">
            <div className="brand-mark large">
              <ShieldCheck size={28} />
            </div>

            <h1>SubmitFlow</h1>

            <p>
              One place for assignments, submissions and academic progress.
            </p>
          </div>
        </div>

        <div className="login-side">
          <form className="login-card" onSubmit={handleLogin}>
            <span className="eyebrow">WELCOME BACK</span>

            <h2>Sign in to your account</h2>

            <p className="muted">
              Enter your credentials to continue.
            </p>

            {error && (
              <div className="alert error">
                <AlertCircle size={17} />
                {error}
              </div>
            )}

            <label className="form-field">
              <span>Email address</span>

              <input
                type="email"
                required
                value={loginData.email}
                onChange={(e) =>
                  setLoginData({
                    ...loginData,
                    email: e.target.value
                  })
                }
                placeholder="you@example.com"
              />
            </label>

            <label className="form-field">
              <span>Password</span>

              <input
                type="password"
                required
                value={loginData.password}
                onChange={(e) =>
                  setLoginData({
                    ...loginData,
                    password: e.target.value
                  })
                }
                placeholder="Enter your password"
              />
            </label>

            <button className="primary-button full-button" disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
            </button>

            <div className="login-footer">
              Secure academic submission portal
            </div>
          </form>
        </div>
      </div>
    );
  }
  // Separate profile page
  if (location.pathname === "/profile") {
    const goBack = () => {
      if (location.state?.from) {
        navigate(-1);
      } else {
        navigate("/");
      }
    };

    return (
      <div className="profile-page">
        <header className="profile-page-header">
          <div className="profile-page-brand">
            <div className="brand-mark">
              <ShieldCheck size={21} />
            </div>
            <span>SubmitFlow</span>
          </div>

          <button
            className="profile-back-button"
            onClick={goBack}
          >
            <LayoutDashboard size={17} />
            Back to Dashboard
          </button>
        </header>

        <main className="profile-page-content">
          <div className="profile-page-heading">
            <span className="eyebrow">ACCOUNT SETTINGS</span>
            <h1>My Profile</h1>
            <p>View your personal and account information.</p>
          </div>

          <section className="profile-main-card">
            <div className="profile-identity">
              <div className="profile-avatar-large">
                {getUserName(user).charAt(0).toUpperCase()}
              </div>

              <div>
                <h2>{getUserName(user)}</h2>
                <p>{user.email || "Email unavailable"}</p>
                <StatusBadge
                  status={
                    user.status ||
                    (user.isActive === false ? "inactive" : "active")
                  }
                />
              </div>
            </div>

            <div className="profile-section-title">
              <h3>Personal Information</h3>
              <p>Your registered account details</p>
            </div>

            <div className="profile-information-grid">
              <div className="profile-information-item">
                <span>Full Name</span>
                <strong>{getUserName(user)}</strong>
              </div>

              <div className="profile-information-item">
                <span>Email Address</span>
                <strong>{user.email || "Not available"}</strong>
              </div>

              <div className="profile-information-item">
                <span>Account Role</span>
                <strong>
                  {isAdmin ? "Administrator" : "Student"}
                </strong>
              </div>

              {user.studentId && (
                <div className="profile-information-item">
                  <span>Student ID</span>
                  <strong>{user.studentId}</strong>
                </div>
              )}

              {user.rollNumber && (
                <div className="profile-information-item">
                  <span>Roll Number</span>
                  <strong>{user.rollNumber}</strong>
                </div>
              )}

              {user.department && (
                <div className="profile-information-item">
                  <span>Department</span>
                  <strong>{user.department}</strong>
                </div>
              )}

              {user.phone && (
                <div className="profile-information-item">
                  <span>Phone Number</span>
                  <strong>{user.phone}</strong>
                </div>
              )}

              {user.createdAt && (
                <div className="profile-information-item">
                  <span>Account Created</span>
                  <strong>{formatDate(user.createdAt)}</strong>
                </div>
              )}

              {user.lastLoginAt && (
                <div className="profile-information-item">
                  <span>Last Login</span>
                  <strong>{formatDate(user.lastLoginAt)}</strong>
                </div>
              )}

              {user.graduatedAt && (
                <>
                  <div className="profile-information-item">
                    <span>Graduation Date</span>
                    <strong>{formatDate(user.graduatedAt)}</strong>
                  </div>

                  <div className="profile-information-item">
                    <span>Scheduled Data Deletion</span>
                    <strong>{formatDate(user.retentionDeleteAt)}</strong>
                  </div>
                </>
              )}
            </div>

            <div className="profile-bottom">
              <button
                className="primary-button"
                onClick={goBack}
              >
                <LayoutDashboard size={17} />
                Return to Dashboard
              </button>
            </div>
          </section>
        </main>
      </div>
    );
  }

  const navItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: LayoutDashboard
    },
    ...(isAdmin
      ? [{ id: "students", label: "Students", icon: Users }]
      : []),
    {
      id: "assignments",
      label: "Assignments",
      icon: BookOpen
    },
    {
      id: "submissions",
      label: "Submissions",
      icon: FileText
    }
  ];
  const availablePages = isAdmin
  ? ["dashboard", "students", "assignments", "submissions"]
  : ["dashboard", "assignments", "submissions"];

const currentIndex = availablePages.indexOf(page);

  return (
    <div className="app-layout">
      {graduateTarget && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget &&
              !graduationLoading
            ) {
              setGraduateTarget(null);
            }
          }}
        >
          <div
            className="graduation-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="graduation-title"
          >
            <div className="modal-icon">
              <GraduationCap size={30} />
            </div>

            <h2 id="graduation-title">Confirm Graduation</h2>

            <p>
              Are you sure you want to mark{" "}
              <strong>{getUserName(graduateTarget)}</strong> as graduated?
            </p>

            <div className="graduation-notice">
              <strong>What happens next?</strong>

              <ul>
                <li>
                  The student's login should be disabled immediately by the backend.
                </li>
                <li>
                  Uploaded PDFs and submission records are retained for six calendar months.
                </li>
                <li>
                  After six months, the student's account, PDFs and submission records are scheduled for permanent deletion.
                </li>
              </ul>
            </div>

            <div className="modal-actions">
              <button
                className="cancel-button"
                onClick={() => setGraduateTarget(null)}
                disabled={graduationLoading}
              >
                Cancel
              </button>

              <button
                className="graduate-confirm-button"
                onClick={graduateStudent}
                disabled={graduationLoading}
              >
                {graduationLoading
                  ? "Processing…"
                  : "Confirm Graduation"}
              </button>
            </div>
          </div>
        </div>
      )}

      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <ShieldCheck size={21} />
          </div>

          <span>SubmitFlow</span>

          <button
            className="mobile-close"
            onClick={() => setMenuOpen(false)}
          >
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-item ${page === id ? "active" : ""}`}
             onClick={() => navigatePage(id)}
            >
              <Icon size={19} />
              <span>{label}</span>

              {page === id && <span className="nav-indicator" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="avatar">
              {getUserName(user).charAt(0).toUpperCase()}
            </div>

            <div className="user-details">
              <strong>{getUserName(user)}</strong>
              <span>{user.role || "Student"}</span>
            </div>
          </div>

          <button className="logout-button" onClick={logout}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {menuOpen && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-button"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={21} />
            </button>

            <div>
              <div className="breadcrumb">
                Workspace <span>/</span>{" "}
                {navItems.find((item) => item.id === page)?.label || "Dashboard"}
              </div>

              <div className="date-label">
                <CalendarDays size={14} />
                {new Date().toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric"
                })}
              </div>
            </div>
          </div>

          <div className="topbar-right">
            <span className="role-chip">
              {isAdmin ? "Administrator" : "Student"}
            </span>

            <button
  type="button"
  className="topbar-avatar profile-trigger"
  onClick={() =>
    navigate("/profile", {
      state: { from: location.pathname }
    })
  }
  title="My Profile"
  aria-label="Open My Profile"
>
  {getUserName(user).charAt(0).toUpperCase()}
</button>
          </div>
        </header>

        {(error || success) && (
          <div className={`alert ${error ? "error" : "success"}`}>
            {error
              ? <AlertCircle size={17} />
              : <CheckCircle2 size={17} />}

            {error || success}

            <button
              onClick={() => {
                setError("");
                setSuccess("");
              }}
            >
              <X size={15} />
            </button>
          </div>
        )}
<div key={page} className="page-transition">
        {page === "dashboard" && (
          <section>
            <div className="welcome-panel">
              <div>
                <span className="light-eyebrow">YOUR WORKSPACE</span>

                <h1>
                  Good day, {getUserName(user).split(" ")[0]}.
                </h1>

                <p>
                  Here's an overview of your academic submission activity.
                </p>
              </div>

              <div className="welcome-icon">
                <FileCheck2 size={38} />
              </div>
            </div>

            <div className="stats-grid">
              {stats.map(({ label, value, icon: Icon, tone }) => (
                <div className="stat-card" key={label}>
                  <div className={`stat-icon ${tone}`}>
                    <Icon size={20} />
                  </div>

                  <div className="stat-label">{label}</div>
                  <div className="stat-value">{value}</div>
                </div>
              ))}
            </div>

            <div className="content-grid">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Recent submissions</h2>
                    <p>Latest activity in your workspace</p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => navigatePage("submissions")}
                  >
                    View all
                  </button>
                </div>

                <SubmissionTable
                  submissions={submissions.slice(0, 5)}
                  isAdmin={isAdmin}
                  onDownload={downloadSubmission}
                  onStatusChange={updateSubmissionStatus}
                />
              </section>

              <section className="panel quick-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Quick access</h2>
                    <p>Jump to a workspace section</p>
                  </div>
                </div>

                <button
                  className="quick-action"
                  onClick={() => navigatePage("assignments")}
                >
                  <span className="quick-icon">
                    <BookOpen size={18} />
                  </span>

                  <span>
                    <strong>Assignments</strong>
                    <small>View available tasks</small>
                  </span>

                  <span className="quick-arrow">↗</span>
                </button>

                <button
                  className="quick-action"
                  onClick={() => navigatePage("submissions")}
                >
                  <span className="quick-icon">
                    <Upload size={18} />
                  </span>

                  <span>
                    <strong>Submissions</strong>
                    <small>Upload and track PDFs</small>
                  </span>

                  <span className="quick-arrow">↗</span>
                </button>

                {isAdmin && (
                  <button
                    className="quick-action"
                    onClick={() => setPage("students")}
                  >
                    <span className="quick-icon">
                      <Users size={18} />
                    </span>

                    <span>
                      <strong>Students</strong>
                      <small>Manage student accounts</small>
                    </span>

                    <span className="quick-arrow">↗</span>
                  </button>
                )}
              </section>
            </div>
          </section>
        )}

        {page === "students" && isAdmin && (
          <section>
            <div className="page-heading">
              <div>
                <span className="eyebrow">ADMINISTRATION</span>
                <h1>Student management</h1>
                <p>
                  Create accounts and manage student graduation status.
                </p>
              </div>
            </div>

            <section className="panel form-panel">
              <div className="panel-heading">
                <div>
                  <h2>Add a student</h2>
                  <p>Create a new student login account.</p>
                </div>

                <div className="panel-heading-icon">
                  <Plus size={19} />
                </div>
              </div>

              <form className="form-grid" onSubmit={createStudent}>
                <label className="form-field">
                  <span>Student name</span>

                  <input
                    required
                    value={studentData.name}
                    onChange={(e) =>
                      setStudentData({
                        ...studentData,
                        name: e.target.value
                      })
                    }
                    placeholder="Full name"
                  />
                </label>

                <label className="form-field">
                  <span>Student ID</span>

                  <input
                    required
                    value={studentData.studentId}
                    onChange={(e) =>
                      setStudentData({
                        ...studentData,
                        studentId: e.target.value
                      })
                    }
                    placeholder="e.g. IT2026001"
                  />
                </label>

                <label className="form-field">
                  <span>Email address</span>

                  <input
                    type="email"
                    required
                    value={studentData.email}
                    onChange={(e) =>
                      setStudentData({
                        ...studentData,
                        email: e.target.value
                      })
                    }
                    placeholder="student@example.com"
                  />
                </label>

                <label className="form-field">
                  <span>Temporary password</span>

                  <input
                    type="password"
                    required
                    minLength="6"
                    value={studentData.password}
                    onChange={(e) =>
                      setStudentData({
                        ...studentData,
                        password: e.target.value
                      })
                    }
                    placeholder="At least 6 characters"
                  />
                </label>

                <div className="form-actions">
                  <button className="primary-button">
                    <Plus size={17} />
                    Create student
                  </button>
                </div>
              </form>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Registered students</h2>
                  <p>{students.length} student accounts</p>
                </div>

                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Search students…"
                />
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Student ID</th>
                      <th>Email</th>
                      <th>Status</th>
                      <th>Graduation / retention</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredStudents.length ? (
                      filteredStudents.map((student) => {
                        const graduated = Boolean(
                          student.graduatedAt ||
                          student.status === "graduated"
                        );

                        const inactive =
                          student.status === "inactive" ||
                          student.isActive === false;

                        return (
                          <tr key={student._id}>
                            <td>
                              <div className="table-person">
                                <div className="mini-avatar">
                                  {getUserName(student).charAt(0).toUpperCase()}
                                </div>

                                <div>
                                  <strong>{getUserName(student)}</strong>
                                  <span className="table-subtext">
                                    Student
                                  </span>
                                </div>
                              </div>
                            </td>

                            <td>
                              {student.studentId || student.rollNumber || "—"}
                            </td>

                            <td>{student.email || "—"}</td>

                            <td>
                              <StatusBadge
                                status={
                                  graduated
                                    ? "graduated"
                                    : inactive
                                      ? "inactive"
                                      : "active"
                                }
                              />
                            </td>

                            <td>
                              {graduated ? (
                                <div className="graduation-details">
                                  <strong>
                                    Graduated: {formatDate(student.graduatedAt)}
                                  </strong>

                                  <span>
                                    {getGraduationCountdown(student.retentionDeleteAt)}
                                  </span>

                                  <small>
                                    Scheduled deletion:{" "}
                                    {formatDate(student.retentionDeleteAt)}
                                  </small>
                                </div>
                              ) : (
                                <span className="muted">Not graduated</span>
                              )}
                            </td>

                            <td>
                              <div className="student-actions">
                                {graduated ? (
                                  <span className="graduated-label">
                                    Completed
                                  </span>
                                ) : (
                                  <>
                                    <button
                                      className="small-button"
                                      onClick={() => toggleStudentStatus(student)}
                                    >
                                      {inactive ? "Activate" : "Deactivate"}
                                    </button>

                                    <button
                                      className="graduate-button"
                                      onClick={() => setGraduateTarget(student)}
                                    >
                                      <GraduationCap size={15} />
                                      Graduate
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <EmptyRow colSpan={6}>
                        No students match your search.
                      </EmptyRow>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </section>
        )}

       {page === "assignments" && (
  <section>
    {selectedAssignment ? (
      <>
        <div className="page-heading">
          <div>
            <span className="eyebrow">ASSIGNMENT DETAILS</span>
            <h1>{selectedAssignment.title}</h1>
            <p>
              {selectedAssignment.description ||
                "No description provided."}
            </p>
          </div>

          <button
            className="small-button"
            onClick={() => navigate("/assignments")}
          >
            ← Back to Assignments
          </button>
        </div>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Assignment deadline</h2>
              <p>
                Current deadline:{" "}
                {formatDate(selectedAssignment.deadline)}
              </p>
            </div>

            {isAdmin && (
              <button
                className="primary-button"
                onClick={() => {
                  setDeadlineValue(
                    toDateTimeInput(selectedAssignment.deadline)
                  );
                  setEditingDeadline(!editingDeadline);
                }}
              >
                <CalendarDays size={17} />
                {editingDeadline ? "Cancel edit" : "Edit deadline"}
              </button>
            )}
          </div>

          {editingDeadline && isAdmin && (
            <form
              className="form-grid single-column"
              onSubmit={updateAssignmentDeadline}
            >
              <label className="form-field">
                <span>New deadline</span>

                <input
                  type="datetime-local"
                  min={getLocalDateTime()}
                  required
                  value={deadlineValue}
                  onChange={(e) => setDeadlineValue(e.target.value)}
                />
              </label>

              <div className="form-actions">
                <button className="primary-button" type="submit">
                  Save new deadline
                </button>
              </div>
            </form>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>
                {isAdmin
                  ? `${selectedAssignment.title} submissions`
                  : "My submission"}
              </h2>

              <p>
                {selectedAssignmentSubmissions.length} submission records
              </p>
            </div>
          </div>

          <SubmissionTable
            submissions={selectedAssignmentSubmissions}
            isAdmin={isAdmin}
            onDownload={downloadSubmission}
            onStatusChange={updateSubmissionStatus}
          />
        </section>

        {!isAdmin && (
          <button
            className="primary-button"
            onClick={() => navigate("/submissions")}
          >
            <Upload size={17} />
            Go to PDF submission
          </button>
        )}
      </>
    ) : (
      <>
        <div className="page-heading">
          <div>
            <span className="eyebrow">ACADEMIC WORK</span>
            <h1>Assignments</h1>
            <p>
              Select an assignment to view its individual details and submissions.
            </p>
          </div>
        </div>

        {isAdmin && (
          <section className="panel form-panel">
            <div className="panel-heading">
              <div>
                <h2>Create assignment</h2>
                <p>Publish a task for students.</p>
              </div>
            </div>

            <form
              className="form-grid single-column"
              onSubmit={createAssignment}
            >
              <label className="form-field">
                <span>Assignment title</span>
                <input
                  required
                  value={assignmentData.title}
                  onChange={(e) =>
                    setAssignmentData({
                      ...assignmentData,
                      title: e.target.value
                    })
                  }
                  placeholder="Enter assignment title"
                />
              </label>

              <label className="form-field">
                <span>Description</span>
                <textarea
                  rows="3"
                  value={assignmentData.description}
                  onChange={(e) =>
                    setAssignmentData({
                      ...assignmentData,
                      description: e.target.value
                    })
                  }
                  placeholder="Describe the task…"
                />
              </label>

              <label className="form-field">
                <span>Deadline</span>
                <input
                  type="datetime-local"
                  min={getLocalDateTime()}
                  required
                  value={assignmentData.deadline}
                  onChange={(e) =>
                    setAssignmentData({
                      ...assignmentData,
                      deadline: e.target.value
                    })
                  }
                />
              </label>

              <div className="form-actions">
                <button className="primary-button">
                  <Plus size={17} />
                  Publish assignment
                </button>
              </div>
            </form>
          </section>
        )}

        <div className="assignment-grid">
          {assignments.length ? (
            assignments.map((assignment) => (
              <article
                className="assignment-card"
                key={assignment._id}
                onClick={() =>
                  navigate(`/assignments/${assignment._id}`)
                }
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    navigate(`/assignments/${assignment._id}`);
                  }
                }}
              >
                <div className="assignment-icon">
                  <BookOpen size={22} />
                </div>

                <StatusBadge status={assignment.status || "active"} />

                <h3>{assignment.title}</h3>

                <p>
                  {assignment.description || "No description provided."}
                </p>

                <div className="deadline">
                  <CalendarDays size={15} />
                  Deadline: {formatDate(assignment.deadline)}
                </div>

                <div className="form-actions">
                  <span className="text-button">
                    View assignment →
                  </span>
                </div>
              </article>
            ))
          ) : (
            <div className="panel empty-state">
              No assignments are available yet.
            </div>
          )}
        </div>
      </>
    )}
  </section>
)}

        {page === "submissions" && (
          <section>
            <div className="page-heading">
              <div>
                <span className="eyebrow">DOCUMENT CENTER</span>
                <h1>Submissions</h1>
                <p>
                  Upload PDF work and track review status.
                </p>
              </div>
            </div>

            {!isAdmin && (
              <section className="panel form-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Submit your assignment</h2>
                    <p>Upload your completed work as a PDF.</p>
                  </div>

                  <div className="panel-heading-icon">
                    <Upload size={19} />
                  </div>
                </div>

                <form
                  className="form-grid single-column"
                  onSubmit={submitPdf}
                >
                  <label className="form-field">
                    <span>Select assignment</span>

                    <select
                      required
                      value={submissionData.assignmentId}
                      onChange={(e) =>
                        setSubmissionData({
                          ...submissionData,
                          assignmentId: e.target.value
                        })
                      }
                    >
                      <option value="">Choose an assignment</option>

                      {assignments.map((assignment) => (
                        <option
                          value={assignment._id}
                          key={assignment._id}
                        >
                          {assignment.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="upload-area">
                    <Upload size={24} />
                    <strong>Choose a PDF file</strong>
                    <span>PDF format only</span>

                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      required
                      onChange={(e) =>
                        setSubmissionData({
                          ...submissionData,
                          file: e.target.files?.[0] || null
                        })
                      }
                    />

                    {submissionData.file && (
                      <span className="selected-file">
                        {submissionData.file.name}
                      </span>
                    )}
                  </label>

                  <div className="form-actions">
                    <button
                      className="primary-button"
                      disabled={
                        !submissionData.assignmentId ||
                        !submissionData.file
                      }
                    >
                      <Upload size={17} />
                      Submit PDF
                    </button>
                  </div>
                </form>
              </section>
            )}

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>{isAdmin ? "All submissions" : "My submissions"}</h2>
                  <p>{filteredSubmissions.length} submission records</p>
                </div>

                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Search submissions…"
                />
              </div>

              <SubmissionTable
                submissions={filteredSubmissions}
                isAdmin={isAdmin}
                onDownload={downloadSubmission}
                onStatusChange={updateSubmissionStatus}
              />
            </section>
          </section>
        )}
</div>
<div className="page-navigation">
  <button
  className="page-nav-button"
  disabled={page === "dashboard"}
  onClick={() => navigatePage("dashboard")}
>
  ← Previous
</button>

  <span>
    Page {currentIndex + 1} of {availablePages.length}
  </span>

  <button
    className="page-nav-button"
    disabled={currentIndex === availablePages.length - 1}
    onClick={() =>
      navigatePage(availablePages[currentIndex + 1])
    }
  >
    Next →
  </button>
</div>
        {loading && (
          <div className="loading-note">
            <span className="loader small-loader" />
            Updating data…
          </div>
        )}

        <footer className="app-footer">
          © {new Date().getFullYear()} SubmitFlow · Academic submission management
        </footer>
      </main>
    </div>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="search-box">
      <Search size={16} />

      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

function SubmissionTable({
  submissions,
  isAdmin,
  onDownload,
  onStatusChange
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {isAdmin && <th>Student</th>}
            <th>Assignment</th>
            <th>File</th>
            <th>Submitted</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {submissions.length ? (
            submissions.map((submission) => (
              <tr key={submission._id}>
                {isAdmin && (
                  <td>
                    <div className="table-person">
                      <div className="mini-avatar">
                        {String(
                          submission.student?.name ||
                          submission.studentName ||
                          "S"
                        ).charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <strong>
                          {submission.student?.name ||
                            submission.studentName ||
                            "Student"}
                        </strong>

                        <span className="table-subtext">
                          {submission.student?.email || ""}
                        </span>
                      </div>
                    </div>
                  </td>
                )}

                <td>
                  {submission.assignment?.title ||
                    submission.assignmentTitle ||
                    "Assignment"}
                </td>

                <td className="file-cell">
                  <FileText size={16} />
                  {submission.fileName ||
                    submission.originalName ||
                    "PDF document"}
                </td>

                <td>
                  {formatDate(
                    submission.createdAt || submission.submittedAt
                  )}
                </td>

                <td>
                  {isAdmin ? (
                    <select
                      className="status-select"
                      value={submission.status || "pending"}
                      onChange={(e) =>
                        onStatusChange(submission._id, e.target.value)
                      }
                    >
                      <option value="pending">Pending</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  ) : (
                    <StatusBadge status={submission.status} />
                  )}
                </td>

                <td>
                  <button
                    className="download-button"
                    onClick={() => onDownload(submission)}
                  >
                    <Download size={15} />
                    Download
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={isAdmin ? 6 : 5}>
              No submissions found.
            </EmptyRow>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default App;