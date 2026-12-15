from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Application
    PORT: int = 3000
    NODE_ENV: str = "development"
    FRONTEND_URL: str = "http://localhost:5173"

    # Database
    DB_HOST: str = "localhost"
    DB_PORT: int = 5432
    DB_USERNAME: str = "omniads"
    DB_PASSWORD: str = "omniads_password"
    DB_DATABASE: str = "omniads"
    DATABASE_URL: str | None = None

    # Redis
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379

    # JWT
    JWT_SECRET: str = "change-this-secret-in-production"
    JWT_EXPIRES_IN: str = "7d"

    # AI Provider
    AI_PROVIDER: str = "anthropic"
    ANTHROPIC_API_KEY: str = ""
    OPENAI_API_KEY: str = ""
    ANTHROPIC_MODEL: str = "claude-3-5-sonnet-20241022"
    OPENAI_MODEL: str = "gpt-4o-mini"
    AI_MAX_REQUESTS_PER_HOUR: int = 10
    AI_CACHE_TTL_SECONDS: int = 3600
    AI_REQUEST_TIMEOUT_MS: int = 30000
    AI_MAX_RETRIES: int = 3
    AI_RETRY_DELAY_MS: int = 1000
    AI_MOCK_MODE: bool = False

    @property
    def sqlalchemy_database_url(self) -> str:
        if self.DATABASE_URL:
            return self.DATABASE_URL
        return (
            f"postgresql+psycopg://{self.DB_USERNAME}:{self.DB_PASSWORD}"
            f"@{self.DB_HOST}:{self.DB_PORT}/{self.DB_DATABASE}"
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
