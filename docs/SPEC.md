# Squirt Language Specification

## 1. Overview

A small imperative language with integers, booleans, arithmetic, comparison, logic, control flow, and first-class functions.

Programs consist of zero or more function declarations followed by a list of statements. Execution begins at the first top-level statement.

---

## 2. Lexical Structure

### Whitespace and Comments

- Whitespace (spaces, tabs, newlines) is ignored except as a token separator.
- Line comments begin with `//` and run to end of line.

### Tokens

Each token carries: a kind, the raw source text, and a source position (line and column).

#### Literals

| Kind     | Description                                        | Example      |
| -------- | -------------------------------------------------- | ------------ |
| `NUMBER` | One or more decimal digits                         | `0`, `42`    |
| `IDENT`  | Letter or `_`, followed by letters, digits, or `_` | `x`, `myVar` |

#### Keywords

| Kind     | Keyword  |
| -------- | -------- |
| `TRUE`   | `true`   |
| `FALSE`  | `false`  |
| `INT`    | `int`    |
| `BOOL`   | `bool`   |
| `FN`     | `fn`     |
| `RETURN` | `return` |
| `IF`     | `if`     |
| `ELSE`   | `else`   |
| `WHILE`  | `while`  |
| `PRINT`  | `print`  |

Keywords are reserved — an identifier that matches a keyword is lexed as that keyword.

#### Punctuation

| Kind     | Symbol |
| -------- | ------ |
| `ASSIGN` | `=`    |
| `SEMI`   | `;`    |
| `COLON`  | `:`    |
| `COMMA`  | `,`    |
| `ARROW`  | `->`   |
| `LPAREN` | `(`    |
| `RPAREN` | `)`    |
| `LBRACE` | `{`    |
| `RBRACE` | `}`    |

#### Operators

| Kind    | Symbol |
| ------- | ------ |
| `PLUS`  | `+`    |
| `MINUS` | `-`    |
| `STAR`  | `*`    |
| `SLASH` | `/`    |
| `EQEQ`  | `==`   |
| `NEQ`   | `!=`   |
| `LT`    | `<`    |
| `GT`    | `>`    |
| `AND`   | `&&`   |
| `OR`    | `\|\|` |
| `BANG`  | `!`    |

#### Special

| Kind  | Description  |
| ----- | ------------ |
| `EOF` | End of input |

### Lexical Rules

| Token    | Rule                                                                                     |
| -------- | ---------------------------------------------------------------------------------------- |
| `NUMBER` | One or more decimal digits: `[0-9]+`                                                     |
| `IDENT`  | Starts with letter or `_`, followed by letters, digits, or `_`: `[a-zA-Z_][a-zA-Z0-9_]*` |
| Keywords | Matched before `IDENT`: `true false int bool fn return if else while print`              |
| `ARROW`  | Exact string `->`                                                                        |
| `EQEQ`   | Exact string `==`                                                                        |
| `NEQ`    | Exact string `!=`                                                                        |
| `AND`    | Exact string `&&`                                                                        |
| `OR`     | Exact string `\|\|`                                                                      |
| `ASSIGN` | Single `=` (only after ruling out `==`)                                                  |

---

## 3. Types

The language has exactly two types: `int` and `bool`.

### Operator Type Rules

| Operator        | Left   | Right      | Result |
| --------------- | ------ | ---------- | ------ |
| `+` `-` `*` `/` | `int`  | `int`      | `int`  |
| `<` `>`         | `int`  | `int`      | `bool` |
| `==` `!=`       | `T`    | `T` (same) | `bool` |
| `&&` `\|\|`     | `bool` | `bool`     | `bool` |
| unary `-`       | —      | `int`      | `int`  |
| unary `!`       | —      | `bool`     | `bool` |

`if` and `while` conditions must be of type `bool`.

---

## 4. Grammar

