from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import get_settings
from app.core.database import Base, engine
from app.routers import ai_analyses, auth, dashboard, health, recommendations
from app.routers.features import register_feature_routers


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="OmniAds Backend",
        version="1.0.0",
        description="AI-Powered Advertising Intelligence Agent (FastAPI)",
        lifespan=lifespan,
    )

    allowed_origins = list(
        {
            settings.FRONTEND_URL,
            "http://localhost:5173",
            "http://localhost:3000",
            "http://localhost",
        }
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health.router)
    app.include_router(auth.router)
    app.include_router(dashboard.router)
    app.include_router(recommendations.router)
    app.include_router(ai_analyses.router)
    register_feature_routers(app)

    return app


app = create_app()
