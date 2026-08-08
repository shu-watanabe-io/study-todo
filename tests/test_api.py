import sys
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.database import Base  # noqa: E402
from app.main import app, get_db  # noqa: E402

# StaticPoolで単一コネクションを使い回すことで、テスト全体で同じ
# インメモリDBを共有する（そうしないとテーブルが見えなくなる）。
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base.metadata.create_all(bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)


def test_create_and_list_todo():
    res = client.post("/api/todos", json={"title": "牛乳を買う", "priority": "high"})
    assert res.status_code == 201
    data = res.json()
    assert data["title"] == "牛乳を買う"
    assert data["completed"] is False
    assert data["priority"] == "high"

    res = client.get("/api/todos")
    assert res.status_code == 200
    assert any(t["title"] == "牛乳を買う" for t in res.json())


def test_create_requires_title():
    res = client.post("/api/todos", json={"title": ""})
    assert res.status_code == 422


def test_toggle_and_delete_todo():
    res = client.post("/api/todos", json={"title": "テスト太郎"})
    todo_id = res.json()["id"]

    res = client.patch(f"/api/todos/{todo_id}/toggle")
    assert res.status_code == 200
    assert res.json()["completed"] is True

    res = client.delete(f"/api/todos/{todo_id}")
    assert res.status_code == 204

    res = client.get(f"/api/todos/{todo_id}")
    assert res.status_code == 404


def test_update_todo():
    res = client.post("/api/todos", json={"title": "元のタイトル"})
    todo_id = res.json()["id"]

    res = client.put(f"/api/todos/{todo_id}", json={"title": "更新後のタイトル"})
    assert res.status_code == 200
    assert res.json()["title"] == "更新後のタイトル"


def test_clear_completed():
    client.post("/api/todos", json={"title": "A"})
    res = client.post("/api/todos", json={"title": "B"})
    b_id = res.json()["id"]
    client.patch(f"/api/todos/{b_id}/toggle")

    res = client.delete("/api/todos/completed")
    assert res.status_code == 200
    assert res.json()["deleted"] >= 1

    res = client.get(f"/api/todos/{b_id}")
    assert res.status_code == 404


def test_description_create_and_update():
    res = client.post(
        "/api/todos", json={"title": "詳細付きタスク", "description": "買うもの: 牛乳、卵"}
    )
    assert res.status_code == 201
    data = res.json()
    assert data["description"] == "買うもの: 牛乳、卵"
    todo_id = data["id"]

    res = client.put(f"/api/todos/{todo_id}", json={"description": "更新後の詳細"})
    assert res.status_code == 200
    assert res.json()["description"] == "更新後の詳細"

    res = client.put(f"/api/todos/{todo_id}", json={"description": None})
    assert res.status_code == 200
    assert res.json()["description"] is None


def test_not_found_errors():
    assert client.get("/api/todos/99999").status_code == 404
    assert client.put("/api/todos/99999", json={"title": "x"}).status_code == 404
    assert client.patch("/api/todos/99999/toggle").status_code == 404
    assert client.delete("/api/todos/99999").status_code == 404
