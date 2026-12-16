"""
Configuration de l'application
"""
from pydantic_settings import BaseSettings
from functools import lru_cache
from urllib.parse import quote_plus


class Settings(BaseSettings):
    """Configuration globale"""
    
    # Database
    DB_HOST: str = "localhost"
    DB_PORT: int = 5432
    DB_NAME: str = "budget_ptba"
    DB_USER: str = "postgres"
    DB_PASSWORD: str = ""
    
    # API Keys
    GROQ_API_KEY: str = ""
    
    # Application
    APP_NAME: str = "Estimation Budgétaire PTBA 2026"
    DEBUG: bool = True
    
    # AI Models
    EMBEDDING_MODEL: str = "intfloat/multilingual-e5-small"
    LLM_MODEL: str = "llama-3.1-70b-versatile"
    
    # Search
    DEFAULT_TOP_K: int = 10
    
    class Config:
        env_file = ".env"
        case_sensitive = True
    
    @property
    def DATABASE_URL(self) -> str:
        # Encoder le mot de passe pour gérer les caractères spéciaux
        password_encoded = quote_plus(self.DB_PASSWORD)
        return f"postgresql://{self.DB_USER}:{password_encoded}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
