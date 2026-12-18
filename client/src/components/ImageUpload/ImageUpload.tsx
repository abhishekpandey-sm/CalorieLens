import {
  useEffect,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";

import {
  analyzeImage,
  type MealAnalysis,
} from "../../lib/api";

import { MealReport } from "../MealReport/MealReport";

import "./ImageUpload.css";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

type Theme = "light" | "dark";

function ImageUpload() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<MealAnalysis | null>(null);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  function handleFile(file: File | undefined) {
    if (!file) return;

    setError("");
    setAnalysis(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Please choose a JPEG, PNG or WebP image.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("The image must be 5 MB or smaller.");
      return;
    }

    setSelectedFile(file);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    handleFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);

    handleFile(event.dataTransfer.files?.[0]);
  }

  function handleRemove() {
    setSelectedFile(null);
    setAnalysis(null);
    setError("");
  }

  async function handleUpload() {
    if (!selectedFile || isUploading) return;

    setError("");
    setIsUploading(true);

    try {
      const result = await analyzeImage(selectedFile);
      setAnalysis(result);
    } catch (error) {
      if (error instanceof Error) {
        setError(
          error.message === "Failed to fetch"
            ? "Unable to connect to the server. Please try again."
            : error.message
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setIsUploading(false);
    }
  }

  function handleAnalyzeAnother() {
    setSelectedFile(null);
    setAnalysis(null);
    setError("");
  }

  function formatFileSize(bytes: number) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function formatQuantity(quantity: number) {
    return Number.isInteger(quantity)
      ? quantity.toString()
      : quantity.toFixed(1);
  }

  return (
    <main className="app">
      <header className="header">
        <a href="/" className="brand">
          <span className="brand-mark">C</span>
          <span>calorielens</span>
        </a>

        <button
          type="button"
          className="theme-toggle"
          onClick={() =>
            setTheme(theme === "dark" ? "light" : "dark")
          }
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          aria-pressed={theme === "dark"}
        >
          {theme === "dark" ? "☀" : "☾"}
        </button>
      </header>

      <section className="main-content">
        <div className="page-heading">
          <p className="eyebrow">
            {analysis ? "YOUR MEAL BREAKDOWN" : "YOUR DAILY FOOD JOURNAL"}
          </p>

          <h1>
            {analysis ? "Here's what we found." : "Let's log a meal."}
          </h1>

          <p className="description">
            {analysis
              ? "Here's an estimate of the nutritional content of your meal."
              : "Take a moment to upload a photo of what you're eating. We'll help you understand what's on your plate."}
          </p>
        </div>

        {!analysis ? (
          <section className="upload-card">
            <div className="card-heading">
              <div>
                <h2>Meal photo</h2>
                <p>Add a clear picture of your food.</p>
              </div>
            </div>

            {!selectedFile ? (
              <label
                htmlFor="food-image"
                className={`dropzone ${isDragging ? "dragging" : ""}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={(event) => {
                  if (
                    !event.currentTarget.contains(
                      event.relatedTarget as Node
                    )
                  ) {
                    setIsDragging(false);
                  }
                }}
                onDrop={handleDrop}
              >
                <input
                  id="food-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                />

                <span className="upload-symbol" aria-hidden="true">
                  ↑
                </span>

                <span className="dropzone-title">
                  Drop your photo here
                </span>

                <span className="dropzone-description">
                  or <span className="text-link">browse files</span>
                </span>

                <span className="file-hint">
                  JPEG, PNG or WebP · Up to 5 MB
                </span>
              </label>
            ) : (
              <div className="preview-section">
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Preview of your meal"
                    className="image-preview"
                  />
                )}

                <div className="file-row">
                  <div className="file-details">
                    <span className="file-symbol">IMG</span>

                    <div className="file-name">
                      <strong>{selectedFile.name}</strong>
                      <span>{formatFileSize(selectedFile.size)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="remove-button"
                    onClick={handleRemove}
                    disabled={isUploading}
                    aria-label="Remove image"
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}

            <button
              type="button"
              className="upload-button"
              onClick={handleUpload}
              disabled={!selectedFile || isUploading}
            >
              {isUploading ? (
                <>
                  <span className="spinner" />
                  Analyzing...
                </>
              ) : (
                "Analyze food"
              )}
            </button>

            <p className="privacy-note">
              Your photo is used only for this analysis.
            </p>
          </section>
        ) : (
          <MealReport
            analysis={analysis}
            imageUrl={previewUrl!}
            fileName={selectedFile!.name}
            onAnalyzeAnother={handleAnalyzeAnother}
          />
        )}
      </section>
    </main>
  );
}

export default ImageUpload;
