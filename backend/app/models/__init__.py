"""SQLAlchemy models. Import each model module here so Alembic autogenerate can see it."""

from app.db import Base

__all__ = ["Base"]
