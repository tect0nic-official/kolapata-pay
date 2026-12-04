#!/usr/bin/env python3
"""Kolapata Pay load generator: fire N concurrent POST /payments and count statuses.

Usage: python3 loadgen.py [count] [concurrency]
Example: python3 loadgen.py 80 80   # 80 payments, 80 at once
"""
import concurrent.futures
import json
import sys
import urllib.error
import urllib.request
from collections import Counter

BASE = "http://localhost:8090"


def one(i):
    body = json.dumps(
        {"amount": 10.00, "currency": "BDT", "payer_account": "acc-rahim", "payee_account": "acc-shop"}
    ).encode()
    req = urllib.request.Request(
        BASE + "/payments",
        data=body,
        headers={"Content-Type": "application/json", "Idempotency-Key": f"load-{i}"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception as e:
        return f"ERR:{e}"


def main():
    count = int(sys.argv[1]) if len(sys.argv) > 1 else 80
    workers = int(sys.argv[2]) if len(sys.argv) > 2 else 80
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
        results = list(ex.map(one, range(1, count + 1)))
    print(Counter(results))


if __name__ == "__main__":
    main()
