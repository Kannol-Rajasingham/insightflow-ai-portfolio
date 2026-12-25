from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId

from database.mongodb import db


def create_report(doc):
    doc.setdefault("created_at", datetime.now(timezone.utc))
    return db.executive_reports.insert_one(doc)


def list_reports(limit=50, owner_id=None):
    query = {}
    if owner_id:
        query["owner_id"] = owner_id
    return list(db.executive_reports.find(query).sort("created_at", -1).limit(limit))


def get_report_by_id(rep_id, owner_id=None):
    try:
        object_id = ObjectId(rep_id)
    except InvalidId:
        return None
    query = {"_id": object_id}
    if owner_id:
        query["owner_id"] = owner_id
    return db.executive_reports.find_one(query)
