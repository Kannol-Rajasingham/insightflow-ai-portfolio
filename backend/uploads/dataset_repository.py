from datetime import datetime

from bson import ObjectId
from bson.errors import InvalidId

from database.mongodb import db


def serialize_dataset(doc):
    if not doc:
        return None
    uploaded_at = doc.get("uploaded_at")
    return {
        "id": str(doc["_id"]),
        "filename": doc["filename"],
        "uploaded_at": uploaded_at.isoformat() if isinstance(uploaded_at, datetime) else uploaded_at,
        "is_active": doc.get("is_active", False),
        **({"analytics": doc["analytics"]} if "analytics" in doc else {}),
    }


def list_datasets():
    return list(db.datasets.find({"is_deleted": {"$ne": True}}).sort("uploaded_at", -1))


def list_datasets_for_user(owner_id):
    active = get_active_dataset_for_user(owner_id)
    active_id = active["_id"] if active else None
    docs = list(db.datasets.find(
        {"is_deleted": {"$ne": True}, "owner_id": owner_id}
    ).sort("uploaded_at", -1))
    for doc in docs:
        doc["is_active"] = doc["_id"] == active_id
    return docs


def get_active_dataset():
    return db.datasets.find_one({"is_active": True, "is_deleted": {"$ne": True}})


def get_dataset_by_id(dataset_id, owner_id=None):
    try:
        object_id = ObjectId(dataset_id)
    except (InvalidId, TypeError):
        return None
    query = {"_id": object_id, "is_deleted": {"$ne": True}}
    if owner_id:
        query["owner_id"] = owner_id
    return db.datasets.find_one(query)


def get_active_dataset_for_user(user_id):
    selection = db.active_datasets.find_one({"_id": user_id})
    if selection is not None:
        doc = get_dataset_by_id(selection["dataset_id"], user_id)
        if doc:
            doc["is_active"] = True
        return doc
    return db.datasets.find_one(
        {"is_active": True, "owner_id": user_id, "is_deleted": {"$ne": True}},
        sort=[("uploaded_at", -1), ("_id", -1)],
    )


def create_dataset(dataset):
    return db.datasets.insert_one(dataset)


def set_active(dataset_id, owner_id=None):
    doc = get_dataset_by_id(dataset_id, owner_id)
    if not doc:
        return None
    if owner_id:
        db.active_datasets.update_one(
            {"_id": owner_id}, {"$set": {"dataset_id": doc["_id"]}}, upsert=True,
        )
    else:
        db.datasets.update_many({"owner_id": None, "is_active": True}, {"$set": {"is_active": False}})
        db.datasets.update_one({"_id": doc["_id"]}, {"$set": {"is_active": True}})
    doc["is_active"] = True
    return doc


def delete_dataset(dataset_id, owner_id=None):
    doc = get_dataset_by_id(dataset_id, owner_id)
    if not doc:
        return None
    return db.datasets.update_one(
        {"_id": doc["_id"], "is_deleted": {"$ne": True}},
        {"$set": {"is_deleted": True, "is_active": False}},
    )