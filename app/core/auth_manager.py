import json
import os

class AuthManager:
    def __init__(self):
        self.file_path = "authorized_ips.json"
        self.default_config = {
            "authorized_ips": {
                "127.0.0.1": {"role": "admin", "enabled": True},
                "::1": {"role": "admin", "enabled": True},
                "localhost": {"role": "admin", "enabled": True}
            },
            "authorized_suffixes": {
                ".20": {"role": "admin", "enabled": True}
            }
        }
        self.config = self._load_config()
        self.pending_attempts = {} # {ip: timestamp}

    def _normalize_ip(self, ip: str):
        if ip.startswith("::ffff:"):
            return ip[7:]
        return ip

    def _load_config(self):
        if os.path.exists(self.file_path):
            try:
                with open(self.file_path, "r") as f:
                    return {**self.default_config, **json.load(f)}
            except:
                return self.default_config
        return self.default_config

    def _save_config(self):
        with open(self.file_path, "w") as f:
            json.dump(self.config, f, indent=4)

    def is_authorized(self, ip: str):
        ip = self._normalize_ip(ip)
        
        # Check explicit dict
        auth_ips = self.config.get("authorized_ips", {})
        if ip in auth_ips and auth_ips[ip].get("enabled", True):
            return True
            
        # Check suffixes
        auth_suffixes = self.config.get("authorized_suffixes", {})
        for suffix, data in auth_suffixes.items():
            if ip.endswith(suffix) and data.get("enabled", True):
                return True
        
        # Record unauthorized attempt
        import time
        self.pending_attempts[ip] = time.time()
        return False

    def get_role(self, ip: str):
        ip = self._normalize_ip(ip)
        
        auth_ips = self.config.get("authorized_ips", {})
        if ip in auth_ips:
            return auth_ips[ip].get("role", "user")
            
        auth_suffixes = self.config.get("authorized_suffixes", {})
        for suffix, data in auth_suffixes.items():
            if ip.endswith(suffix):
                return data.get("role", "admin")
        
        return "guest"

    def is_admin(self, ip: str):
        role = self.get_role(ip)
        return role in ["admin", "mama"]

    def is_kids(self, ip: str):
        role = self.get_role(ip)
        return role == "niños"

    def get_pending_ips(self):
        return self.pending_attempts

    def add_ip(self, ip: str, role: str = "user"):
        ip = self._normalize_ip(ip)
        
        auth_ips = self.config.get("authorized_ips", {})
        
        # Determine a friendly name based on role if not existing
        existing_name = auth_ips.get(ip, {}).get("name")
        if not existing_name:
            if role == "admin": name = "Administrador"
            elif role == "mama": name = "Mamá/Papá"
            elif role == "niños": name = "Niño/a"
            else: name = "Dispositivo"
        else:
            name = existing_name

        auth_ips[ip] = {
            "role": role, 
            "enabled": True, 
            "name": name
        }
        self.config["authorized_ips"] = auth_ips
        
        self._save_config()
        if ip in self.pending_attempts:
            del self.pending_attempts[ip]
        return True

    def remove_ip(self, ip: str):
        changed = False
        auth_ips = self.config.get("authorized_ips", {})
        
        if ip in auth_ips:
            del auth_ips[ip]
            changed = True
            
        if changed:
            self._save_config()
            return True
        return False

    def get_config(self):
        return self.config

auth_manager = AuthManager()
