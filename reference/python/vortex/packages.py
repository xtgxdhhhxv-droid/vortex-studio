"""Safe local package manifest helpers for Vortex.

This first package-manager milestone intentionally supports local path dependencies.
It does not execute package scripts or download arbitrary code.
"""
import json
import os
from pathlib import Path

MANIFEST = "vortex.json"
LOCKFILE = "vortex-lock.json"

class PackageError(Exception):
    pass

def read_manifest(project_dir="."):
    path = Path(project_dir).resolve() / MANIFEST
    if not path.is_file():
        raise PackageError(f"{MANIFEST} not found; run 'vortex init' first")
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise PackageError(f"invalid {MANIFEST}: {exc}") from exc
    if not isinstance(data, dict) or not isinstance(data.get("name"), str):
        raise PackageError("manifest must contain a string 'name'")
    deps = data.setdefault("dependencies", {})
    if not isinstance(deps, dict):
        raise PackageError("'dependencies' must be an object")
    return path, data

def init_project(project_dir=".", name=None):
    directory = Path(project_dir).resolve()
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / MANIFEST
    if path.exists():
        raise PackageError(f"{MANIFEST} already exists")
    project_name = name or directory.name.lower().replace(" ", "-")
    data = {
        "name": project_name,
        "version": "0.1.0",
        "description": "",
        "main": "src/main.vweb",
        "dependencies": {}
    }
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    src = directory / "src"
    src.mkdir(exist_ok=True)
    main = src / "main.vweb"
    if not main.exists():
        main.write_text('fn main() {\n    print("Hello from Vortex!");\n}\n', encoding="utf-8")
    return path

def add_local_dependency(name, source_path, project_dir="."):
    manifest_path, data = read_manifest(project_dir)
    source = Path(source_path).resolve()
    if not source.exists() or not source.is_dir():
        raise PackageError(f"dependency directory does not exist: {source}")
    dep_manifest = source / MANIFEST
    if not dep_manifest.is_file():
        raise PackageError(f"dependency has no {MANIFEST}: {source}")
    try:
        dep_data = json.loads(dep_manifest.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise PackageError(f"invalid dependency manifest: {exc}") from exc
    if dep_data.get("name") != name:
        raise PackageError(f"dependency name mismatch: requested {name!r}, package is {dep_data.get('name')!r}")
    stored = Path(os.path.relpath(source, manifest_path.parent)).as_posix()
    if not stored.startswith("."):
        stored = "./" + stored
    data["dependencies"][name] = {"path": stored, "version": dep_data.get("version", "0.0.0")}
    manifest_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    return stored

def install_local_dependencies(project_dir="."):
    manifest_path, data = read_manifest(project_dir)
    base = manifest_path.parent
    lock = {"name": data["name"], "version": data.get("version", "0.1.0"), "dependencies": {}}
    for name, spec in sorted(data["dependencies"].items()):
        if not isinstance(spec, dict) or not isinstance(spec.get("path"), str):
            raise PackageError(f"dependency {name!r} must use a local {{path}} entry in this release")
        target = (base / spec["path"]).resolve()
        dep_manifest = target / MANIFEST
        if not dep_manifest.is_file():
            raise PackageError(f"dependency {name!r} not found at {target}")
        try:
            dep = json.loads(dep_manifest.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            raise PackageError(f"invalid dependency manifest for {name!r}: {exc}") from exc
        if dep.get("name") != name:
            raise PackageError(f"dependency name mismatch for {name!r}")
        lock["dependencies"][name] = {"path": spec["path"], "version": dep.get("version", "0.0.0")}
    lock_path = base / LOCKFILE
    lock_path.write_text(json.dumps(lock, indent=2) + "\n", encoding="utf-8")
    return lock_path, lock

def list_dependencies(project_dir="."):
    _, data = read_manifest(project_dir)
    return data["dependencies"]
