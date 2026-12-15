"""Recursive-descent parser and AST for Vortex."""
from dataclasses import dataclass
from .lexer import Lexer

class ParseError(Exception): pass

@dataclass
class Node:
    kind: str
    value: object = None
    children: list = None

class Parser:
    def __init__(self, tokens):
        self.t = tokens
        self.i = 0

    def cur(self): return self.t[self.i]
    def check(self, kind, value=None):
        t = self.cur()
        return t.kind == kind and (value is None or t.value == value)
    def take(self):
        t = self.cur(); self.i += 1; return t
    def expect(self, kind, value=None):
        if not self.check(kind, value):
            t = self.cur()
            raise ParseError(f"{t.line}:{t.column}: expected {value or kind}, got {t.value or t.kind}")
        return self.take()
    def match(self, kind, value=None):
        if self.check(kind, value): return self.take()
        return None

    def parse_type(self):
        return self.expect("IDENT").value

    def parse(self):
        body = []
        while not self.check("EOF"):
            body.append(self.statement())
        return Node("program", children=body)

    def block(self):
        self.expect("{")
        body = []
        while not self.check("}") and not self.check("EOF"):
            body.append(self.statement())
        self.expect("}")
        return Node("block", children=body)

    def declaration(self, keyword, consume=True, semicolon=True):
        if consume: self.take()
        name = self.expect("IDENT").value
        annotation = self.parse_type() if self.match(":") else None
        self.expect("OP", "=")
        expr = self.expression()
        if semicolon: self.match(";")
        return Node(keyword, name, [expr, annotation])

    def assignment(self, semicolon=True):
        name = self.expect("IDENT").value
        self.expect("OP", "=")
        value = self.expression()
        if semicolon: self.match(";")
        return Node("assign", name, [value])

    def statement(self):
        if self.match("KEYWORD", "import"):
            path = self.expect("STRING").value
            self.match(";")
            return Node("import", path)
        if self.match("KEYWORD", "export"):
            child = self.statement()
            if child.kind not in ("fn", "let", "const"):
                raise ParseError("export can only be used with a function or variable declaration")
            return Node("export", children=[child])
        if self.match("KEYWORD", "fn"):
            name = self.expect("IDENT").value
            self.expect("("); params = []
            if not self.check(")"):
                while True:
                    p_name = self.expect("IDENT").value
                    p_type = self.parse_type() if self.match(":") else None
                    params.append((p_name, p_type))
                    if not self.match(","): break
            self.expect(")")
            return_type = self.parse_type() if self.match(":") else None
            return Node("fn", name, [params, self.block(), return_type])
        if self.check("KEYWORD", "let"): return self.declaration("let")
        if self.check("KEYWORD", "const"): return self.declaration("const")
        if self.match("KEYWORD", "return"):
            expr = None if self.check(";") or self.check("}") else self.expression()
            self.match(";")
            return Node("return", children=[] if expr is None else [expr])
        if self.match("KEYWORD", "if"):
            self.expect("("); cond = self.expression(); self.expect(")")
            yes = self.block()
            no = self.block() if self.match("KEYWORD", "else") else None
            return Node("if", children=[cond, yes, no])
        if self.match("KEYWORD", "while"):
            self.expect("("); cond = self.expression(); self.expect(")")
            return Node("while", children=[cond, self.block()])
        if self.match("KEYWORD", "for"):
            self.expect("(")
            init = None
            if self.check("KEYWORD", "let") or self.check("KEYWORD", "const"):
                init = self.declaration(self.cur().value, semicolon=False)
            elif not self.check(";"):
                init = self.assignment(semicolon=False)
            self.expect(";")
            cond = None if self.check(";") else self.expression()
            self.expect(";")
            update = None if self.check(")") else self.assignment(semicolon=False)
            self.expect(")")
            return Node("for", children=[init, cond, update, self.block()])
        if self.match("KEYWORD", "break"):
            self.match(";"); return Node("break")
        if self.match("KEYWORD", "continue"):
            self.match(";"); return Node("continue")
        if self.match("KEYWORD", "view"):
            tok = self.expect("STRING")
            self.match(";")
            return Node("view", tok.value)
        if self.check("IDENT") and self.t[self.i + 1].kind == "OP" and self.t[self.i + 1].value == "=":
            return self.assignment()
        expr = self.expression()
        self.match(";")
        return Node("expr", children=[expr])

    PRECEDENCE = {"||":1, "&&":2, "==":3, "!=":3, "<":4, ">":4, "<=":4, ">=":4, "+":5, "-":5, "*":6, "/":6, "%":6}

    def expression(self, minp=0):
        left = self.prefix()
        while self.check("OP") and self.cur().value in self.PRECEDENCE and self.PRECEDENCE[self.cur().value] >= minp:
            op = self.take().value
            prec = self.PRECEDENCE[op]
            right = self.expression(prec + 1)
            left = Node("binary", op, [left, right])
        return left

    def prefix(self):
        if self.check("OP") and self.cur().value in ("!", "-"):
            op = self.take().value
            return Node("unary", op, [self.expression(7)])
        if self.match("("):
            e = self.expression(); self.expect(")"); return e
        t = self.cur()
        if self.match("NUMBER"): return Node("number", t.value)
        if self.match("STRING"): return Node("string", t.value)
        if self.match("KEYWORD", "true"): return Node("bool", True)
        if self.match("KEYWORD", "false"): return Node("bool", False)
        if self.match("KEYWORD", "null"): return Node("null")
        if self.match("IDENT"):
            name = t.value
            if self.match("("):
                args = []
                if not self.check(")"):
                    args.append(self.expression())
                    while self.match(","): args.append(self.expression())
                self.expect(")")
                return Node("call", name, args)
            return Node("name", name)
        raise ParseError(f"{t.line}:{t.column}: expected expression, got {t.value or t.kind}")

def parse(source):
    return Parser(Lexer(source).run()).parse()
