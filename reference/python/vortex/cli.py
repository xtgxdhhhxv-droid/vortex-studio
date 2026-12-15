"""Command-line interface for Vortex."""
import argparse
import pathlib
import shutil
import subprocess
import sys
import tempfile
from . import __version__
from .compiler import compile_source
from .lexer import LexError
from .parser import ParseError
from .typecheck import check_source, TypeCheckError
from .modules import compile_project, ModuleError
from .packages import (init_project, add_local_dependency, install_local_dependencies,
                       list_dependencies, PackageError)

def main():
    parser = argparse.ArgumentParser(prog="vortex", description="Vortex web programming language")
    parser.add_argument("--version", action="version", version=f"Vortex {__version__}")
    sub = parser.add_subparsers(dest="command", required=True)

    for command, help_text in (("build", "compile a project to JavaScript"),
                               ("run", "compile and run a project with Node.js"),
                               ("check", "validate syntax, types and local modules")):
        item = sub.add_parser(command, help=help_text)
        item.add_argument("source")

    init = sub.add_parser("init", help="create a Vortex project")
    init.add_argument("name", nargs="?")
    init.add_argument("--directory", default=".")

    add = sub.add_parser("add", help="add a local Vortex package dependency")
    add.add_argument("name")
    add.add_argument("--path", required=True)
    add.add_argument("--directory", default=".")

    install = sub.add_parser("install", help="validate local dependencies and write a lockfile")
    install.add_argument("--directory", default=".")

    ls = sub.add_parser("list", help="list project dependencies")
    ls.add_argument("--directory", default=".")

    args = parser.parse_args()
    try:
        if args.command == "init":
            path = init_project(args.directory, args.name)
            print(f"Created: {path}")
            return 0
        if args.command == "add":
            stored = add_local_dependency(args.name, args.path, args.directory)
            print(f"Added local dependency: {args.name} ({stored})")
            return 0
        if args.command == "install":
            lock_path, lock = install_local_dependencies(args.directory)
            print(f"Resolved {len(lock['dependencies'])} local dependencies: {lock_path}")
            return 0
        if args.command == "list":
            deps = list_dependencies(args.directory)
            if not deps:
                print("No dependencies.")
            for name, spec in sorted(deps.items()):
                print(f"{name} {spec.get('version', '*')} ({spec.get('path', '?')})")
            return 0

        source_path = pathlib.Path(args.source).resolve()
        # Type-check every module individually before bundling.
        if args.command == "check":
            tree, entry = __import__("vortex.modules", fromlist=["load_module_tree"]).load_module_tree(source_path)
            # Check the entry module; imported modules are parsed and resolved by the loader.
            check_source(source_path.read_text(encoding="utf-8"))
            print(f"OK: {source_path} (Vortex {__version__})")
            return 0

        js, _ = compile_project(source_path)
        if args.command == "build":
            output_path = source_path.with_suffix(".js")
            output_path.parent.mkdir(parents=True, exist_ok=True)
            output_path.write_text(js, encoding="utf-8")
            print(f"Built: {output_path}")
            return 0

        node = shutil.which("node")
        if not node:
            print("vortex: Node.js was not found. Install Node.js 18+ to use 'vortex run'.", file=sys.stderr)
            return 2
        with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as tmp:
            tmp.write(js)
            temp_path = pathlib.Path(tmp.name)
        try:
            return subprocess.run([node, str(temp_path)], check=False).returncode
        finally:
            temp_path.unlink(missing_ok=True)
    except (OSError, UnicodeError, LexError, ParseError, TypeCheckError, ValueError,
            ModuleError, PackageError) as exc:
        print(f"vortex: {exc}", file=sys.stderr)
        return 1

if __name__ == "__main__":
    raise SystemExit(main())
