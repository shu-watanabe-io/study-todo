"""DB操作（CRUD）ロジック。"""
from typing import Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models, schemas


def get_todos(db: Session, completed: Optional[bool] = None):
    query = select(models.Todo)
    if completed is not None:
        query = query.where(models.Todo.completed == completed)
    query = query.order_by(models.Todo.completed.asc(), models.Todo.created_at.desc())
    return db.scalars(query).all()


def get_todo(db: Session, todo_id: int):
    return db.get(models.Todo, todo_id)


def create_todo(db: Session, todo: schemas.TodoCreate) -> models.Todo:
    db_todo = models.Todo(**todo.model_dump())
    db.add(db_todo)
    db.commit()
    db.refresh(db_todo)
    return db_todo


def update_todo(db: Session, todo_id: int, todo: schemas.TodoUpdate):
    db_todo = get_todo(db, todo_id)
    if not db_todo:
        return None
    for key, value in todo.model_dump(exclude_unset=True).items():
        setattr(db_todo, key, value)
    db.commit()
    db.refresh(db_todo)
    return db_todo


def toggle_todo(db: Session, todo_id: int):
    db_todo = get_todo(db, todo_id)
    if not db_todo:
        return None
    db_todo.completed = not db_todo.completed
    db.commit()
    db.refresh(db_todo)
    return db_todo


def delete_todo(db: Session, todo_id: int) -> bool:
    db_todo = get_todo(db, todo_id)
    if not db_todo:
        return False
    db.delete(db_todo)
    db.commit()
    return True


def clear_completed(db: Session) -> int:
    deleted = (
        db.query(models.Todo).filter(models.Todo.completed.is_(True)).delete()
    )
    db.commit()
    return deleted
