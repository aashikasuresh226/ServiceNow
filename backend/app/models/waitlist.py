"""People who asked to hear when HVAC Connect opens in their area (homeowners, shops,
technicians). Name, email and company are encrypted; a keyed hash of the email keeps one
entry per person and role."""

from __future__ import annotations

from sqlalchemy import String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, validates

from app.core.db import Base
from app.core.fieldcrypt import EncryptedText, blind_index
from app.models.base import IdMixin, TimestampMixin


class WaitlistEntry(IdMixin, TimestampMixin, Base):
    __tablename__ = "waitlist_entries"
    __table_args__ = (UniqueConstraint("email_hash", "role", name="uq_waitlist_email_role"),)

    role: Mapped[str] = mapped_column(String(16), nullable=False)  # homeowner | shop | technician
    name: Mapped[str] = mapped_column(EncryptedText, nullable=False)
    email: Mapped[str] = mapped_column(EncryptedText, nullable=False)
    email_hash: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    company: Mapped[str | None] = mapped_column(EncryptedText)
    zip_code: Mapped[str | None] = mapped_column(String(10))
    source: Mapped[str | None] = mapped_column(String(32))  # e.g. demo_day (from the QR code)

    @validates("email")
    def _index_email(self, _key: str, value: str) -> str:
        self.email_hash = blind_index("waitlist_email", value) or ""
        return value
