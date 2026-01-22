import psutil
import os
import io
import pyautogui
import ctypes

# Disable failsafe for remote operations
pyautogui.FAILSAFE = False

class SystemService:
    def __init__(self):
        self.base_dir = r"C:\MultimediaFamilia"
        self.papis_dir = os.path.join(self.base_dir, "Papis")
        self.hermanos_dir = os.path.join(self.base_dir, "Hermanos")
        self.inbound_dir = os.path.join(self.base_dir, "Inbound")
        self.shared_dir = os.path.join(self.base_dir, "shared_files")
        
        # Asegurar estructura base
        for d in [self.papis_dir, self.hermanos_dir, self.inbound_dir, self.shared_dir]:
            if not os.path.exists(d):
                try: os.makedirs(d)
                except: pass

    def get_system_stats(self):
        try:
            return {
                "cpu": psutil.cpu_percent(interval=None),
                "ram": psutil.virtual_memory().percent,
                "disk": psutil.disk_usage('/').percent
            }
        except:
            return {"cpu": 0, "ram": 0, "disk": 0}

    def get_processes(self, limit=10):
        procs = []
        for p in psutil.process_iter(['pid', 'name', 'memory_info']):
            try:
                procs.append({
                    "pid": p.info['pid'],
                    "name": p.info['name'],
                    "ram": p.info['memory_info'].rss / (1024 * 1024)
                })
            except: pass
        procs.sort(key=lambda x: x['ram'], reverse=True)
        return procs[:limit]

    def toggle_tablet_mode(self):
        try:
            import winreg, ctypes
            path = r"Software\Microsoft\Windows\CurrentVersion\ImmersiveShell"
            key = winreg.OpenKey(winreg.HKEY_CURRENT_USER, path, 0, winreg.KEY_ALL_ACCESS)
            current, _ = winreg.QueryValueEx(key, "TabletMode")
            new_val = 1 if current == 0 else 0
            winreg.SetValueEx(key, "TabletMode", 0, winreg.REG_DWORD, new_val)
            winreg.SetValueEx(key, "UserInteractionModePreference", 0, winreg.REG_DWORD, new_val)
            winreg.CloseKey(key)
            ctypes.windll.user32.SendMessageTimeoutW(0xFFFF, 0x001A, 0, "ImmersiveShell", 0x0002, 5000, 0)
            return {"success": True, "tablet_mode": bool(new_val)}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def clean_non_essential_processes(self):
        targets = ["chrome.exe", "msedge.exe", "firefox.exe", "brave.exe", "discord.exe", "slack.exe", "teams.exe", "spotify.exe", "steam.exe", "epicgameslauncher.exe", "outlook.exe", "winword.exe", "excel.exe", "powerpnt.exe", "zoom.exe"]
        killed = []
        for p in psutil.process_iter(['name']):
            try:
                name = p.info['name'].lower()
                if name in targets:
                    p.terminate()
                    killed.append(name)
            except: pass
        return {"success": True, "killed": list(set(killed))}

    def get_user_dir(self, ip: str):
        clean_ip = ip.replace(":", "_").replace(".", "_")
        path = os.path.join(self.inbound_dir, clean_ip)
        if not os.path.exists(path):
            os.makedirs(path)
        return path

    def list_files_unified(self, ip: str):
        files = []
        folders = [
            (self.papis_dir, "papis"), 
            (self.hermanos_dir, "hermanos"), 
            (self.shared_dir, "compartidos"),
            (self.get_user_dir(ip), "mis_archivos")
        ]
        video_extensions = ('.mp4', '.mkv', '.avi', '.mov', '.wmv', '.flv', '.webm', '.m4v')
        
        for directory, category in folders:
            if os.path.exists(directory):
                for f in os.listdir(directory):
                    path = os.path.join(directory, f)
                    if os.path.isfile(path):
                        files.append({
                            "name": f,
                            "size": os.path.getsize(path) / (1024 * 1024),
                            "category": category,
                            "type": "video" if f.lower().endswith(video_extensions) else "file"
                        })
        return files

    def get_full_path(self, filename: str, category: str, ip: str):
        if category == "papis": return os.path.join(self.papis_dir, filename)
        if category == "hermanos": return os.path.join(self.hermanos_dir, filename)
        if category == "compartidos": return os.path.join(self.shared_dir, filename)
        return os.path.join(self.get_user_dir(ip), filename)

    def save_uploaded_file(self, filename: str, content: bytes, ip: str):
        # Prefer shared directory for these new uploads
        path = os.path.join(self.shared_dir, filename)
        with open(path, "wb") as f:
            f.write(content)
        return {"success": True, "filename": filename, "category": "compartidos"}

    def mouse_click(self, x_pct, y_pct, button='left'):
        w, h = pyautogui.size()
        if x_pct >= 0 and y_pct >= 0:
            pyautogui.click(x=x_pct/100*w, y=y_pct/100*h, button=button)
        else:
            pyautogui.click(button=button)

    def mouse_move(self, x_pct, y_pct):
        w, h = pyautogui.size()
        pyautogui.moveTo(x_pct/100*w, y_pct/100*h)

    def keyboard_press(self, key):
        pyautogui.press(key)

    def keyboard_type(self, text):
        pyautogui.write(text)

