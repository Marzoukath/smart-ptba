from sqlalchemy import Column, String
from sqlalchemy.orm import relationship
from ..base import BaseModel

class Permission(BaseModel):
    __tablename__ = "permissions"
    
    code = Column(String(100), unique=True, index=True, nullable=False) # ex: 'DOWNLOAD_PPM'
    ressource = Column(String(50), nullable=False) # ex: 'DOCUMENT'
    description = Column(String(255))
    

    roles = relationship("Role", secondary="role_permissions", back_populates="permissions")