
export type FoodItem = {
  name: string;
  quantity: number;
  unit: string;
  estimatedCalories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
};

export type MealAnalysis = {
  foodItems: FoodItem[];
  totalEstimatedCalories: number;
  totalProtein: number;
  totalCarbohydrates: number;
  totalFat: number;
  notes: string[];
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
};

type ApiErrorResponse = {
    success: false;
    error?: {
        code?: string;
        message?: string;
    };
};

const API_URL = "http://localhost:4001/api";

export async function analyzeImage(file: File): Promise<MealAnalysis> {
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`${API_URL}/upload`, {
    method: "POST",
    body: formData,
  });

  const result: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const errorData = result as ApiErrorResponse | null;

    throw new Error(
        errorData?.error?.message || "Upload failed. Please try again."
    );
  }

  const apiResponse = result as ApiResponse<MealAnalysis> | null;

  if (!apiResponse?.success || !apiResponse.data) {
    throw new Error("Invalid response received from the server.");
  }

  return apiResponse.data;
}
