
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import "./ImageUpload.css";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function formatFileSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ImageUpload() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  function handleFile(file: File | undefined) {
    if (!file) return;

    setError("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Unsupported format. Please choose a JPEG, PNG or WebP image.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Your image is too large. Maximum allowed size is 5 MB.");
      return;
    }

    setSelectedFile(file);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    handleFile(event.target.files?.[0]);

    // Allows selecting the same file again.
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);

    handleFile(event.dataTransfer.files?.[0]);
  }

  function handleClear() {
    setSelectedFile(null);
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleAnalyze() {
    setError("Image upload will be connected in the next step.");
  }

  return (
    <main className="page">
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-icon">C</span>
          <span>Calorie<span className="brand-accent">Lens</span></span>
        </a>

        <span className="version-badge">BETA</span>
      </header>

      <section className="hero">
        <div className="hero-badge">
          <span className="status-dot" />
          YOUR PERSONAL FOOD ANALYZER
        </div>

        <h1>
          Understand your food.
          <br />
          <span>One picture at a time.</span>
        </h1>

        <p className="hero-description">
          Upload a photo of your meal and get ready to explore
          what's on your plate.
        </p>

        <div className="upload-card">
          <div className="card-heading">
            <div>
              <h2>Upload your meal</h2>
              <p>Choose an image to get started</p>
            </div>

            <div className="image-icon">✦</div>
          </div>

          {!selectedFile ? (
            <label
              htmlFor="food-image"
              className={`dropzone ${isDragging ? "dragging" : ""}`}
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                id="food-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
              />

              <div className="upload-icon">
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 16V4" />
                  <path d="m7 9 5-5 5 5" />
                  <path d="M20 16.5v2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-2" />
                </svg>
              </div>

              <h3>Drop your image here</h3>
              <p>or click to browse files</p>

              <span className="browse-button">
                Choose image
              </span>

              <span className="file-restrictions">
                JPEG · PNG · WebP · Max 5 MB
              </span>
            </label>
          ) : (
            <div className="preview-section">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Selected food"
                  className="image-preview"
                />
              )}

              <div className="file-details">
                <div className="file-info">
                  <span className="file-icon">IMG</span>

                  <div className="file-text">
                    <strong>{selectedFile.name}</strong>
                    <span>{formatFileSize(selectedFile.size)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="remove-button"
                  onClick={handleClear}
                  aria-label="Remove selected image"
                >
                  ✕
                </button>
              </div>

              <label htmlFor="food-image" className="change-image">
                Choose a different image
              </label>

              <input
                ref={fileInputRef}
                id="food-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="visually-hidden"
              />
            </div>
          )}

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <button
            type="button"
            className="analyze-button"
            disabled={!selectedFile}
            onClick={handleAnalyze}
          >
            Analyze my meal
            <span>→</span>
          </button>

          <p className="privacy-note">
            <span>✦</span>
            Your image is only used for analysis.
          </p>
        </div>
      </section>

      <footer className="footer">
        Made for better food awareness.
      </footer>
    </main>
  );
}

export default ImageUpload;
