
import { useEffect, useState, type ChangeEvent, type DragEvent } from "react";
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
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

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

  useEffect(() => {
    if (!showSuccess) return;

    const timer = window.setTimeout(() => {
      setShowSuccess(false);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [showSuccess]);

  function handleFile(file: File | undefined) {
    if (!file) return;

    setError("");
    setShowSuccess(false);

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
    setError("");
    setShowSuccess(false);
  }

  async function uploadFile(file: File){
    const formData = new FormData()
    formData.append("image", file)

    const response = await fetch( "http://localhost:4001/api/upload", {
        method: "POST",
        body: formData,
    })

    console.log(response)

    return response
  } 

  async function handleUpload() {
    if (!selectedFile || isUploading) return;

    setError("");
    setShowSuccess(false);
    setIsUploading(true);

    try{
        const response = await uploadFile(selectedFile)

        const data = await response.json();

        if(!response.ok){
            throw new Error(data.message || "Upload failed. Please try again")
        }
        
        setShowSuccess(true);
    } catch(error){
        if (error instanceof Error){
            setError(
                error.message === "Failed to fetch" 
                ? "Unable to connect to the server. Please try again."
                : error.message
            )
        } else {
            setError("Something went wrong. Please try again.")
        } 
    }  finally {
        setIsUploading(false);
    }  
  }

  function formatFileSize(bytes: number) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
          <p className="eyebrow">YOUR DAILY FOOD JOURNAL</p>
          <h1>Let's log a meal.</h1>
          <p className="description">
            Take a moment to upload a photo of what you're eating.
            We'll help you understand what's on your plate.
          </p>
        </div>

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
                if (!event.currentTarget.contains(event.relatedTarget as Node)) {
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
                Uploading...
              </>
            ) : (
              "Upload photo"
            )}
          </button>

          <p className="privacy-note">
            Your photo is used only for this analysis.
          </p>
        </section>
      </section>

      {showSuccess && (
        <div className="toast" role="status">
          <span className="success-icon">✓</span>
          <div>
            <strong>Upload successful</strong>
            <p>Your photo is ready for analysis.</p>
          </div>
          <button
            type="button"
            className="toast-close"
            onClick={() => setShowSuccess(false)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}
    </main>
  );
}

export default ImageUpload;
