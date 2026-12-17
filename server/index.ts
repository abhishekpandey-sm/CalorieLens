import express, {type Request, type Response, type ErrorRequestHandler, type NextFunction} from "express";
import multer, {type FileFilterCallback, MulterError} from "multer";
import sharp from "sharp";
import cors from "cors";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();

const app = express()

app.use(express.json())

app.use(cors({
    origin: "http://localhost:3000"
}));

const apiKey = process.env.GEMINI_API_KEY

if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing from environment variables");
}

const ai = new GoogleGenAI({ apiKey });

const MODEL = "gemini-3.8-flash"

type ErrorCode =
    | "INVALID_FILE_TYPE"
    | "FILE_TOO_LARGE"
    | "FILE_REQUIRED"
    | "UPLOAD_ERROR"
    | "INVALID_IMAGE"
    | "IMAGE_TOO_LARGE"
    | "INTERNAL_SERVER_ERROR"
    | "AI_SERVICE_ERROR"
    | "INVALID_AI_RESPONSE";

type ImageInfo = {
    format: "jpeg" | "png" | "webp";
    width: number;
    height: number;
    size: number;
}

type FoodItem = {
    name: string;
    quantity: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
};

type FoodAnalysis = {
    isFood: boolean,
    foodItems: FoodItem[];
    totalCalories: number;
    totalProtein: number;
    totalCarbs: number;
    totalFat: number;
};

const FOOD_ANALYSIS_PROMPT = `
You are a food recognition and nutrition estimation assistant
for an Indian calorie tracking application.

Analyze the provided food image.

Instructions:

1. Identify every clearly visible food item.
2. Prioritize common Indian foods such as roti, chapati, dal,
   rice, sabzi, paneer, idli, dosa, poha and paratha.
3. Estimate the visible portion size for each food item.
4. Estimate calories, protein, carbohydrates and fat.
5. Use grams or commonly understandable serving descriptions
   for quantity.
6. Do not claim exact nutritional measurements from an image.
7. Do not invent ingredients that cannot reasonably be inferred.
8. Account for common preparation methods where visually evident.
9. Return an empty foodItems array if the image does not
   contain recognizable food.

All nutritional values must be non-negative numbers.
Nutritional values should represent the estimated entire
visible portion of each food item.

Return only the structured JSON response.
`;

const ALLOWED_FORMATS = ["jpeg", "png", "webp"] as const;

const MAX_WIDTH = 6000;
const MAX_HEIGHT = 6000;
const MAX_PIXELS = 25_000_000

async function validateImage(
    buffer : Buffer
) : Promise<ImageInfo> {

    if( !buffer || buffer.length === 0 ){
        throw new ApiError(
            "Image file is empty",
            400,
            "FILE_REQUIRED"
        );
    }

    try{
        const image = sharp(buffer, {
            limitInputPixels: MAX_PIXELS,
            failOn: "warning"
        })

        const metadata = await image.metadata();

        if(
            !metadata.format || !ALLOWED_FORMATS.includes(metadata.format as typeof ALLOWED_FORMATS[number])
        ) {
            throw new ApiError(
                "Only JPEG, PNG and WebP images are supported",
                415,
                "INVALID_FILE_TYPE"
            )
        }

        if( !metadata.width || !metadata.height ) {
            throw new ApiError(
                "Invalid image dimensions",
                400,
                "INVALID_IMAGE"
            )
        }

        if ( metadata.width > MAX_WIDTH || metadata.height > MAX_HEIGHT || metadata.width * metadata.height > MAX_PIXELS ){
            throw new ApiError(
                "Image dimensions are too large",
                413,
                "IMAGE_TOO_LARGE"
            )
        }

        await image.stats();

        return {
            format: metadata.format as ImageInfo["format"],
            width: metadata.width,
            height: metadata.height,
            size: buffer.length
        }
    } catch(error){
        if(error instanceof ApiError){
            throw error;
        }
        throw new ApiError(
            "The uploaded file is not a valid image",
            400,
            "INVALID_IMAGE"
        )
    }

}


