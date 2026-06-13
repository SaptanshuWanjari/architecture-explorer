def generate_heatmap(deps: dict, commits: dict, ownership: dict, temporal: dict) -> dict:
    heatmap = {}
    
    in_degree = {}
    for edge in deps.get("dependency_graph", {}).get("edges", []):
        to_node = edge["to"]
        if not to_node.endswith(".py"):
            to_node += ".py"
        in_degree[to_node] = in_degree.get(to_node, 0) + 1
        
    all_files = set(commits.get("file_metrics", {}).keys())
    
    for f in all_files:
        centrality = in_degree.get(f, 0)
        
        f_commits = commits.get("file_metrics", {}).get(f, {})
        cochange = len(f_commits.get("co_changed_files", []))
        
        f_temp = temporal.get("temporal", {}).get(f, {})
        churn = f_temp.get("change_frequency", 0)
        age = f_temp.get("months_since_last_change", 0)
        
        f_own = ownership.get("ownership", {}).get(f, {})
        own_risk = f_own.get("author_concentration", 0)
        
        norm_centrality = min(centrality * 10, 100)
        norm_cochange = min(cochange * 5, 100)
        norm_churn = min(churn * 2, 100)
        norm_own = own_risk * 100
        norm_age = min(age * 5, 100)
        
        impact = (0.30 * norm_centrality + 
                  0.25 * norm_cochange + 
                  0.20 * norm_churn + 
                  0.15 * norm_own + 
                  0.10 * norm_age)
                  
        risk_score = min((impact * 1.2), 100)
        
        if impact <= 20: status = "Safe"
        elif impact <= 40: status = "Low Impact"
        elif impact <= 60: status = "Moderate"
        elif impact <= 80: status = "High"
        else: status = "Critical"
        
        reasons = []
        if norm_centrality > 50: reasons.append("Core dependency node")
        if norm_churn > 50: reasons.append("High historical churn")
        if norm_own > 80: reasons.append("High author concentration")
        if norm_cochange > 50: reasons.append("Highly co-changed")
        
        heatmap[f] = {
            "impact_score": round(impact, 1),
            "risk_score": round(risk_score, 1),
            "status": status,
            "reasons": reasons
        }
        
    return {"heatmap": heatmap}
