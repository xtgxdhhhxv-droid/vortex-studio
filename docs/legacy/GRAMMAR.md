# Vortex Grammar (Stage 2 subset)

```ebnf
program         = { statement } ;
block           = "{" , { statement } , "}" ;
statement       = function | variable | return | if_statement
                | while_statement | for_statement | break_statement
                | continue_statement | view_statement | assignment
                | expression , [ ";" ] ;
function        = "fn" , identifier , "(" , [ parameters ] , ")"
                  , [ ":" , type_name ] , block ;
parameters      = parameter , { "," , parameter } ;
parameter       = identifier , [ ":" , type_name ] ;
variable        = ( "let" | "const" ) , identifier , [ ":" , type_name ]
                  , "=" , expression , [ ";" ] ;
return          = "return" , [ expression ] , [ ";" ] ;
if_statement    = "if" , "(" , expression , ")" , block , [ "else" , block ] ;
while_statement = "while" , "(" , expression , ")" , block ;
for_statement   = "for" , "(" , [ variable | assignment ] , ";"
                  , [ expression ] , ";" , [ assignment ] , ")" , block ;
break_statement = "break" , [ ";" ] ;
continue_statement = "continue" , [ ";" ] ;
view_statement  = "view" , string , [ ";" ] ;
assignment      = identifier , "=" , expression , [ ";" ] ;
type_name       = identifier ;
```

The built-in annotation names are `Number`, `String`, `Boolean`, `Null`, and `Any`. This is an explanatory grammar; the parser implementation is authoritative. The type checker is currently conservative and incomplete.
