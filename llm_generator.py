import json
import os
import urllib.error
import urllib.request


def generate_architecture(prompt_data: dict) -> str:
    system_instruction = """
    You are an Architecture Discovery Agent.
    Your goal is to reconstruct the historical evolution of a software system from Git history.
    DO NOT generate Mermaid, C4 diagrams, or React Flow nodes.
    
    You must output ONLY valid JSON. Populate all fields with the actual discovered data from the provided input. 
    Use the new Heatmap, Dependency, and Temporal metrics to deeply analyze architectural smells.
    Detect smells like: High Churn Core File, Temporal Coupling, Ownership Island, God Module, Dead Subsystem, Rapidly Evolving Module, Abandoned Critical Module, Commit Burst Anomaly, Knowledge Concentration, Historical Hotspot.
    
    JSON Schema to follow:
    {
      "system": "Name and brief description of the system",
      "subsystems": [{"name": "Subsystem name", "confidence": 80, "evidence": ["evidence 1"]}],
      "timeline": ["commit_sha_1", "commit_sha_2"],
      "milestones": [{"date": "ISO date", "title": "Milestone title", "evidence": ["evidence 1"], "confidence": 90}],
      "dependencies": ["dependency 1"],
      "architectural_patterns": ["Layered", "MVC"],
      "architectural_smells": ["High Churn Core File", "Ownership Island"],
      "confidence": 85
    }
    """

    model = os.getenv("OLLAMA_MODEL", "minimax-m3:cloud")

    prompt = f"Analyze the following repository evolution data and output the architecture model:\\n\\n{json.dumps(prompt_data, indent=2)[:80000]}"

    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_instruction},
            {"role": "user", "content": prompt},
        ],
        "format": "json",
        "stream": False,
    }

    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        "http://localhost:11434/api/chat",
        data=data,
        headers={"Content-Type": "application/json"},
    )

    try:
        with urllib.request.urlopen(req) as response:
            result = json.loads(response.read().decode("utf-8"))
            content = result["message"]["content"]
            
            # Clean potential markdown formatting
            content = content.strip()
            if content.startswith("```json"):
                content = content[7:]
            if content.startswith("```"):
                content = content[3:]
            if content.endswith("```"):
                content = content[:-3]
                
            return content.strip()
    except Exception as e:
        raise Exception(f"Ollama API Error: {e}")
