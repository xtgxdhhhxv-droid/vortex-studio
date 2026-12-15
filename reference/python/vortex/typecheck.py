"""Conservative static type checks for explicitly annotated Vortex values."""
from .parser import parse

class TypeCheckError(Exception): pass

def infer(expr, env):
    k = expr.kind
    if k == "number": return "Number"
    if k == "string": return "String"
    if k == "bool": return "Boolean"
    if k == "null": return "Null"
    if k == "name": return env.get(expr.value, "Unknown")
    if k == "call": return "Unknown"
    if k == "unary":
        t = infer(expr.children[0], env)
        expected = "Boolean" if expr.value == "!" else "Number"
        if t not in (expected, "Unknown"): raise TypeCheckError(f"operator {expr.value} expects {expected}, got {t}")
        return expected
    if k == "binary":
        left, right = (infer(x, env) for x in expr.children)
        op = expr.value
        if op in ("+", "-", "*", "/", "%"):
            if op == "+" and left == right == "String": return "String"
            for t in (left, right):
                if t not in ("Number", "Unknown"): raise TypeCheckError(f"operator {op} expects Number operands, got {t}")
            return "Number"
        if op in ("<", ">", "<=", ">="):
            if left != right and "Unknown" not in (left, right): raise TypeCheckError(f"cannot compare {left} with {right}")
            return "Boolean"
        if op in ("==", "!="):
            if left != right and "Unknown" not in (left, right): raise TypeCheckError(f"cannot compare {left} with {right}")
            return "Boolean"
        if op in ("&&", "||"):
            for t in (left, right):
                if t not in ("Boolean", "Unknown"): raise TypeCheckError(f"operator {op} expects Boolean operands, got {t}")
            return "Boolean"
    return "Unknown"

def check_source(source):
    tree = parse(source)
    functions = {}
    def walk(block, env, in_loop=False, return_type=None):
        local = dict(env)
        for node in block.children:
            k = node.kind
            if k in ("let", "const"):
                actual = infer(node.children[0], local)
                declared = node.children[1]
                if declared and actual not in (declared, "Unknown"):
                    raise TypeCheckError(f"{node.value}: declared {declared}, assigned {actual}")
                if declared and declared not in ("Number", "String", "Boolean", "Null", "Any"):
                    raise TypeCheckError(f"{node.value}: unknown type {declared}")
                local[node.value] = declared or actual
            elif k == "assign":
                actual = infer(node.children[0], local)
                expected = local.get(node.value)
                if expected and actual not in (expected, "Unknown") and expected != "Any":
                    raise TypeCheckError(f"{node.value}: expected {expected}, assigned {actual}")
            elif k == "fn":
                params, body, result = node.children
                functions[node.value] = (params, result)
                if result and result not in ("Number", "String", "Boolean", "Null", "Any"):
                    raise TypeCheckError(f"{node.value}: unknown return type {result}")
                fn_env = {}
                for p_name, p_type in params:
                    if p_type and p_type not in ("Number", "String", "Boolean", "Null", "Any"):
                        raise TypeCheckError(f"{node.value}: unknown parameter type {p_type}")
                    fn_env[p_name] = p_type or "Unknown"
                walk(body, fn_env, False, result)
            elif k == "if":
                condition_type = infer(node.children[0], local)
                if condition_type not in ("Boolean", "Unknown"):
                    raise TypeCheckError(f"if condition must be Boolean, got {condition_type}")
                walk(node.children[1], local, in_loop, return_type)
                if node.children[2]: walk(node.children[2], local, in_loop, return_type)
            elif k in ("while", "for"):
                if k == "while":
                    condition_type = infer(node.children[0], local)
                    body = node.children[1]
                else:
                    init, cond, update, body = node.children
                    condition_type = infer(cond, local) if cond else "Boolean"
                    if init: walk(type("Block", (), {"children":[init]})(), local, True, return_type)
                    if update and update.kind == "assign":
                        pass
                if condition_type not in ("Boolean", "Unknown"):
                    raise TypeCheckError(f"loop condition must be Boolean, got {condition_type}")
                walk(body, local, True, return_type)
            elif k in ("break", "continue") and not in_loop:
                raise TypeCheckError(f"{k} is only valid inside a loop")
            elif k == "return" and node.children and return_type:
                actual = infer(node.children[0], local)
                if actual not in (return_type, "Unknown") and return_type != "Any":
                    raise TypeCheckError(f"return type mismatch: expected {return_type}, got {actual}")
    walk(tree, {})
    return True
