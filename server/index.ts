import express, {type Request, type Response, type ErrorRequestHandler, type NextFunction} from "express";
import multer, {type FileFilterCallback, MulterError} from "multer";
import sharp from "sharp";
import cors from "cors";


const app = express()

app.use(express.json())

app.use(cors({
    origin: "http://localhost:3000"
}));

type ErrorCode =
    | "INVALID_FILE_TYPE"
    | "FILE_TOO_LARGE"
    | "FILE_REQUIRED"
    | "UPLOAD_ERROR"
    | "INVALID_IMAGE"
    | "IMAGE_TOO_LARGE"
    | "INTERNAL_SERVER_ERROR";

type ImageInfo = {
    format: "jpeg" | "png" | "webp";
    width: number;
    height: number;
    size: number;
}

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
    if (!req.file) {
        return next(
            new ApiError("No image was provided", 400, "FILE_REQUIRED")
        )
    }

    const imageInfo = await validateImage(req.file.buffer)

    res.json({
        "success": true,
        "message": "Image upload successful",
        "file": {
            "filename": req.file.originalname,
            "mimeType": req.file.mimetype,
            ...imageInfo
        }
    });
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