async function analyseFoodImage(
    buffer: Buffer,
    mimeType: string
): Promise<FoodAnalysis> {
  try {
        const response = await ai.models.generateContent({
            model: MODEL,

            contents: [
                {
                    inlineData: {
                        mimeType,
                        data: buffer.toString("base64")
                    }
                },
                {
                    text: FOOD_ANALYSIS_PROMPT
                }
            ],

            config: {
                responseMimeType: "application/json",

                responseSchema: {
                    type: Type.OBJECT,

                    properties: {
                        isFood: {
                            type: Type.BOOLEAN
                        },

                        foodItems: {
                            type: Type.ARRAY,

                            items: {
                                type: Type.OBJECT,

                                properties: {
                                    name: {
                                        type: Type.STRING
                                    },
                                    quantity: {
                                        type: Type.STRING
                                    },
                                    calories: {
                                        type: Type.NUMBER
                                    },
                                    protein: {
                                        type: Type.NUMBER
                                    },
                                    carbs: {
                                        type: Type.NUMBER
                                    },
                                    fat: {
                                        type: Type.NUMBER
                                    }
                                },

                                required: [
                                    "name",
                                    "quantity",
                                    "calories",
                                    "protein",
                                    "carbs",
                                    "fat"
                                ]
                            }
                        }
                    },

                    required: ["isFood", "foodItems"]
                }
            }
        });

        const text = response.text;

        if (!text) {
            throw new Error("Gemini returned an empty response");
        }

        const parsed: unknown = JSON.parse(text);

        if (
            typeof parsed !== "object" ||
            parsed === null ||
            !("isFood" in parsed) ||
            !("foodItems" in parsed) ||
            typeof parsed.isFood !== "boolean" ||
            !Array.isArray(parsed.foodItems)
        ) {
            throw new Error("Invalid AI response structure");
        }

        if (!parsed.isFood) {
            return {
                isFood: false,
                foodItems: [],
                totalCalories: 0,
                totalProtein: 0,
                totalCarbs: 0,
                totalFat: 0
            };
        }

        const foodItems: FoodItem[] = parsed.foodItems.map(
            (item: unknown) => {

                if (
                    typeof item !== "object" ||
                    item === null ||
                    !("name" in item) ||
                    !("quantity" in item) ||
                    !("calories" in item) ||
                    !("protein" in item) ||
                    !("carbs" in item) ||
                    !("fat" in item)
                ) {
                    throw new Error("Invalid food item structure");
                }

                const values = [
                    item.calories,
                    item.protein,
                    item.carbs,
                    item.fat
                ];

                if (
                    typeof item.name !== "string" ||
                    !item.name.trim() ||
                    typeof item.quantity !== "string" ||
                    !item.quantity.trim() ||
                    !values.every(
                        value =>
                            typeof value === "number" &&
                            Number.isFinite(value) &&
                            value >= 0
                    )
                ) {
                    throw new Error("Invalid food item values");
                }

                return {
                    name: item.name,
                    quantity: item.quantity,
                    calories: item.calories as number,
                    protein: item.protein as number,
                    carbs: item.carbs as number,
                    fat: item.fat as number
                };
            }
        );

        const total = (key: keyof FoodItem) =>
            foodItems.reduce(
                (sum, item) => sum + (item[key] as number),
                0
            );

        return {
            isFood: true,
            foodItems,
            totalCalories: Number(total("calories").toFixed(2)),
            totalProtein: Number(total("protein").toFixed(2)),
            totalCarbs: Number(total("carbs").toFixed(2)),
            totalFat: Number(total("fat").toFixed(2))
        };

    } catch (error) {
        console.error("Gemini analysis failed:", error);

        if (error instanceof AiServiceError) {
            throw error;
        }

        throw new AiServiceError(
            "Unable to analyse the food image"
        );
    }
}

class ApiError extends Error{
    constructor(
        message: string,
        public readonly statusCode: number,
        public readonly code: ErrorCode
    ){
        super(message)
        this.name = "ApiError"
    }
}

class AiServiceError extends ApiError {
    constructor(message: string) {
        super(message,  502, "AI_SERVICE_ERROR");
        this.name = "AiServiceError";
    }
}

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
        if(err instanceof ApiError){
            return res.status(err.statusCode).json({
                success: false,
                code: err.code,
                message: err.message
            })
        }

        if(err instanceof MulterError){
            if(err.code === "LIMIT_FILE_SIZE"){
                return res.status(413).json({
                    success: false,
                    code: "FILE_TOO_LARGE",
                    message: "Image must be 5 MB or smaller"
                })
            }

            return res.status(400).json({
                success: false,
                code: "UPLOAD_ERROR",
                message: err.message
            })
        }

        console.error(err);

        return res.status(500).json({
            success: false,
            code: "INTERNAL_SERVER_ERROR",
            message: "Something went wrong"
        })
}


const fileFilter = (req: Request, file: Express.Multer.File , cb: FileFilterCallback) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

    if(allowedTypes.includes(file.mimetype)){
        cb(null, true)
    } else{
        cb(new ApiError("Invalid file type. Only image upload is supported", 415, "INVALID_FILE_TYPE"))
    }
    
}

const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
})



app.post('/api/upload', upload.single('image'), async (req, res, next) => {
    try{    
        
        if (!req.file) {
            return next(
                new ApiError("No image was provided", 400, "FILE_REQUIRED")
            )
        }

        const imageInfo = await validateImage(req.file.buffer)

        const result = await analyseFoodImage(
                req.file.buffer,
                `image/${imageInfo.format}`
            );

            
        return res.status(200).json({
                success: true,
                message: result.isFood
                    ? "Food analysis completed"
                    : "No recognizable food detected",
                data: result
            });
        
    } catch(error){
        next(error)
    }
});

app.get('/health', (req, res) => {
    res.json({
        "success": true,
        "message": "CalorieLens API is running"
    })
})

app.post('/test', (req, res) => {
    const body = req.body;
    res.json({
        "success": true,
        "received": body
    })
})

app.use(errorHandler)

app.listen(4001, () => {
    console.log("Server is running on port 4001")
})