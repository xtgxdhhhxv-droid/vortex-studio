"""Local Vortex module resolver and single-file bundler."""
from pathlib import Path
from .parser import parse, Node, ParseError
from .compiler import Compiler

class ModuleError(Exception):
    pass

def load_module_tree(entry_file):
    entry = Path(entry_file).resolve()
    visited = set()
    active = []
    ordered_nodes = []

    def visit(path):
        path = path.resolve()
        if path in active:
            chain = " -> ".join(p.name for p in active + [path])
            raise ModuleError(f"circular import detected: {chain}")
        if path in visited:
            return
        if not path.is_file():
            raise ModuleError(f"module not found: {path}")
        active.append(path)
        try:
            source = path.read_text(encoding="utf-8")
            tree = parse(source)
            for node in tree.children:
                if node.kind == "import":
                    imported = Path(node.value)
                    if imported.is_absolute():
                        target = imported
                    else:
                        target = path.parent / imported
                    if target.suffix == "":
                        target = target.with_suffix(".vweb")
                    visit(target)
                else:
                    ordered_nodes.append(node)
            visited.add(path)
        except (OSError, UnicodeError, ParseError) as exc:
            raise ModuleError(f"{path}: {exc}") from exc
        finally:
            active.pop()

    visit(entry)
    return Node("program", children=ordered_nodes), entry

def compile_project(entry_file):
    tree, entry = load_module_tree(entry_file)
    return Compiler().compile_ast(tree), entry
