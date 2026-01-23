import os
import uvicorn
from fastapi import FastAPI, Request, HTTPException, Header, Depends, WebSocket, File, UploadFile
from fastapi.staticfiles import StaticFiles
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Core & Services
from app.core.module_manager import module_manager
from app.core.auth_manager import auth_manager
from app.services.system_service import SystemService
from app.services.remote_control_service import remote_service
from app.services.docker_client import DockerClient
from app.services.ai_service import AIService
from app.services.audio_service import AudioService

app = FastAPI(title="AI Control Center Pro")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Init Services
system = SystemService()
docker = DockerClient()
audio = AudioService()
ai = AIService(docker, system)

async def verify_pin(request: Request):
    client_host = request.client.host
    if auth_manager.is_authorized(client_host):
        return True
    
    raise HTTPException(
        status_code=403, 
        detail={"msg": "Acceso en espera de autorización", "ip": client_host}
    )

# --- API ROUTES ---

@app.get("/api/whoami")
async def who_am_i(request: Request):
    ip = request.client.host
    return {
        "ip": ip,
        "role": auth_manager.get_role(ip),
        "is_admin": auth_manager.is_admin(ip),
        "is_kids": auth_manager.is_kids(ip)
    }

@app.get("/api/system/stats", dependencies=[Depends(verify_pin)])
async def get_stats():
    if not module_manager.get_state("system"):
        return {"cpu": 0, "ram": 0, "disk": 0, "active": False}
    return system.get_system_stats()

@app.post("/api/system/clean", dependencies=[Depends(verify_pin)])
async def clean_system():
    return system.clean_non_essential_processes()

@app.get("/api/system/cursor", dependencies=[Depends(verify_pin)])
async def get_cursor():
    if not module_manager.get_state("viewer"):
        return {"active": False}
    return remote_service.get_cursor_position()

@app.post("/api/system/tablet_mode", dependencies=[Depends(verify_pin)])
async def toggle_tablet():
    return system.toggle_tablet_mode()

@app.get("/api/system/screen")
async def stream_screen(request: Request, hq: bool = False):
    await verify_pin(request)
    if not module_manager.get_state("viewer"):
        raise HTTPException(status_code=403, detail="Visor desactivado")
    
    remote_service.start_capture_thread(quality=60 if hq else 35, scale=0.9 if hq else 0.7)
    return StreamingResponse(remote_service.stream_generator(), media_type="multipart/x-mixed-replace;boundary=frame")

@app.get("/api/config/ips", dependencies=[Depends(verify_pin)])
async def get_ips(request: Request):
    config = auth_manager.get_config()
    return {
        **config,
        "pending_ips": auth_manager.get_pending_ips(),
        "is_admin": auth_manager.is_admin(request.client.host)
    }

@app.post("/api/config/ips", dependencies=[Depends(verify_pin)])
async def add_ip(data: dict):
    ip = data.get("ip")
    role = data.get("role", "user")
    if ip: return {"success": auth_manager.add_ip(ip, role)}
    return {"success": False}

@app.delete("/api/config/ips/{ip}", dependencies=[Depends(verify_pin)])
async def remove_ip(ip: str):
    return {"success": auth_manager.remove_ip(ip)}

@app.get("/api/system/files", dependencies=[Depends(verify_pin)])
async def list_files(request: Request):
    return system.list_files_unified(request.client.host)

