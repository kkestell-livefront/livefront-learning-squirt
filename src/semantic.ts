import type { Expr, Program, Stmt } from "./ast.ts";
import { SemanticError } from "./errors.ts";
import { SymbolTable } from "./symtable.ts";
import type { Type } from "./types.ts";

/** Walks the AST to check types and resolve variable references. Annotates each expr with its type. */
export function analyze(program: Program): Program {
  const symbols = new SymbolTable();
  symbols.pushScope();

  for (const stmt of program.body) {
    checkStmt(symbols, stmt);
  }

  symbols.popScope();
  return program;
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
    case "Block":
      symbols.pushScope();
      for (const s of stmt.stmts) {
        checkStmt(symbols, s);
      }
      symbols.popScope();
      break;
    default:
      throw new SemanticError(
        stmt.line,
        stmt.col,
        `Unexpected statement kind '${stmt.kind}'`,
      );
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
    default:
      throw new SemanticError(
        expr.line,
        expr.col,
        `Unexpected expression kind '${expr.kind}'`,
      );
  }
}
