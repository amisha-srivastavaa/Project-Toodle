"""Modular Python AST-based structural code analyzer (zero execution)."""

import ast
from dataclasses import dataclass, field


@dataclass
class ASTAnalysisResult:
    """Structural features and confidence scores extracted from Python AST."""

    parsed: bool = False
    loop_count: int = 0
    branch_count: int = 0
    function_calls: set[str] = field(default_factory=set)
    signals: dict[str, bool] = field(default_factory=dict)
    confidence: dict[str, float] = field(default_factory=dict)
    error: str | None = None


def _call_name(node: ast.Call) -> str:
    if isinstance(node.func, ast.Name):
        return node.func.id
    if isinstance(node.func, ast.Attribute):
        return node.func.attr
    return ""


def _contains_loop(node: ast.AST) -> bool:
    for child in ast.walk(node):
        if child is not node and isinstance(child, (ast.For, ast.AsyncFor, ast.While)):
            return True
    return False


def _has_midpoint_halving(node: ast.AST) -> bool:
    for child in ast.walk(node):
        if isinstance(child, ast.BinOp) and isinstance(child.op, (ast.FloorDiv, ast.Div)):
            if isinstance(child.right, ast.Constant) and child.right.value == 2:
                return True
        if isinstance(child, ast.BinOp) and isinstance(child.op, ast.RShift):
            if isinstance(child.right, ast.Constant) and child.right.value == 1:
                return True
    return False


def _extract_var_names(node: ast.AST) -> set[str]:
    return {
        child.id.lower()
        for child in ast.walk(node)
        if isinstance(child, ast.Name)
    }


def analyze_python_ast(code: str) -> ASTAnalysisResult:
    """Safely parse Python source code and extract structural DSA signals."""
    if not code or not code.strip():
        return ASTAnalysisResult(parsed=False, error="Empty code")

    try:
        tree = ast.parse(code)
    except (SyntaxError, ValueError, TypeError) as exc:
        return ASTAnalysisResult(parsed=False, error=type(exc).__name__)

    loop_count = 0
    has_nested_loop = False
    branch_count = 0
    function_calls: set[str] = set()
    has_dict_or_set_literal = False
    has_stack_ops = False
    has_sorting = False
    has_recursion = False
    has_binary_search = False
    has_two_pointers = False
    has_sliding_window = False

    stack_push_vars: set[str] = set()
    stack_pop_vars: set[str] = set()

    for node in ast.walk(tree):
        if isinstance(node, (ast.For, ast.AsyncFor, ast.While)):
            loop_count += 1
            if _contains_loop(node):
                has_nested_loop = True
            names = _extract_var_names(node)
            calls_in_loop = {
                _call_name(c) for c in ast.walk(node) if isinstance(c, ast.Call)
            }
            if (
                {"left", "start"} & names
                and {"right", "end"} & names
                and {"max", "min"} & calls_in_loop
            ):
                has_sliding_window = True
            if (
                isinstance(node, ast.While)
                and ({"left", "l", "lo", "low"} & names)
                and ({"right", "r", "hi", "high"} & names)
            ):
                if _has_midpoint_halving(node):
                    has_binary_search = True
                else:
                    has_two_pointers = True

        elif isinstance(node, ast.If):
            branch_count += 1

        elif isinstance(node, (ast.Dict, ast.Set)):
            has_dict_or_set_literal = True

        elif isinstance(node, ast.Call):
            cname = _call_name(node)
            if cname:
                function_calls.add(cname)
            if cname in {"sort", "sorted"}:
                has_sorting = True
            if isinstance(node.func, ast.Attribute) and isinstance(node.func.value, ast.Name):
                var = node.func.value.id
                if cname in {"append", "push"}:
                    stack_push_vars.add(var)
                elif cname == "pop":
                    stack_pop_vars.add(var)

        elif isinstance(node, ast.FunctionDef):
            fn_name = node.name
            for child in ast.walk(node):
                if isinstance(child, ast.Call) and _call_name(child) == fn_name:
                    has_recursion = True
                    break

    has_stack_ops = bool(stack_push_vars & stack_pop_vars) or "deque" in function_calls
    has_hash_map = has_dict_or_set_literal or bool(
        {"dict", "set", "defaultdict", "Counter"} & function_calls
    )

    signals = {
        "has_nested_loop": has_nested_loop,
        "has_hash_map": has_hash_map,
        "has_stack": has_stack_ops,
        "has_binary_search": has_binary_search,
        "has_two_pointers": has_two_pointers,
        "has_sliding_window": has_sliding_window,
        "has_sorting": has_sorting,
        "has_recursion": has_recursion,
    }

    confidence = {
        key: (0.85 if val else 0.0) for key, val in signals.items()
    }

    return ASTAnalysisResult(
        parsed=True,
        loop_count=loop_count,
        branch_count=branch_count,
        function_calls=function_calls,
        signals=signals,
        confidence=confidence,
    )
