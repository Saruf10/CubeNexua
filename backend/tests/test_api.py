"""API contract, ownership and security tests."""

from __future__ import annotations

import io

import pytest
from fastapi.testclient import TestClient

from app.db import session_scope
from app.main import app
from app.pipeline import execute_job

CLIENT = "client-test-0001"
OTHER_CLIENT = "client-test-0002"


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def _run_claimed(job_id: str) -> None:
    from app.models import Job, utcnow

    with session_scope() as session:
        row = session.get(Job, job_id)
        assert row is not None
        row.status = "processing"
        row.progress = 5.0
        row.attempts = 1
        row.started_at = utcnow()
        session.flush()
    execute_job(job_id)


def _convert(client: TestClient, *, tool: str, filename: str, content: bytes, mime: str, client_id: str = CLIENT):
    return client.post(
        "/api/convert",
        data={"tool": tool, "settings": "{}"},
        files=[("files", (filename, content, mime))],
        headers={"X-Client-ID": client_id},
    )


def test_health_and_tools(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    response = client.get("/api/tools")
    assert response.status_code == 200
    payload = response.json()
    assert len(payload["tools"]) == 92
    assert len(payload["categories"]) == 12
    assert payload["limits"]["max_upload_mb"] >= 1
    slugs = {tool["slug"] for tool in payload["tools"]}
    assert "pdf-to-word" in slugs
    assert "txt-to-pdf" in slugs


def test_txt_to_pdf_end_to_end(client):
    source = b"CUBE Nexus API test\nSecond line of content.\n"
    created = _convert(client, tool="txt-to-pdf", filename="notes.txt", content=source, mime="text/plain")
    assert created.status_code == 201, created.text
    job = created.json()
    assert job["status"] == "queued"
    assert job["input_files"][0]["name"] == "notes.txt"

    _run_claimed(job["id"])

    fetched = client.get(f"/api/jobs/{job['id']}", headers={"X-Client-ID": CLIENT})
    assert fetched.status_code == 200
    finished = fetched.json()
    assert finished["status"] == "completed"
    assert finished["output"]["filename"].endswith(".pdf")
    assert finished["output"]["size"] > 200
    assert finished["progress"] == 100

    download = client.get(finished["output"]["download_url"])
    assert download.status_code == 200
    assert download.headers["content-type"].startswith("application/pdf")
    assert download.content.startswith(b"%PDF-")


def test_job_ownership_is_enforced(client):
    created = _convert(
        client,
        tool="txt-to-pdf",
        filename="owned.txt",
        content=b"Ownership check\n",
        mime="text/plain",
    )
    job_id = created.json()["id"]

    forbidden = client.get(f"/api/jobs/{job_id}", headers={"X-Client-ID": OTHER_CLIENT})
    assert forbidden.status_code == 404

    listing = client.get("/api/jobs", headers={"X-Client-ID": OTHER_CLIENT}).json()["jobs"]
    assert job_id not in {entry["id"] for entry in listing}

    own_listing = client.get("/api/jobs", headers={"X-Client-ID": CLIENT}).json()["jobs"]
    assert job_id in {entry["id"] for entry in own_listing}


def test_download_token_allows_access_without_client_id(client):
    created = _convert(
        client,
        tool="txt-to-pdf",
        filename="token.txt",
        content=b"Token download\n",
        mime="text/plain",
    )
    job = created.json()
    _run_claimed(job["id"])
    finished = client.get(f"/api/jobs/{job['id']}", headers={"X-Client-ID": CLIENT}).json()

    without_token = client.get(f"/api/download/{job['id']}")
    assert without_token.status_code in {403, 404}

    with_token = client.get(finished["output"]["download_url"])
    assert with_token.status_code == 200
    assert with_token.content.startswith(b"%PDF-")

    tampered = client.get(f"/api/download/{job['id']}?token={job['id']}:9999999999:deadbeef")
    assert tampered.status_code in {403, 404}


def test_delete_removes_job_and_files(client):
    created = _convert(
        client,
        tool="txt-to-pdf",
        filename="delete-me.txt",
        content=b"Delete me\n",
        mime="text/plain",
    )
    job = created.json()
    _run_claimed(job["id"])

    deleted = client.delete(
        f"/api/jobs/{job['id']}",
        params={"token": job["download_token"]},
    )
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True

    after = client.get(f"/api/jobs/{job['id']}", headers={"X-Client-ID": CLIENT})
    assert after.status_code == 404


def test_wrong_file_type_is_rejected(client):
    response = _convert(
        client,
        tool="pdf-to-txt",
        filename="fake.pdf",
        content=b"This is not really a PDF file.",
        mime="application/pdf",
    )
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert detail["code"] in {"unsupported_type", "wrong_file_type", "corrupt_document"}


def test_unknown_tool_is_rejected(client):
    response = _convert(
        client,
        tool="nonexistent-tool-xyz",
        filename="clip.txt",
        content=b"not a video",
        mime="text/plain",
    )
    assert response.status_code == 404
    assert response.json()["detail"]["code"] == "unknown_tool"


def test_password_protected_pdf_is_rejected(client):
    import fitz

    buffer = io.BytesIO()
    document = fitz.open()
    page = document.new_page()
    page.insert_text((72, 72), "secret")
    document.save(buffer, encryption=fitz.PDF_ENCRYPT_AES_256, owner_pw="owner", user_pw="user")
    document.close()

    response = _convert(
        client,
        tool="pdf-to-txt",
        filename="locked.pdf",
        content=buffer.getvalue(),
        mime="application/pdf",
    )
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "password_protected"


def test_admin_endpoints_require_key(client):
    unauthorized = client.get("/api/admin/stats")
    assert unauthorized.status_code == 401

    authorized = client.get("/api/admin/stats", headers={"X-Admin-Key": "test-admin-key"})
    assert authorized.status_code == 200
    payload = authorized.json()
    assert "workers" in payload
    assert payload["total_jobs"] >= 1


def test_job_list_requires_identity(client):
    response = client.get("/api/jobs")
    assert response.status_code == 200
    assert response.json()["jobs"] == []
