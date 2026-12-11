#!/usr/bin/env python3
"""Static validation for the PARALLAX backend/AI design contracts.

Requires PyYAML and jsonschema in the tooling environment. This is a design-pack
validator, not a replacement for runtime API conformance or database tests.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Any

import yaml
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
API = ROOT / "contracts" / "parallax-api.v1.openapi.yaml"
REPORT_SCHEMA = ROOT.parent / "parallax-web-redesign" / "contracts" / "analysis-report.schema.json"
EVIDENCE_SCHEMAS = ROOT.parent / "packages" / "evidence-contracts" / "schema"
EXTERNAL_SCHEMAS = (
    REPORT_SCHEMA,
    EVIDENCE_SCHEMAS / "graph-snapshot.v1.schema.json",
    EVIDENCE_SCHEMAS / "impact-assessment.v1.schema.json",
)


def resolve_ref(root: dict[str, Any], ref: str) -> bool:
    source, _, pointer = ref.partition("#")
    current: Any = root
    if source:
        if not source.startswith(("./", "../")) or not source.endswith(".json"):
            return False
        target = (API.parent / source).resolve()
        if target not in {schema.resolve() for schema in EXTERNAL_SCHEMAS} or not target.is_file():
            return False
        try:
            current = json.loads(target.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return False
    if not pointer:
        return bool(source or ref == "#")
    if not pointer.startswith("/"):
        return False
    for token in pointer[1:].split("/"):
        token = token.replace("~1", "/").replace("~0", "~")
        if not isinstance(current, dict) or token not in current:
            return False
        current = current[token]
    return True


def walk_refs(value: Any, root: dict[str, Any], errors: list[str], path: str = "$") -> None:
    if isinstance(value, dict):
        ref = value.get("$ref")
        if isinstance(ref, str) and not resolve_ref(root, ref):
            errors.append(f"Unresolved or unsupported ref at {path}: {ref}")
        for key, child in value.items():
            walk_refs(child, root, errors, f"{path}/{key}")
    elif isinstance(value, list):
        for index, child in enumerate(value):
            walk_refs(child, root, errors, f"{path}/{index}")


def main() -> int:
    errors: list[str] = []
    try:
        api = yaml.safe_load(API.read_text(encoding="utf-8"))
    except Exception as exc:  # noqa: BLE001
        print(f"FAIL: OpenAPI YAML parse: {exc}")
        return 1

    operation_ids: set[str] = set()
    operation_count = 0
    for route, methods in api.get("paths", {}).items():
        for method, operation in methods.items():
            if method.lower() not in {"get", "post", "put", "patch", "delete", "options", "head", "trace"}:
                continue
            operation_count += 1
            operation_id = operation.get("operationId")
            if not operation_id:
                errors.append(f"Missing operationId: {method.upper()} {route}")
            elif operation_id in operation_ids:
                errors.append(f"Duplicate operationId: {operation_id}")
            else:
                operation_ids.add(operation_id)
            param_names: set[str] = set()
            for parameter in operation.get("parameters", []):
                if "$ref" in parameter:
                    name = parameter["$ref"].split("/")[-1]
                    parameter = api.get("components", {}).get("parameters", {}).get(name, {})
                if parameter.get("in") == "path" and parameter.get("required") is True:
                    param_names.add(parameter.get("name"))
            for required_name in re.findall(r"\{([^}]+)\}", route):
                if required_name not in param_names:
                    errors.append(f"Missing path parameter {required_name}: {method.upper()} {route}")
    walk_refs(api, api, errors)

    schema_count = 0
    for schema_path in [*(ROOT / "contracts").rglob("*.json"), *EXTERNAL_SCHEMAS]:
        try:
            schema = json.loads(schema_path.read_text(encoding="utf-8"))
            Draft202012Validator.check_schema(schema)
            schema_count += 1
        except Exception as exc:  # noqa: BLE001
            errors.append(f"Invalid JSON Schema {schema_path.relative_to(ROOT.parent)}: {exc}")

    for yaml_path in [ROOT / "examples" / "ai" / "model-routing.example.yaml", ROOT / "evals" / "promptfooconfig.yaml"]:
        try:
            yaml.safe_load(yaml_path.read_text(encoding="utf-8"))
        except Exception as exc:  # noqa: BLE001
            errors.append(f"Invalid YAML {yaml_path.relative_to(ROOT)}: {exc}")

    print(f"OpenAPI: {operation_count} operations, {len(api.get('paths', {}))} paths, {len(operation_ids)} unique operation IDs")
    print(f"JSON Schemas: {schema_count} valid")
    if errors:
        for error in errors:
            print(f"FAIL: {error}")
        return 1
    print("PASS: static contract checks")
    print("NOTE: This does not verify a running API, database migration, provider call or deployed environment.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
