import { useState } from "react";

import "./App.css";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api"
).replace(/\/$/, "");

function App() {

  const [file, setFile] = useState(null);

  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [consent, setConsent] = useState(false);

  const handleFileChange = (event) => {

    const selectedFile = event.target.files[0];

    setError("");

    setResult(null);

    setFile(null);

    if (!selectedFile) {
      return;
    }

    if (

      !selectedFile.name
        .toLowerCase()
        .endsWith(".pdf")

    ) {

      setError("Please select a PDF file");

      return;

    }

    if (selectedFile.size > 5 * 1024 * 1024) {

      setError("File cannot exceed 5 MB");

      return;

    }

    setFile(selectedFile);

  };

  const handleSubmit = async (event) => {

    event.preventDefault();

    if (loading) return;

    if (!file || !consent) {

      setError(
        "Select a PDF and confirm processing consent"
      );

      return;

    }

    setLoading(true);

    setError("");

    setResult(null);

    try {

      const formData = new FormData();

      formData.append("resume", file);

      const response = await fetch(

        `${API_URL}/resume/analyze`,

        {

          method: "POST",

          body: formData

        }

      );

      const data = await response.json();

      if (!response.ok) {

        throw new Error(

          data.message ||
          "Failed to analyze resume"

        );

      }

      setResult(data.data);

    } catch (error) {

      setError(error.message);

    } finally {

      setLoading(false);

    }

  };

  return (

    <main className="container">

      <header>

        <h1>AI Resume Reader</h1>

        <p>
          Upload a PDF and extract professional
          information using Generative AI.
        </p>

      </header>

      <form
        className="upload-card"
        onSubmit={handleSubmit}
      >

        <input

          type="file"

          accept="application/pdf,.pdf"

          onChange={handleFileChange}

          disabled={loading}

        />

        {file && (

          <p>

            Selected file: {file.name}

          </p>

        )}

        <label className="consent">

          <input

            type="checkbox"

            checked={consent}

            disabled={loading}

            onChange={(event) =>
              setConsent(event.target.checked)
            }

          />

          I have permission to process this resume
          and send its extracted information to Gemini.

        </label>

        <button
          type="submit"
          disabled={!file || loading || !consent}
        >

          {loading
            ? "Analyzing Resume..."
            : "Analyze Resume"}

        </button>

        {error && (

          <p className="error" role="alert">
            {error}
          </p>

        )}

      </form>

      {loading && (

        <section className="card" role="status">

          <h3>Processing your resume</h3>

          <p>
            Extracting and analyzing document information.
            Please wait.
          </p>

        </section>

      )}

      {result && (

        <div className="results">

          <section className="card">

            <h2>Candidate Profile</h2>

            <h3>
              {result.name || "Name not available"}
            </h3>

            <p>{result.summary}</p>

          </section>

          <section className="card">

            <h2>Skills</h2>

            <div className="skills">

              {result.skills.map((skill, index) => (

                <span
                  className="skill"
                  key={index}
                >

                  {skill}

                </span>

              ))}

            </div>

            {result.skills.length === 0 && (
              <p>No skills identified.</p>
            )}

          </section>

          <section className="card">

            <h2>Education</h2>

            {result.education.map((item, index) => (

              <article key={index} className="entry">

                <h3>{item.degree}</h3>

                <p>{item.specialization}</p>

                <p>{item.institution}</p>

                <p>{item.year}</p>

              </article>

            ))}

            {result.education.length === 0 && (
              <p>No education information identified.</p>
            )}

          </section>

          <section className="card">

            <h2>Professional Experience</h2>

            {result.experience.map((item, index) => (

              <article key={index} className="entry">

                <h3>{item.designation}</h3>

                <p>{item.company}</p>

                <p>{item.duration}</p>

                <ul>

                  {item.responsibilities.map(
                    (responsibility, idx) => (

                      <li key={idx}>
                        {responsibility}
                      </li>

                    )
                  )}

                </ul>

              </article>

            ))}

            {result.experience.length === 0 && (
              <p>No professional experience identified.</p>
            )}

          </section>

          <p className="notice">

            AI-generated information may contain errors.
            Verify important details against the original
            resume.

          </p>

        </div>

      )}

    </main>

  );

}

export default App;