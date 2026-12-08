from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration, read from environment variables (or a local .env file).

    Every field is required: the application fails fast at startup with a
    validation error if any variable listed in .env.example is missing.
    """

    mongodb_uri: str
    database_name: str
    jwt_secret: str
    jwt_algorithm: str
    access_token_expire_minutes: int
    cors_origins: str

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
