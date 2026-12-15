"""Tokenizer for the Vortex language."""
from dataclasses import dataclass

@dataclass
class Token:
    kind: str
    value: str
    line: int
    column: int

KEYWORDS = {"fn", "let", "const", "return", "if", "else", "while", "for",
            "true", "false", "null", "view", "break", "continue", "import", "export"}

class LexError(Exception):
    pass

class Lexer:
    def __init__(self, source: str):
        self.source = source
        self.i = 0
        self.line = 1
        self.col = 1
        self.tokens = []

    def peek(self, n=0):
        p = self.i + n
        return self.source[p] if p < len(self.source) else ""

    def advance(self):
        ch = self.peek()
        self.i += 1
        if ch == "\n":
            self.line += 1
            self.col = 1
        else:
            self.col += 1
        return ch

    def add(self, kind, value, line, col):
        self.tokens.append(Token(kind, value, line, col))

    def scan_string(self, quote, triple=False):
        line, col = self.line, self.col
        if triple:
            for _ in range(3): self.advance()
            end = quote * 3
        else:
            self.advance()
            end = quote
        out = []
        while self.peek():
            if self.source.startswith(end, self.i):
                for _ in end: self.advance()
                self.add("STRING", "".join(out), line, col)
                return
            ch = self.advance()
            if not triple and ch == "\n":
                raise LexError(f"{line}:{col}: newline in string")
            if ch == "\\" and self.peek():
                esc = self.advance()
                out.append({"n":"\n", "t":"\t", "r":"\r"}.get(esc, esc))
            else:
                out.append(ch)
        raise LexError(f"{line}:{col}: unterminated string")

    def run(self):
        while self.peek():
            ch = self.peek()
            if ch in " \t\r":
                self.advance(); continue
            if ch == "\n":
                self.advance(); continue
            if self.source.startswith("//", self.i):
                while self.peek() and self.peek() != "\n": self.advance()
                continue
            if ch == "#":
                while self.peek() and self.peek() != "\n": self.advance()
                continue
            if ch == '"' or ch == "\'":
                triple = self.source.startswith(ch*3, self.i)
                self.scan_string(ch, triple); continue
            if ch.isdigit():
                line, col, start = self.line, self.col, self.i
                while self.peek().isdigit(): self.advance()
                if self.peek() == "." and self.peek(1).isdigit():
                    self.advance()
                    while self.peek().isdigit(): self.advance()
                self.add("NUMBER", self.source[start:self.i], line, col); continue
            if ch.isalpha() or ch == "_":
                line, col, start = self.line, self.col, self.i
                while self.peek().isalnum() or self.peek() == "_": self.advance()
                word = self.source[start:self.i]
                self.add("KEYWORD" if word in KEYWORDS else "IDENT", word, line, col); continue
            line, col = self.line, self.col
            two = self.source[self.i:self.i+2]
            if two in ("==", "!=", "<=", ">=", "&&", "||"):
                self.advance(); self.advance(); self.add("OP", two, line, col); continue
            if ch in "+-*/%=<>!":
                self.advance(); self.add("OP", ch, line, col); continue
            if ch in "(){}[],;.:": 
                self.advance(); self.add(ch, ch, line, col); continue
            raise LexError(f"{line}:{col}: unexpected character {ch!r}")
        self.tokens.append(Token("EOF", "", self.line, self.col))
        return self.tokens
