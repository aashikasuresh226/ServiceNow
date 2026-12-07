"""The waitlist from the demo-day QR code: public sign-up, one entry per email and role,
encrypted at rest, and a CSV export for the admin."""

from __future__ import annotations

import httpx
from sqlalchemy import text

from app.container import Container
from tests.conftest import ADMIN_KEY


async def test_join_waitlist_dedupes_and_exports(
    client: httpx.AsyncClient, container: Container
) -> None:
    body = {
        "role": "shop",
        "name": "Sam Rivera",
        "email": "Sam@Example.com",
        "company": "Peach Air",
        "zip_code": "30303",
        "source": "demo_day",
    }
    assert (await client.post("/waitlist", json=body)).json() == {"ok": True}
    # Same person, same role: updated, not duplicated.
    again = {**body, "email": "sam@example.com", "company": "Peach Air & Heat"}
    assert (await client.post("/waitlist", json=again)).status_code == 200
    # Same email as a homeowner is a separate entry.
    assert (
        await client.post("/waitlist", json={**body, "role": "homeowner", "company": None})
    ).status_code == 200

    async with container.session_factory() as session:
        raw = (await session.execute(text("SELECT email, name FROM waitlist_entries"))).all()
    assert len(raw) == 2
    assert all("example.com" not in r[0] and "Sam" not in r[1] for r in raw)  # stored encrypted

    assert (await client.get("/admin/waitlist")).status_code == 401
    csv = (await client.get("/admin/waitlist", headers={"X-Admin-Key": ADMIN_KEY})).text
    assert csv.splitlines()[0] == "joined,role,name,email,company,zip,source"
    assert "Peach Air & Heat" in csv and csv.count("sam@example.com") == 2


async def test_waitlist_rejects_bad_input(client: httpx.AsyncClient) -> None:
    bad = [
        {"role": "admin", "name": "A", "email": "a@example.com"},
        {"role": "shop", "name": "", "email": "a@example.com"},
        {"role": "shop", "name": "A", "email": "not-an-email"},
        {"role": "shop", "name": "A", "email": "a@example.com", "zip_code": "3030"},
    ]
    for body in bad:
        assert (await client.post("/waitlist", json=body)).status_code == 422