```ebnf
program       = { fn_decl } , stmt_list ;

(* Function declarations *)
fn_decl       = "fn" , ident , "(" , [ param_list ] , ")" , "->" , type , block ;
param_list    = param , { "," , param } ;
param         = ident , ":" , type ;
type          = "int" | "bool" ;

(* Statements *)
stmt_list     = { stmt } ;
stmt          = ident , "=" , expr , ";"         (* assignment *)
              | "print" , expr , ";"             (* print *)
              | "return" , expr , ";"            (* return *)
              | "if" , "(" , expr , ")" , stmt , [ "else" , stmt ]
              | "while" , "(" , expr , ")" , stmt
              | block
              | expr , ";" ;                     (* expression statement, e.g. bare function call *)
block         = "{" , stmt_list , "}" ;

(* Expressions — lowest to highest precedence *)
expr          = or_expr ;
or_expr       = and_expr , { "||" , and_expr } ;
and_expr      = equality , { "&&" , equality } ;
equality      = relational , { ( "==" | "!=" ) , relational } ;
relational    = additive , { ( "<" | ">" ) , additive } ;
additive      = multiplicative , { ( "+" | "-" ) , multiplicative } ;
multiplicative= unary , { ( "*" | "/" ) , unary } ;
unary         = ( "-" | "!" ) , unary | primary ;
primary       = NUMBER
              | "true" | "false"
              | ident , "(" , [ arg_list ] , ")"  (* call *)
              | ident
              | "(" , expr , ")" ;
arg_list      = expr , { "," , expr } ;
```

### Operator Precedence

| Operator  | Precedence | Associativity |
| --------- | ---------- | ------------- |
| `\|\|`    | 1          | left          |
| `&&`      | 2          | left          |
| `==` `!=` | 3          | left          |
| `<` `>`   | 4          | left          |
| `+` `-`   | 5          | left          |
| `*` `/`   | 6          | left          |

Prefix operators (`-`, `!`) bind tighter than any binary operator.

---

## 5. Semantic Rules

A semantic analysis pass walks the program and checks the following rules. Any violation is an error.

**Function declarations** (collected in a first pre-pass before checking bodies):

- Function names must be unique.
- Parameter names within a function must be unique.

**Assignments:**

- On first assignment to a variable, its type is inferred from the right-hand side expression.
- On subsequent assignments, the right-hand side type must match the variable's established type.

**Variable references:**

- A variable used before any assignment is an error.

**`if` / `while`:**

- The condition expression must be of type `bool`.

**`print`:**

- Accepts any type.

**`return`:**

- Must appear inside a function.
- The expression type must match the function's declared return type.

**Call expressions:**

- The function name must be declared.
- The number of arguments must match the number of parameters.
- Each argument type must match the corresponding parameter type.

**Operators:**

- Must conform to the type rules from Section 3.

---

## 6. Runtime Semantics

### Operator Behavior

| Operator          | Behavior                                   |
| ----------------- | ------------------------------------------ |
| `+` `-` `*`       | Standard integer arithmetic                |
| `/`               | Integer division; error if divisor is zero |
| `==` `!=` `<` `>` | Return a boolean                           |
| `&&` `\|\|`       | Short-circuit evaluation, return a boolean |
| unary `-`         | Arithmetic negation                        |
| unary `!`         | Boolean negation                           |

### Print

`print` outputs the value followed by a newline. Booleans print as `true` or `false`. Integers print as their decimal representation.

### Scoping

- Variables are scoped to the block they are defined in. A block introduces a new scope.
- Function parameters are scoped to the function body.
- The top-level statement list has its own scope.

### Functions

- All function declarations are visible throughout the program (including to each other and recursively).
- A `return` statement immediately exits the enclosing function with the given value.

---

## 7. Example Programs

### Factorial

```
fn factorial(n: int) -> int {
  if (n == 0) {
    return 1;
  } else {
    return n * factorial(n - 1);
  }
}

print factorial(10);
```

### FizzBuzz

```
fn fizzbuzz(n: int) -> int {
  i = 1;
  while (i < n + 1) {
    div3 = (i / 3) * 3 == i;
    div5 = (i / 5) * 5 == i;
    if (div3) {
      if (div5) {
        print 0;
      } else {
        print 3;
      }
    } else {
      if (div5) {
        print 5;
      } else {
        print i;
      }
    }
    i = i + 1;
  }
  return 0;
}

fizzbuzz(20);
```

> Note: since the only printable types are integers and booleans, FizzBuzz prints 0/3/5/i as codes rather than strings.

### Boolean Logic

```
fn isEven(n: int) -> bool {
  return (n / 2) * 2 == n;
}

x = 4;
if (isEven(x) && x > 0) {
  print 1;
} else {
  print 0;
}
```
