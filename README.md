# TODOアプリ（Python / FastAPI版）

FastAPI + SQLAlchemy（SQLite）で作成したTODOアプリです。バックエンドAPIと、それを利用するシンプルなフロントエンド（HTML/CSS/JS）を同梱しています。

## 機能

- タスクの追加・編集・削除
- 詳細（メモ）の記載・編集
- 完了/未完了の切り替え
- 優先度（低・中・高）、期限日の設定
- フィルター（すべて／未完了／完了済み）
- 完了済みタスクの一括削除
- SQLiteによるデータ永続化（`todo.db`）

## セットアップ

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

## 起動

```bash
uvicorn app.main:app --reload --port 8000
```

ブラウザで [http://localhost:8000](http://localhost:8000) を開いてください。

## テスト

```bash
pytest
```

## API概要

| メソッド | パス                    | 説明                     |
| -------- | ----------------------- | ------------------------ |
| GET      | /api/todos               | 一覧取得（`?completed=`で絞り込み可） |
| POST     | /api/todos               | 新規作成                 |
| GET      | /api/todos/{id}          | 1件取得                 |
| PUT      | /api/todos/{id}          | 更新                     |
| PATCH    | /api/todos/{id}/toggle   | 完了状態のトグル         |
| DELETE   | /api/todos/{id}          | 削除                     |
| DELETE   | /api/todos/completed     | 完了済みを一括削除       |

対話的なAPIドキュメントは [http://localhost:8000/docs](http://localhost:8000/docs) で確認できます。

## ディレクトリ構成

```
study-todo/
├── app/
│   ├── main.py       # FastAPIアプリ本体・ルーティング
│   ├── models.py     # SQLAlchemyモデル
│   ├── schemas.py    # Pydanticスキーマ
│   ├── crud.py       # DB操作
│   └── database.py   # DB接続設定
├── static/           # フロントエンド（HTML/CSS/JS）
├── tests/            # pytestテスト
└── requirements.txt
```