@app.get("/api/files/stream")
async def stream_video(filename: str, category: str, request: Request, range: str = Header(None)):
    await verify_pin(request)
    path = system.get_full_path(filename, category, request.client.host)
    if not os.path.exists(path):
        raise HTTPException(status_code=404)
    
    import mimetypes
    mime_type, _ = mimetypes.guess_type(path)
    if not mime_type:
        mime_type = "video/mp4"

    file_size = os.path.getsize(path)
    
    if range:
        start, end = 0, None
        range_parts = range.replace("bytes=", "").split("-")
        if range_parts[0]:
            start = int(range_parts[0])
        if len(range_parts) > 1 and range_parts[1]:
            end = int(range_parts[1])
        else:
            end = file_size - 1
            
        chunk_size = 1024 * 1024 # 1MB
        if end - start + 1 > chunk_size:
            end = start + chunk_size - 1

        def iterfile():
            with open(path, mode="rb") as f:
                f.seek(start)
                yield f.read(end - start + 1)

        headers = {
            "Content-Range": f"bytes {start}-{end}/{file_size}",
            "Accept-Ranges": "bytes",
            "Content-Length": str(end - start + 1),
        }
        return StreamingResponse(iterfile(), status_code=206, headers=headers, media_type=mime_type)

    def iterfile():
        with open(path, mode="rb") as file_like:
            yield from file_like

    return StreamingResponse(iterfile(), media_type=mime_type, headers={"Accept-Ranges": "bytes"})

@app.get("/api/files/download/{filename}", dependencies=[Depends(verify_pin)])
async def download_file(filename: str, category: str, request: Request):
    path = system.get_full_path(filename, category, request.client.host)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Archivo no encontrado")
    return FileResponse(path, filename=filename)

@app.post("/api/files/upload", dependencies=[Depends(verify_pin)])
async def upload_file(request: Request, file: UploadFile = File(...)):
    content = await file.read()
    return system.save_uploaded_file(file.filename, content, request.client.host)

@app.post("/api/chat", dependencies=[Depends(verify_pin)])
async def chat(data: dict):
    return ai.process_message(data.get("message", ""))

# --- Remote Input ---
@app.post("/api/system/mouse/click", dependencies=[Depends(verify_pin)])
async def mouse_click(x_pct: float, y_pct: float, button: str = "left"):
    system.mouse_click(x_pct, y_pct, button)
    return {"success": True}

@app.post("/api/system/mouse/move", dependencies=[Depends(verify_pin)])
async def mouse_move(x_pct: float, y_pct: float):
    system.mouse_move(x_pct, y_pct)
    return {"success": True}

@app.post("/api/system/keyboard/press", dependencies=[Depends(verify_pin)])
async def keyboard_press(key: str):
    system.keyboard_press(key)
    return {"success": True}

# --- Module Control ---
@app.get("/api/modules", dependencies=[Depends(verify_pin)])
async def get_modules():
    return module_manager.get_all_states()

@app.post("/api/modules/{name}", dependencies=[Depends(verify_pin)])
async def set_module(name: str, enabled: bool):
    success = module_manager.set_state(name, enabled)
    
    # Side effects: Real actions when toggling modules
    if name == "viewer":
        if not enabled:
            remote_service.stop_capture()
        # If enabled, it starts capturing on first request to /api/system/screen
            
    elif name == "ai":
        if enabled:
            # Intentar arrancar Ollama si no responde
            import subprocess
            try:
                # Comprobar si Ollama está corriendo
                import requests
                requests.get("http://localhost:11434/api/tags", timeout=1)
            except:
                # Si falla, intentar arrancarlo (asumiendo que está en el PATH)
                subprocess.Popen(["ollama", "serve"], shell=True, creationflags=subprocess.CREATE_NO_WINDOW)
        else:
            # Opcionalmente matar ollama, pero suele ser mejor dejarlo en segundo plano 
            # o solo apagar la capacidad de respuesta de la IA en la UI
            pass

    elif name == "docker":
        if enabled:
            # Intentar arrancar Docker Desktop si no corre
            if not docker.client:
                import subprocess
                subprocess.Popen(["C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe"], shell=True)
                
    return {"success": success, "module": name, "enabled": enabled}

# Static Files & Frontend
static_dir = os.path.join(os.path.dirname(__file__), "static")

@app.get("/")
async def read_index():
    return FileResponse(os.path.join(static_dir, "index.html"))

app.mount("/static", StaticFiles(directory=static_dir), name="static")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
