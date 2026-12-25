import logging
from datetime import datetime, timezone

from fastapi import Request
from pymongo.errors import PyMongoError
from starlette.concurrency import run_in_threadpool
from starlette.middleware.base import BaseHTTPMiddleware

from database.mongodb import db

logger = logging.getLogger(__name__)


class AuditMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        if request.method in {"POST", "PUT", "DELETE", "PATCH"} and response.status_code < 400:
            route = request.scope.get("route")
            audit_log = {
                "method": request.method,
                "path": getattr(route, "path", request.url.path),
                "status_code": response.status_code,
                "client_ip": request.client.host if request.client else None,
                "timestamp": datetime.now(timezone.utc),
            }
            try:
                await run_in_threadpool(db.audit_logs.insert_one, audit_log)
            except PyMongoError:
                logger.warning("Could not write the audit event", exc_info=True)
        return response
