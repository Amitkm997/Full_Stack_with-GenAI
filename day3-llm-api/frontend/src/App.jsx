
import { useState } from "react";
import "./App.css";

function App() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!question.trim() || loading) return;

    setLoading(true);
    setPageLoading(false);
    setAnswer("");
    setError("");

    try {
      const response = await fetch(
        "http://localhost:5000/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            question: question,
            provider: "gemini"
          })
        }
      );

      // if (!response.ok) {
      //   throw new Error("Failed to generate MCQs");
      // }

      const data = await response.json();
      console.log(data)

      const cleanHTML = data.answer
        .replace(/^```(?:html)?\s*/i, "")
        .replace(/\s*```\s*$/, "");

      setPageLoading(true);
      setAnswer(cleanHTML);

    } catch (error) {
      console.error(error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const isLoading = loading || pageLoading;

  return (
    <div className="container">
      <h1>Enter Any Topic</h1>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Enter topic, e.g. JavaScript"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />

        <button type="submit" disabled={isLoading}>
          {isLoading ? "Generating..." : "Submit"}
        </button>
      </form>

      {isLoading && (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>
            {loading
              ? "Gemini is generating your MCQs..."
              : "Loading your MCQ page..."}
          </p>
        </div>
      )}

      {error && <p className="error">{error}</p>}

      {answer && (
        <div style={{ display: pageLoading ? "none" : "block" }}>
          <h3>Generated Content</h3>

          <iframe
            title="AI Generated MCQs"
            srcDoc={answer}
            sandbox=""
            onLoad={() => setPageLoading(false)}
            style={{
              width: "100%",
              height: "600px",
              border: "1px solid #ccc",
              borderRadius: "8px"
            }}
          />
        </div>
      )}
    </div>
  );
}

export default App;
