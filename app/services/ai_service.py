from openai import OpenAI
import json
import os
from .docker_client import DockerClient
# Import type for check
if False: 
    from .system_service import SystemService

# Use localhost for Ollama by default
OLLAMA_BASE_URL = "http://localhost:11434/v1"
MODEL_NAME = "llama3" # Default, can be changed via environment variable

class AIService:
    def __init__(self, docker_client: DockerClient, system_service=None):
        self.client = OpenAI(
            base_url=OLLAMA_BASE_URL,
            api_key="ollama", # Required but unused by Ollama
        )
        self.docker = docker_client
        self.system = system_service # Reference to SystemService
        self.system_prompt = """
        Eres un asistente inteligente encargado de gestionar Docker Desktop y el Sistema Windows.
        Tu objetivo es interpretar las peticiones del usuario y ejecutar las acciones correspondientes.
        
        Tienes acceso a los siguientes comandos (tools):
        - list_containers(): Muestra todos los contenedores.
        - start_container(id_or_name): Inicia un contenedor.
        - stop_container(id_or_name): Detiene un contenedor.
        - get_logs(id_or_name): Muestra los logs.
        - shutdown_pc(): Apaga el ordenador Windows.
        - kill_process(pid): Mata un proceso de Windows por su PID.
        - list_processes(): Muestra los procesos que más consumen RAM.

        Si el usuario pide algo, responde con un objeto JSON que indique la acción a tomar.
        Formato de respuesta JSON esperado:
        {
            "action": "function_name",
            "parameters": { "param_name": "value" },
            "reply": "Respuesta amigable para el usuario explicandole que vas a hacer."
        }
        
        Si solo es una pregunta general o saludo:
        {
            "action": "none",
            "reply": "Respuesta amigable."
        }
        
        IMPORTANTE: Responde SIEMPRE con el bloque JSON unicamente. No añadas texto fuera del JSON.
        """

    def resolve_container_id(self, name_or_id: str) -> str:
        # Helper to find ID from name if needed
        containers = self.docker.list_containers()
        for c in containers:
            if c['name'] == name_or_id or c['id'].startswith(name_or_id):
                return c['id']
        return name_or_id

    def process_message(self, user_message: str) -> dict:
        messages = [
            {"role": "system", "content": self.system_prompt},
            {"role": "user", "content": f"Contexto actual de contenedores: {json.dumps(self.docker.list_containers())}\n\nPetición del usuario: {user_message}"}
        ]

        try:
            response = self.client.chat.completions.create(
                model=MODEL_NAME,
                messages=messages,
                temperature=0.1,
                response_format={"type": "json_object"} # Force JSON mode if supported strictly, otherwise prompt handles it
            )
            
            content = response.choices[0].message.content
            # Basic cleanup if model adds markdown blocks
            content = content.replace("```json", "").replace("```", "").strip()
            
            intent = json.loads(content)
            
            result = "No action taken."
            action = intent.get("action")
            
            if action == "start_container":
                cid = self.resolve_container_id(intent["parameters"].get("id_or_name"))
                result = self.docker.start_container(cid)
            elif action == "stop_container":
                cid = self.resolve_container_id(intent["parameters"].get("id_or_name"))
                result = self.docker.stop_container(cid)
            elif action == "list_containers":
                result = json.dumps(self.docker.list_containers())
            
            # System Actions
            elif action == "shutdown_pc" and self.system:
                result = self.system.shutdown_pc()
            elif action == "kill_process" and self.system:
                pid = int(intent["parameters"].get("pid"))
                result = self.system.kill_process(pid)
            elif action == "list_processes" and self.system:
                result = json.dumps(self.system.get_processes())
            
            # Append execution result to the reply
            final_response = {
                "reply": intent.get("reply"),
                "execution_result": result
            }
            return final_response

        except Exception as e:
            print(f"AI Error: {e}")
            return {
                "reply": "Lo siento, tuve problemas contactando con mi cerebro local (Ollama). ¿Asegúrate de que 'ollama serve' esté corriendo y tengas el modelo 'llama3'?",
                "error": str(e)
            }
