import type { Expr, Program, Stmt } from "./ast.ts";
import { SemanticError } from "./errors.ts";
import type { Type } from "./types.ts";

/** Walks the AST to check types and resolve variable references. Annotates each expr with its type. */
export function analyze(program: Program): Program {
  for (const stmt of program.body) {
    checkStmt(stmt);
  }
  return program;
}

/** Type-checks a single statement. */
function checkStmt(stmt: Stmt): void {
  switch (stmt.kind) {
    case "Print":
      checkExpr(stmt.expr);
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
function checkExpr(expr: Expr): Type {
  switch (expr.kind) {
    case "NumberLit":
      expr.resolvedType = "int";
      return "int";
    case "Binary": {
      const leftType = checkExpr(expr.left);
      const rightType = checkExpr(expr.right);
      if (leftType !== "int" || rightType !== "int") {
        throw new SemanticError(
          expr.line,
          expr.col,
          `Operator '${expr.op}' requires int operands, got ${leftType} and ${rightType}`,
        );
      }
      expr.resolvedType = "int";
      return "int";
    }
    case "Unary": {
      const operandType = checkExpr(expr.expr);
      if (operandType !== "int") {
        throw new SemanticError(
          expr.line,
          expr.col,
          `Unary '${expr.op}' requires int operand, got ${operandType}`,
        );
      }
      expr.resolvedType = "int";
      return "int";
    }
    default:
      throw new SemanticError(
        expr.line,
        expr.col,
        `Unexpected expression kind '${expr.kind}'`,
      );
  }
}
