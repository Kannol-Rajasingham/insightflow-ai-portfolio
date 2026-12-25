from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId

from database.mongodb import db


def create_scenario_run(doc):
    doc.setdefault("created_at", datetime.now(timezone.utc))
    return db.scenario_runs.insert_one(doc)


def list_scenarios(limit=50, owner_id=None):
    query = {}
    if owner_id:
        query["owner_id"] = owner_id
    return list(db.scenario_runs.find(query).sort("created_at", -1).limit(limit))


def get_scenario_by_id(scenario_id, owner_id=None):
    try:
        object_id = ObjectId(scenario_id)
    except InvalidId:
        return None
    query = {"_id": object_id}
    if owner_id:
        query["owner_id"] = owner_id
    return db.scenario_runs.find_one(query)


def record_scenario_execution(scenario_id, owner_id, run_id, metrics):
    return db.scenario_runs.update_one(
        {"_id": scenario_id, "owner_id": owner_id},
        {"$set": {"last_executed_run_id": run_id, "summary_metrics": metrics}},
    )


def delete_scenario(scenario_id, owner_id=None):
    try:
        object_id = ObjectId(scenario_id)
    except InvalidId:
        return None
    query = {"_id": object_id}
    if owner_id:
        query["owner_id"] = owner_id
    return db.scenario_runs.delete_one(query)
