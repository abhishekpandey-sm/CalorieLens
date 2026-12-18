
import type { MealAnalysis } from "../../lib/api";
import "./MealReport.css";

type MealReportProps = {
  analysis: MealAnalysis;
  imageUrl: string;
  fileName: string;
  onAnalyzeAnother: () => void;
};

function formatQuantity(quantity: number): string {
  return Number.isInteger(quantity)
    ? quantity.toString()
    : quantity.toFixed(1);
}

export function MealReport({
  analysis,
  imageUrl,
  fileName,
  onAnalyzeAnother,
}: MealReportProps) {
  return (
    <section className="results-card" aria-live="polite">
      <div className="results-image-row">
        <img
          className="results-image"
          src={imageUrl}
          alt="Uploaded meal"
        />

        <div className="results-image-details">
          <strong>Analyzed meal</strong>
          <span>{fileName}</span>
        </div>
      </div>

      <div className="calorie-summary">
        <span className="summary-label">
          TOTAL ESTIMATED CALORIES
        </span>

        <div className="calorie-value">
          {analysis.totalEstimatedCalories.toLocaleString("en-IN")}
          <span>kcal</span>
        </div>
      </div>

      <div className="macro-section">
        <h2>Macronutrients</h2>

        <div className="macro-grid">
          <div className="macro-item">
            <span>Protein</span>
            <strong>{analysis.totalProtein}g</strong>
          </div>

          <div className="macro-item">
            <span>Carbs</span>
            <strong>{analysis.totalCarbohydrates}g</strong>
          </div>

          <div className="macro-item">
            <span>Fat</span>
            <strong>{analysis.totalFat}g</strong>
          </div>
        </div>
      </div>

      <div className="food-list-section">
        <h2>Food breakdown</h2>

        <div className="food-list">
          {analysis.foodItems.map((item, index) => (
            <div
              className="food-item"
              key={`${item.name}-${index}`}
            >
              <div className="food-item-details">
                <strong>{item.name}</strong>
                <span>
                  {formatQuantity(item.quantity)} {item.unit}
                </span>
              </div>

              <div className="food-item-calories">
                <strong>
                  {item.estimatedCalories.toLocaleString("en-IN")}
                </strong>
                <span>kcal</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {analysis.notes.length > 0 && (
        <div className="analysis-notes">
          <h2>Analysis notes</h2>

          <ul>
            {analysis.notes.map((note, index) => (
              <li key={index}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="analysis-disclaimer">
        Nutritional values are estimates based on the visible food.
        Actual values may vary depending on ingredients, preparation
        and portion sizes.
      </p>

      <button
        className="upload-button"
        onClick={onAnalyzeAnother}
      >
        Analyze another meal
      </button>
    </section>
  );
}
