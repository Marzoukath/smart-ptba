import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import declarative_base


Base = declarative_base()

class BaseModel(Base):
    """
    Modèle de base abstrait.
    Toutes les classes de notre application hériteront de ce modèle.
    """
    __abstract__ = True  # Empêche SQLAlchemy de créer une table nommée "basemodel"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False) # Permet l'archivage (Soft Delete)