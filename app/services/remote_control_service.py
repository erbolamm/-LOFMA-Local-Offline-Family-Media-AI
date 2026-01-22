"""
Servicio de Control Remoto optimizado
Inspirado en RustDesk y Chrome Remote Desktop
"""
import asyncio
import base64
import io
import time
from typing import Optional
import mss
import pyautogui
from PIL import Image
import threading
import queue

pyautogui.FAILSAFE = False

class RemoteControlService:
    def __init__(self):
        self.frame_queue = queue.Queue(maxsize=2)  # Buffer pequeño para baja latencia
        self.is_streaming = False
        self.stream_thread: Optional[threading.Thread] = None
        self.quality = 35
        self.scale = 0.7
        self.fps_target = 20
        self.last_frame_time = 0
        self.frame_skip_threshold = 0.033  # ~30fps max
        
    def start_capture_thread(self, quality=35, scale=0.7, fps=20):
        """Inicia captura en thread separado para no bloquear"""
        if self.is_streaming:
            return
            
        self.quality = quality
        self.scale = scale
        self.fps_target = fps
        self.is_streaming = True
        
        self.stream_thread = threading.Thread(target=self._capture_loop, daemon=True)
        self.stream_thread.start()
        
    def stop_capture(self):
        """Detiene la captura"""
        self.is_streaming = False
        if self.stream_thread:
            self.stream_thread.join(timeout=2)
            
    def _capture_loop(self):
        """Loop de captura optimizado"""
        with mss.mss() as sct:
            monitor = sct.monitors[1]
            
            while self.is_streaming:
                start_time = time.time()
                
                # Captura de pantalla
                sct_img = sct.grab(monitor)
                img = Image.frombytes("RGB", sct_img.size, sct_img.bgra, "raw", "BGRX")
                
                # Escalar si es necesario
                if self.scale < 1.0:
                    new_size = (int(img.width * self.scale), int(img.height * self.scale))
                    img = img.resize(new_size, Image.LANCZOS)  # Mejor calidad que NEAREST
                
                # Comprimir
                buf = io.BytesIO()
                img.save(buf, format="JPEG", quality=self.quality, optimize=True)
                frame_data = buf.getvalue()
                
                # Agregar a cola (descartar frames viejos si está llena)
                try:
                    self.frame_queue.put_nowait({
                        'data': frame_data,
                        'timestamp': time.time(),
                        'size': (img.width, img.height)
                    })
                except queue.Full:
                    # Descartar frame viejo y agregar nuevo
                    try:
                        self.frame_queue.get_nowait()
                        self.frame_queue.put_nowait({
                            'data': frame_data,
                            'timestamp': time.time(),
                            'size': (img.width, img.height)
                        })
                    except:
                        pass
                
                # Control de FPS
                elapsed = time.time() - start_time
                sleep_time = max(0.001, (1.0 / self.fps_target) - elapsed)
                time.sleep(sleep_time)
    
    def get_latest_frame(self) -> Optional[bytes]:
        """Obtiene el frame más reciente sin bloquear"""
        try:
            frame = self.frame_queue.get_nowait()
            return frame['data']
        except queue.Empty:
            return None
    
    async def stream_generator(self):
        """Generador async para streaming HTTP"""
        while self.is_streaming:
            frame_data = self.get_latest_frame()
            if frame_data:
                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' + frame_data + b'\r\n')
            else:
                await asyncio.sleep(0.01)  # Pequeña espera si no hay frames
    
    def get_cursor_position(self):
        """Devuelve posición del cursor para renderizado del lado del cliente"""
        try:
            x, y = pyautogui.position()
            screen_w, screen_h = pyautogui.size()
            return {
                'x': x,
                'y': y,
                'x_pct': (x / screen_w) * 100,
                'y_pct': (y / screen_h) * 100
            }
        except:
            return {'x': 0, 'y': 0, 'x_pct': 0, 'y_pct': 0}

# Instancia global
remote_service = RemoteControlService()
