import type { Expr, FuncDecl, Program, Stmt } from "./ast.ts";
import { SemanticError } from "./errors.ts";
import { SymbolTable } from "./symtable.ts";
import type { Type } from "./types.ts";

/** Tracks the return type of the function currently being checked, or null at top level. */
let currentReturnType: Type | null = null;

/** Walks the AST to check types and resolve variable references. Annotates each expr with its type. */
export function analyze(program: Program): Program {
  const symbols = new SymbolTable();

  // Pre-pass: register all function signatures
  for (const fn of program.functions) {
    if (symbols.lookupFunc(fn.name)) {
      throw new SemanticError(
        fn.line,
        fn.col,
        `Duplicate function '${fn.name}'`,
      );
    }
    symbols.defineFunc(fn.name, {
      params: fn.params.map((p) => ({ name: p.name, type: p.type })),
      returnType: fn.returnType,
    });
  }

  // Check function bodies
  for (const fn of program.functions) {
    checkFnDecl(symbols, fn);
  }

  // Check top-level statements
  symbols.pushScope();
  for (const stmt of program.body) {
    checkStmt(symbols, stmt);
  }
  symbols.popScope();

  return program;
}

/** Type-checks a function declaration. */
function checkFnDecl(symbols: SymbolTable, fn: FuncDecl): void {
  symbols.pushScope();

  // Check for duplicate parameter names and define params
  const seen = new Set<string>();
  for (const param of fn.params) {
    if (seen.has(param.name)) {
      throw new SemanticError(
        param.line,
        param.col,
        `Duplicate parameter '${param.name}'`,
      );
    }
    seen.add(param.name);
    symbols.defineVar(param.name, param.type);
  }

  currentReturnType = fn.returnType;
  for (const stmt of fn.body.stmts) {
    checkStmt(symbols, stmt);
  }
  currentReturnType = null;

  symbols.popScope();
}

/** Type-checks a single statement. */
function checkStmt(symbols: SymbolTable, stmt: Stmt): void {
  switch (stmt.kind) {
    case "Print":
      checkExpr(symbols, stmt.expr);
      break;
    case "Assign": {
      const type = checkExpr(symbols, stmt.expr);
      const existing = symbols.lookupVar(stmt.name);
      if (existing !== undefined) {
        if (existing !== type) {
          throw new SemanticError(
            stmt.line,
            stmt.col,
            `Cannot assign ${type} to variable '${stmt.name}' of type ${existing}`,
          );
        }
      } else {
        symbols.defineVar(stmt.name, type);
      }
      break;
    }
    case "If":
      if (checkExpr(symbols, stmt.cond) !== "bool") {
        throw new SemanticError(
          stmt.line,
          stmt.col,
          "If condition must be bool",
        );
      }
      checkStmt(symbols, stmt.then);
      if (stmt.else_) {
        checkStmt(symbols, stmt.else_);
      }
      break;
    case "While":
      if (checkExpr(symbols, stmt.cond) !== "bool") {
        throw new SemanticError(
          stmt.line,
          stmt.col,
          "While condition must be bool",
        );
      }
      checkStmt(symbols, stmt.body);
      break;
    case "Return":
      if (currentReturnType === null) {
        throw new SemanticError(
          stmt.line,
          stmt.col,
          "Return outside of function",
        );
      }
      if (checkExpr(symbols, stmt.expr) !== currentReturnType) {
        throw new SemanticError(
          stmt.line,
          stmt.col,
          `Return type mismatch: expected ${currentReturnType}`,
        );
      }
      break;
    case "ExprStmt":
      checkExpr(symbols, stmt.expr);
      break;
    case "Block":
      symbols.pushScope();
      for (const s of stmt.stmts) {
        checkStmt(symbols, s);
      }
      symbols.popScope();
      break;
  }
}

/** Type-checks an expression and annotates it with its resolved type. */
function checkExpr(symbols: SymbolTable, expr: Expr): Type {
  switch (expr.kind) {
    case "NumberLit":
      expr.resolvedType = "int";
      return "int";
    case "BoolLit":
      expr.resolvedType = "bool";
      return "bool";
    case "Variable": {
      const type = symbols.lookupVar(expr.name);
      if (type === undefined) {
        throw new SemanticError(
          expr.line,
          expr.col,
          `Undefined variable '${expr.name}'`,
        );
      }
      expr.resolvedType = type;
      return type;
    }
    case "Binary": {
      const leftType = checkExpr(symbols, expr.left);
      const rightType = checkExpr(symbols, expr.right);

      switch (expr.op) {
        case "+":
        case "-":
        case "*":
        case "/":
          if (leftType !== "int" || rightType !== "int") {
            throw new SemanticError(
              expr.line,
              expr.col,
              `Operator '${expr.op}' requires int operands, got ${leftType} and ${rightType}`,
            );
          }
          expr.resolvedType = "int";
          return "int";
        case "<":
        case ">":
          if (leftType !== "int" || rightType !== "int") {
            throw new SemanticError(
              expr.line,
              expr.col,
              `Operator '${expr.op}' requires int operands, got ${leftType} and ${rightType}`,
            );
          }
          expr.resolvedType = "bool";
          return "bool";
        case "==":
        case "!=":
          if (leftType !== rightType) {
            throw new SemanticError(
              expr.line,
              expr.col,
              `Operator '${expr.op}' requires matching types, got ${leftType} and ${rightType}`,
            );
          }
          expr.resolvedType = "bool";
          return "bool";
        case "&&":
        case "||":
          if (leftType !== "bool" || rightType !== "bool") {
            throw new SemanticError(
              expr.line,
              expr.col,
              `Operator '${expr.op}' requires bool operands, got ${leftType} and ${rightType}`,
            );
          }
          expr.resolvedType = "bool";
          return "bool";
      }
      break;
    }
    case "Call": {
      const sig = symbols.lookupFunc(expr.name);
      if (!sig) {
        throw new SemanticError(
          expr.line,
          expr.col,
          `Undefined function '${expr.name}'`,
        );
      }
      if (expr.args.length !== sig.params.length) {
        throw new SemanticError(
          expr.line,
          expr.col,
          `Function '${expr.name}' expects ${sig.params.length} arguments, got ${expr.args.length}`,
        );
      }
      for (let i = 0; i < expr.args.length; i++) {
        const arg = expr.args[i] as Expr;
        const param = sig.params[i] as { name: string; type: Type };
        const argType = checkExpr(symbols, arg);
        if (argType !== param.type) {
          throw new SemanticError(
            arg.line,
            arg.col,
            `Argument type mismatch: expected ${param.type}, got ${argType}`,
          );
        }
      }
      expr.resolvedType = sig.returnType;
      return sig.returnType;
    }
    case "Unary": {
      const operandType = checkExpr(symbols, expr.expr);
      if (expr.op === "-") {
        if (operandType !== "int") {
          throw new SemanticError(
            expr.line,
            expr.col,
            `Unary '-' requires int operand, got ${operandType}`,
          );
        }
        expr.resolvedType = "int";
        return "int";
      }
      // expr.op === "!"
      if (operandType !== "bool") {
        throw new SemanticError(
          expr.line,
          expr.col,
          `Unary '!' requires bool operand, got ${operandType}`,
        );
      }
      expr.resolvedType = "bool";
      return "bool";
    }
  }
}
