import docker
from typing import List, Dict, Any

class DockerClient:
    def __init__(self):
        try:
            self.client = docker.from_env()
        except docker.errors.DockerException as e:
            print(f"Error connecting to Docker: {e}")
            self.client = None

    def list_containers(self) -> List[Dict[str, Any]]:
        if not self.client:
            return [{"error": "Docker not connected"}]
        
        containers = self.client.containers.list(all=True)
        return [
            {
                "id": c.short_id,
                "name": c.name,
                "status": c.status,
                "image": c.image.tags[0] if c.image.tags else "unknown"
            }
            for c in containers
        ]

    def start_container(self, container_id: str) -> str:
        if not self.client: return "Docker not connected"
        try:
            container = self.client.containers.get(container_id)
            container.start()
            return f"Container {container.name} started."
        except Exception as e:
            return f"Error starting container: {str(e)}"

    def stop_container(self, container_id: str) -> str:
        if not self.client: return "Docker not connected"
        try:
            container = self.client.containers.get(container_id)
            container.stop()
            return f"Container {container.name} stopped."
        except Exception as e:
            return f"Error stopping container: {str(e)}"

    def get_logs(self, container_id: str, tail: int = 20) -> str:
        if not self.client: return "Docker not connected"
        try:
            container = self.client.containers.get(container_id)
            return container.logs(tail=tail).decode('utf-8')
        except Exception as e:
            return f"Error getting logs: {str(e)}"
