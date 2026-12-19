import { useState } from "react";
import "./App.css";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");

function Items({ values, tags = false }) {
  if (!values?.length) return <p>No items reported.</p>;
  return (
    <ul className={tags ? "tags" : "bullets"}>
      {values.map((value, index) => <li key={index}>{value}</li>)}
    </ul>
  );
}

function Analysis({ analysis }) {
  if (!analysis) {
    return <p className="panel" role="status">Only profile details were returned. Check that the API includes data.analysis.</p>;
  }
  const score = analysis.resumeScore;
  return (
    <section aria-label="AI resume analysis" className="review">
      <div className="score">
        <div>
          <h2>Resume quality</h2>
          <p>AI estimate based on your resume. This is not an ATS score.</p>
        </div>
        {Number.isFinite(score) ? (
          <div className="rating">
            <strong>{score} <small>/ 100</small></strong>
            <progress aria-label="Resume quality" max="100" value={score} />
          </div>
        ) : <p>Score unavailable</p>}
      </div>
      <div className="panel">
        <h2>Strengths</h2>
        <Items values={analysis.strengths} />
      </div>
      <div className="panel">
        <h2>Areas to improve</h2>
        <Items values={analysis.weaknesses} />
      </div>
      <div className="panel wide">
        <h2>Suggested edits</h2>
        <Items values={analysis.improvementSuggestions} />
      </div>
      <div className="panel">
        <h2>Skills to consider</h2>
        <Items values={analysis.missingSkills} tags />
      </div>
      <div className="panel">
        <h2>Suggested roles</h2>
        <Items values={analysis.recommendedRoles} tags />
      </div>
    </section>
  );
}

function Profile({ result }) {
  return (
    <section className="panel">
      <h2>Candidate profile</h2>
      <h3>{result.name || "Name unavailable"}</h3>
      <p>{result.summary?.trim() || "No professional summary was extracted."}</p>
      <h3>Skills</h3>
      <Items values={result.skills} tags />
      <h3>Education</h3>
      {!result.education?.length && <p>No education details found.</p>}
      {result.education?.map((item, index) => (
        <article key={index}>
          {/* Support the original schema until its spelling is corrected. */}
          <strong>{[item.degree || item.degreee, item.specialization].filter(Boolean).join(" · ")}</strong>
          <p>{[item.institution, item.year].filter(Boolean).join(" · ")}</p>
        </article>
      ))}
      <h3>Professional experience</h3>
      {!result.experience?.length && <p>No experience found.</p>}
      {result.experience?.map((item, index) => (
        <article key={index}>
          <strong>{item.designation}</strong>
          <p>{[item.company || item.comapany, item.duration].filter(Boolean).join(" · ")}</p>
          <Items values={item.responsibilities} />
        </article>
      ))}
    </section>
  );
}

export default function App() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);

  function handleFileChange(event) {
    const selected = event.target.files[0];
    setError("");
    setResult(null);
    setConsent(false);
    setFile(null);
    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a PDF file.");
    } else if (selected.size > 5 * 1024 * 1024) {
      setError("File cannot exceed 5 MB.");
    } else {
      setFile(selected);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    if (!file || !consent) {
      setError("Select a PDF and confirm processing consent.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const formData = new FormData();
      formData.append("resume", file);
      const response = await fetch(API_URL + "/resume/analyze", {
        method: "POST",
        body: formData
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to analyze resume.");
      if (!data?.data || typeof data.data !== "object") {
        throw new Error("The response is missing resume data.");
      }
      setResult(data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="reader">
      <header>
        <h1>AI Resume Analyzer</h1>
        <p>Review your experience, find gaps and get suggested edits.</p>
      </header>
      <form className="panel" onSubmit={handleSubmit}>
        <label htmlFor="resume">Resume PDF · Up to 5 MB</label>
        <input id="resume" type="file" accept="application/pdf,.pdf"
          onChange={handleFileChange} disabled={loading} />
        {file && <p>Selected file: {file.name}</p>}
        <label className="consent">
          <input type="checkbox" checked={consent} disabled={loading}
            onChange={event => setConsent(event.target.checked)} />
          I have permission to process this resume and send its extracted information to Gemini.
        </label>
        <button type="submit" disabled={!file || loading || !consent}>
          {loading ? "Analyzing…" : "Analyze resume"}
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
      <div role="status">
        {loading ? "Extracting and analyzing your resume…" : result ? "Review complete" : ""}
      </div>
      {result && (
        <>
          <Analysis analysis={result.analysis} />
          <Profile result={result} />
          <p>AI feedback can contain errors. Check names, dates and claims against the original PDF.</p>
        </>
      )}
    </main>
  );
}
