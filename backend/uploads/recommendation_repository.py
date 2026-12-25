from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId

from database.mongodb import db


def create_recommendation(doc):
    doc.setdefault("generated_at", datetime.now(timezone.utc))
    return db.recommendations.insert_one(doc)


def list_recommendations(limit=50, owner_id=None):
    query = {}
    if owner_id:
        query["owner_id"] = owner_id
    return list(db.recommendations.find(query).sort("generated_at", -1).limit(limit))


def get_recommendation_by_id(rec_id, owner_id=None):
    try:
        object_id = ObjectId(rec_id)
    except InvalidId:
        return None
    query = {"_id": object_id}
    if owner_id:
        query["owner_id"] = owner_id
    return db.recommendations.find_one(query)
