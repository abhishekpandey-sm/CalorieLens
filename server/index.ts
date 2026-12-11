import express, {type Request, type Response, type ErrorRequestHandler, type NextFunction} from "express";
import multer, {type FileFilterCallback} from "multer";


const app = express()

app.use(express.json())

type ErrorCode = 
    | "UPLOAD_ERROR"
    | "INVALID_FILE_TYPE"
    | "FILE_TOO_LARGE"
    | "FILE_REQUIRED"
    | "INTERNAL_SERVER_ERROR"   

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

const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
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



app.post('/api/upload', upload.single('image'), (req, res, next) => {
    if (!req.file) {
        return next(
            new ApiError("No image was provided", 400, "FILE_REQUIRED")
        )
    }

    res.json({
        "success": true,
        "message": "Image upload successful",
        "file": {
            "filename": req.file.originalname,
            "mimeType": req.file.mimetype,
            "size": req.file.size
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