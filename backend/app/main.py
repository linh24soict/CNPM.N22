from fastapi import FastAPI

app = FastAPI(
    title="CNPM.N22 API",
    description="Backend for management system",
    version="1.0.0"
)

@app.get("/")
def home():
    return {
        "message": "CNPM.N22 API is running"
    }

@app.get("/hello")
def hello():
    return {
        "message": "Hello Python"
    }
