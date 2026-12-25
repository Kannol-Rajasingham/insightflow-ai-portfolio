import re
from datetime import datetime, timezone
from bson import ObjectId
from bson.errors import InvalidId
from database.mongodb import db


def create_user(doc):
    db.users.create_index(
        "normalized_email", unique=True,
        partialFilterExpression={"normalized_email": {"$type": "string"}},
    )
    doc.setdefault("created_at", datetime.now(timezone.utc))
    return db.users.insert_one(doc)


def get_user_by_email(email):
    normalized = email.strip().lower()
    user = db.users.find_one({"normalized_email": normalized})
    if user is not None:
        return user
    return db.users.find_one({
        "normalized_email": {"$exists": False},
        "email": {"$regex": f"^{re.escape(normalized)}$", "$options": "i"},
    })


def get_user_by_id(user_id):
    try:
        oid = ObjectId(user_id)
    except InvalidId:
        return None
    return db.users.find_one({"_id": oid})
