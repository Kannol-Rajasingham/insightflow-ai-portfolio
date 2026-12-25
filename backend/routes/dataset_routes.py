from fastapi import APIRouter, UploadFile, File, Depends
from services.dependencies import get_current_user

from services.dataset_service import (
    delete_dataset_by_id,
    get_active,
    get_active_analytics,
    get_active_products,
    get_all_datasets,
    set_active_dataset,
    upload_dataset,
)

router = APIRouter(
    prefix="/datasets",
    tags=["Datasets"],
)


@router.post("/upload")
def upload_dataset_route(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):

    return upload_dataset(file, current_user)


@router.get("")
def list_datasets_route(current_user: dict = Depends(get_current_user)):

    return {"datasets": get_all_datasets(current_user)}


@router.get("/active")
def get_active_dataset_route(current_user: dict = Depends(get_current_user)):

    return {"dataset": get_active(current_user)}


@router.get("/active/analytics")
def get_active_analytics_route(current_user: dict = Depends(get_current_user)):

    return {"analytics": get_active_analytics(current_user)}


@router.get("/active/products")
def get_active_products_route(current_user: dict = Depends(get_current_user)):

    return {"products": get_active_products(current_user)}


@router.post("/set-active/{dataset_id}")
def set_active_route(dataset_id: str, current_user: dict = Depends(get_current_user)):

    return set_active_dataset(dataset_id, current_user)


@router.delete("/{dataset_id}")
def delete_dataset_route(dataset_id: str, current_user: dict = Depends(get_current_user)):

    return delete_dataset_by_id(dataset_id, current_user)
