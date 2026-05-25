// src/pages/Dashboard.jsx
import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";

const API = "http://localhost:5000";

export default function Dashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const token = localStorage.getItem("jwt");

  const [ghConnected, setGhConnected] = useState(false);
  const [ghUsername, setGhUsername] = useState("");
  const [ghLoading, setGhLoading] = useState(true);

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef();

  // Check GitHub connection status on mount
  useEffect(() => {
    axios
      .get(`${API}/github/status`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setGhConnected(res.data.githubConnected);
        setGhUsername(res.data.githubUsername);
      })
      .catch(() => {})
      .finally(() => setGhLoading(false));
  }, [token]);

  // Handle OAuth redirect params
  useEffect(() => {
    const github = searchParams.get("github");
    const username = searchParams.get("username");
    const msg = searchParams.get("msg");
    if (github === "success" && username) {
      setGhConnected(true);
      setGhUsername(username);
      setSearchParams({});
    } else if (github === "error") {
      setError(`GitHub connect failed: ${msg || "Unknown error"}`);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const handleLogout = () => {
    localStorage.removeItem("jwt");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleConnectGitHub = () => {
    window.location.href = `${API}/github/connect?token=${token}`;
  };

  const handleDisconnectGitHub = async () => {
    try {
      await axios.delete(`${API}/github/disconnect`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setGhConnected(false);
      setGhUsername("");
    } catch {
      setError("Failed to disconnect GitHub");
    }
  };

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f && !f.name.endsWith(".zip")) { setError("Only .zip files are allowed"); return; }
    setFile(f || null);
    setError("");
    setResult(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (!f) return;
    if (!f.name.endsWith(".zip")) { setError("Only .zip files are allowed"); return; }
    setFile(f);
    setError("");
    setResult(null);
  };

  const handleUpload = async () => {
    if (!file) { setError("Please select a ZIP file"); return; }
    if (!ghConnected) { setError("Connect your GitHub account first"); return; }
    setUploading(true);
    setError("");
    setResult(null);
    const formData = new FormData();
    formData.append("project", file);
    try {
      const res = await axios.post(`${API}/upload/project`, formData, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" },
      });
      setResult({ repoUrl: res.data.repoUrl, repoName: res.data.repoName });
      setFile(null);
    } catch (err) {
      setError(err.response?.data?.error || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const btnPrimary = { background: "linear-gradient(135deg,#7c3aed,#6d28d9)", color: "#fff", border: "none", borderRadius: "10px", padding: "10px 20px", fontSize: "14px", fontWeight: "500", cursor: "pointer" };
  const btnSecondary = { background: "rgba(255,255,255,0.06)", color: "rgba(250,250,250,0.6)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "10px", padding: "10px 20px", fontSize: "14px", cursor: "pointer" };
  const card = { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "16px", padding: "24px" };

  return (
    <div style={{ minHeight: "100vh", background: "#09090b", fontFamily: "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif", color: "#fafafa", padding: "32px 16px" }}>
      <div style={{ maxWidth: "720px", margin: "0 auto" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "32px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {user.picture && (
              <img src={user.picture} alt={user.name} style={{ width: 40, height: 40, borderRadius: "50%", border: "2px solid rgba(168,85,247,0.4)" }} />
            )}
            <div>
              <div style={{ fontWeight: 600, fontSize: "16px" }}>{user.name?.split(" ")[0] || "Builder"}</div>
              <div style={{ color: "rgba(250,250,250,0.4)", fontSize: "13px" }}>{user.email}</div>
            </div>
          </div>
          <button onClick={handleLogout} style={btnSecondary}>Sign out</button>
        </div>

        {/* Title */}
        <h1 style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.03em", marginBottom: "8px" }}>Deploy to GitHub</h1>
        <p style={{ color: "rgba(250,250,250,0.4)", fontSize: "14px", marginBottom: "28px" }}>
          Upload a ZIP and we'll push it to a new GitHub repository automatically.
        </p>

        {/* Step 1 — GitHub Connect */}
        <div style={{ ...card, marginBottom: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>
                <span style={{ fontWeight: 600, fontSize: "15px" }}>GitHub Account</span>
              </div>
              {ghLoading
                ? <span style={{ color: "rgba(250,250,250,0.3)", fontSize: "13px" }}>Checking…</span>
                : ghConnected
                  ? <span style={{ color: "#4ade80", fontSize: "13px" }}>✓ Connected as @{ghUsername}</span>
                  : <span style={{ color: "rgba(250,250,250,0.4)", fontSize: "13px" }}>Not connected — required for deployment</span>
              }
            </div>
            {!ghLoading && (
              ghConnected
                ? <button onClick={handleDisconnectGitHub} style={btnSecondary}>Disconnect</button>
                : <button onClick={handleConnectGitHub} style={btnPrimary}>Connect GitHub →</button>
            )}
          </div>
        </div>

        {/* Step 2 — ZIP Upload */}
        <div style={{ ...card, marginBottom: "16px" }}>
          <div style={{ fontWeight: 600, fontSize: "15px", marginBottom: "16px" }}>Upload ZIP Project</div>

          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            style={{
              border: `2px dashed ${dragOver ? "rgba(168,85,247,0.7)" : file ? "rgba(74,222,128,0.4)" : "rgba(255,255,255,0.12)"}`,
              borderRadius: "12px", padding: "32px", textAlign: "center", cursor: "pointer",
              background: dragOver ? "rgba(168,85,247,0.05)" : file ? "rgba(74,222,128,0.04)" : "transparent",
              transition: "all .2s", marginBottom: "12px",
            }}
          >
            {file ? (
              <>
                <div style={{ fontSize: "28px", marginBottom: "8px" }}>📦</div>
                <div style={{ color: "#4ade80", fontWeight: 500 }}>{file.name}</div>
                <div style={{ color: "rgba(250,250,250,0.3)", fontSize: "12px", marginTop: "4px" }}>
                  {(file.size / 1024 / 1024).toFixed(2)} MB · Click to change
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: "32px", marginBottom: "8px" }}>⬆️</div>
                <div style={{ color: "rgba(250,250,250,0.6)", fontSize: "15px", fontWeight: 500 }}>Drop your ZIP here or click to browse</div>
                <div style={{ color: "rgba(250,250,250,0.3)", fontSize: "12px", marginTop: "6px" }}>.zip only · max 50 MB</div>
              </>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept=".zip" style={{ display: "none" }} onChange={handleFileChange} />

          <button
            onClick={handleUpload}
            disabled={uploading || !file || !ghConnected}
            style={{
              background: "linear-gradient(135deg,#16a34a,#15803d)", color: "#fff", border: "none",
              borderRadius: "10px", padding: "12px", fontSize: "15px", fontWeight: 600,
              cursor: (uploading || !file || !ghConnected) ? "not-allowed" : "pointer",
              opacity: (uploading || !file || !ghConnected) ? 0.5 : 1,
              width: "100%", transition: "opacity .2s",
            }}
          >
            {uploading ? (
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                <span style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin 0.7s linear infinite" }} />
                Deploying…
              </span>
            ) : "🚀 Deploy to GitHub"}
          </button>

          {!ghConnected && !ghLoading && (
            <p style={{ color: "rgba(250,250,250,0.3)", fontSize: "12px", textAlign: "center", marginTop: "8px" }}>
              Connect GitHub above to enable deployment
            </p>
          )}
        </div>

        {/* Error */}
        {error && (
          <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "10px", padding: "14px 18px", color: "#fca5a5", fontSize: "14px", marginBottom: "16px" }}>
            ⚠️ {error}
          </div>
        )}

        {/* Success */}
        {result && (
          <div style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.25)", borderRadius: "14px", padding: "24px", marginBottom: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
              <span style={{ fontSize: "24px" }}>🎉</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: "16px", color: "#4ade80" }}>Deployment successful!</div>
                <div style={{ color: "rgba(250,250,250,0.4)", fontSize: "13px" }}>Repository created and code pushed. Confirmation email sent.</div>
              </div>
            </div>
            <div style={{ background: "rgba(0,0,0,0.3)", borderRadius: "8px", padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <div style={{ color: "rgba(250,250,250,0.35)", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.08em" }}>Repository</div>
                <div style={{ color: "#a78bfa", fontSize: "14px", fontWeight: 500, marginTop: "2px" }}>{result.repoName}</div>
              </div>
              <a href={result.repoUrl} target="_blank" rel="noopener noreferrer"
                style={{ ...btnPrimary, textDecoration: "none", fontSize: "13px", padding: "8px 18px" }}>
                View on GitHub →
              </a>
            </div>
          </div>
        )}

        {/* Info row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "12px" }}>
          {[
            { icon: "🔐", label: "JWT protected", desc: "Upload requires auth" },
            { icon: "📦", label: "Auto-extract", desc: "ZIP extracted server-side" },
            { icon: "📧", label: "Email notify", desc: "Repo URL sent to inbox" },
          ].map(({ icon, label, desc }) => (
            <div key={label} style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "10px", padding: "14px", textAlign: "center" }}>
              <div style={{ fontSize: "20px", marginBottom: "6px" }}>{icon}</div>
              <div style={{ fontSize: "12px", fontWeight: 600, marginBottom: "2px" }}>{label}</div>
              <div style={{ fontSize: "11px", color: "rgba(250,250,250,0.3)" }}>{desc}</div>
            </div>
          ))}
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
