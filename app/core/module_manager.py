import os
import json

class ModuleManager:
    def __init__(self):
        self.state_file = "module_states.json"
        self.default_states = {
            "ai": False,
            "docker": False,
            "system": False,
            "viewer": False
        }
        self.states = self.default_states # Siempre empezar con todo apagado al arrancar el servidor

    def _load_states(self):
        if os.path.exists(self.state_file):
            try:
                with open(self.state_file, "r") as f:
                    return {**self.default_states, **json.load(f)}
            except:
                return self.default_states
        return self.default_states

    def _save_states(self):
        with open(self.state_file, "w") as f:
            json.dump(self.states, f)

    def get_state(self, module_name):
        return self.states.get(module_name, False)

    def set_state(self, module_name, enabled):
        if module_name in self.states:
            self.states[module_name] = enabled
            self._save_states()
            return True
        return False

    def get_all_states(self):
        return self.states

module_manager = ModuleManager()
