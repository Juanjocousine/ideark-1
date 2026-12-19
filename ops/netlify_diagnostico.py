"""Diagnóstico de lectura: sitios Netlify de las cuentas CLI. No modifica nada."""
import json
import urllib.request
from pathlib import Path

cfg = json.loads((Path.home() / "AppData/Roaming/netlify/Config/config.json").read_text(encoding="utf-8"))
hits = []
for uid, u in (cfg.get("users") or {}).items():
    email = u.get("email")
    token = (u.get("auth") or {}).get("token")
    if not token:
        print("SIN_TOKEN", email)
        continue
    req = urllib.request.Request(
        "https://api.netlify.com/api/v1/sites?per_page=100",
        headers={"Authorization": "Bearer " + token, "User-Agent": "ideark-diagnostico-local"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            sites = json.loads(r.read().decode("utf-8"))
    except Exception as e:
        print("ERROR", email, type(e).__name__)
        continue
    print("CUENTA", email, "sitios", len(sites))
    for s in sites:
        row = {
            "email": email,
            "name": s.get("name"),
            "id": s.get("id"),
            "url": s.get("url"),
            "ssl_url": s.get("ssl_url"),
            "custom": s.get("custom_domain") or s.get("domain_aliases"),
            "repo": (s.get("build_settings") or {}).get("repo_url"),
            "branch": (s.get("build_settings") or {}).get("repo_branch"),
            "cmd": (s.get("build_settings") or {}).get("cmd"),
            "published": (s.get("published_deploy") or {}).get("published_at") or s.get("updated_at"),
            "state": (s.get("published_deploy") or {}).get("state"),
        }
        name = (s.get("name") or "").lower()
        custom = str(s.get("custom_domain") or "").lower()
        aliases = " ".join(s.get("domain_aliases") or []).lower()
        interesting = "ideark" in name or "ideark" in custom or "ideark" in aliases
        mark = " *" if interesting else ""
        print(" ", s.get("name"), s.get("id"), "custom=", s.get("custom_domain"), "repo=", row["repo"], "branch=", row["branch"], mark)
        if interesting:
            hits.append(row)

print("HITS", json.dumps(hits, indent=2, ensure_ascii=False))
