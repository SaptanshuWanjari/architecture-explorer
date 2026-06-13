import sys
import json
import os
from git_miner import mine_repository
from subsystem_detector import detect_subsystems
from milestone_finder import find_milestones
from source_validator import validate_source
from llm_generator import generate_architecture

def main():
    if len(sys.argv) < 2:
        print("Usage: python main.py <path_to_repo>")
        sys.exit(1)
        
    repo_path = sys.argv[1]
    
    if not os.path.exists(repo_path):
        print(f"Error: Path {repo_path} does not exist.")
        sys.exit(1)
        
    os.chdir(repo_path)
    
    print("Mining repository...", file=sys.stderr)
    repo_data = mine_repository()
    
    print("Detecting subsystems...", file=sys.stderr)
    subsystems_data = detect_subsystems(repo_data["commits"])
    
    print("Finding milestones...", file=sys.stderr)
    milestones_data = find_milestones(repo_data["commits"])
    
    print("Validating source...", file=sys.stderr)
    validation_data = validate_source(repo_path)
    
    combined_data = {
        "repository": repo_data,
        "subsystems": subsystems_data,
        "milestones": milestones_data,
        "source_validation": validation_data
    }
    
    print("Generating architecture with LLM...", file=sys.stderr)
    try:
        result_json = generate_architecture(combined_data)
        with open("architecture.json", "w") as f:
            f.write(result_json)
        print("Successfully generated architecture model and saved to architecture.json", file=sys.stderr)
        print(result_json)
    except Exception as e:
        print(f"LLM Error: {e}", file=sys.stderr)

if __name__ == "__main__":
    main()
