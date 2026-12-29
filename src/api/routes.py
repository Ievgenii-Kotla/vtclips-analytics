import json
from contextlib import contextmanager

from fastapi import APIRouter, Request, Depends
from fastapi.encoders import jsonable_encoder
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse, StreamingResponse

import src.api.services as svc
from src.api.db import get_connection

router = APIRouter()

@router.get("/")
def root(request: Request):
    return svc.main(request)


@router.get("/status")
def status():
    return svc.status()

@router.get("/health", response_class=PlainTextResponse)
def test():
    return "OK"

@router.get("/api/about", response_class=HTMLResponse)
def header_info():
    return svc.about()

@router.get("/api/contact", response_class=HTMLResponse)
def header_info():
    return svc.contact()

@router.get("/api/header-info", response_class=PlainTextResponse)
def header_info(conn=Depends(get_connection)):
    return svc.header_info(conn)

# FastAPI 0.115.13 closes yield dependencies before the response streams.
chart_connection = contextmanager(get_connection)


def stream_tab(records):
    lines = (
        json.dumps(jsonable_encoder(record), ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n"
        for record in records
    )
    return StreamingResponse(lines, media_type="application/x-ndjson", headers={"X-Accel-Buffering": "no"})


@router.get("/api/tab/overview", response_class=StreamingResponse)
def overview():
    return stream_tab(svc.overview(chart_connection))


@router.get("/api/tab/talent", response_class=StreamingResponse)
def talent(name: str = "Calliope"):
    return stream_tab(svc.talent_tab(chart_connection, name))


@router.get("/api/tab/misc", response_class=StreamingResponse)
def miscellaneous():
    return stream_tab(svc.miscellaneous(chart_connection))


@router.get("/api/talent_selector", response_class=JSONResponse)
def talent_selector(conn=Depends(get_connection)):
    return svc.talent_selector(conn)

@router.get("/api/last_update", response_class=PlainTextResponse)
def last_update():
    return svc.last_update()

@router.get("/{full_path:path}")
async def serve_page(request: Request, full_path: str):
    return svc.main(request)
