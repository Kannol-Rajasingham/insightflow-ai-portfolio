import logging

from bson import ObjectId
from bson.errors import InvalidId
from pymongo.errors import PyMongoError

from database.mongodb import db

logger = logging.getLogger(__name__)


def save_forecast(run, results):
    run_id = run["_id"]
    try:
        for offset in range(0, len(results), 5000):
            db.forecast_results.insert_many(results[offset:offset + 5000])
        db.forecast_runs.insert_one(run)
    except PyMongoError:
        try:
            if db.forecast_runs.find_one({"_id": run_id}, {"_id": 1}) is not None:
                return
            db.forecast_results.delete_many({"forecast_run_id": run_id})
        except PyMongoError:
            logger.exception("Could not clean up unpublished forecast %s", run_id)
        raise


def list_forecast_runs(limit=50, owner_id=None, dataset_id=None):
    query = {}
    if owner_id:
        query["owner_id"] = owner_id
    if dataset_id:
        query["dataset_id"] = dataset_id
    return list(db.forecast_runs.find(query).sort([("generated_at", -1), ("_id", -1)]).limit(limit))


def get_forecast_run_by_id(run_id, owner_id=None):
    if not run_id:
        return None
    try:
        object_id = ObjectId(run_id)
    except (InvalidId, TypeError):
        return None
    query = {"_id": object_id}
    if owner_id:
        query["owner_id"] = owner_id
    return db.forecast_runs.find_one(query)


def get_forecast_results_by_run_id(run_id, owner_id=None):
    query = {"forecast_run_id": ObjectId(run_id)}
    if owner_id:
        query["owner_id"] = owner_id
    projection = {"_id": 0, "owner_id": 0, "forecast_run_id": 0}
    return list(db.forecast_results.find(query, projection))


def delete_forecast_run(run_id, owner_id=None):
    run = get_forecast_run_by_id(run_id, owner_id)
    if not run:
        return None
    query = {"_id": run["_id"]}
    if owner_id:
        query["owner_id"] = owner_id
    result = db.forecast_runs.delete_one(query)
    if result.deleted_count:
        db.forecast_results.delete_many({"forecast_run_id": run["_id"]})
    return result
