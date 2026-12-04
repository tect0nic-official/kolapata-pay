#!/usr/bin/env python3
"""Sharp burst loader for the Kolapata Pay demo.

Thread/process-based loaders (ThreadPoolExecutor, xargs -P) cannot fire 80
requests fast enough on a small machine: process/thread start-up spreads the
arrivals over 1-2 s, which is slower than the pool drains (20 slots / 500 ms
= 40/s), so no queue ever forms and no 503s appear.

This loader opens all N TCP connections first, then sendall()s every request
from ONE process in a tight loop (~1 ms each), so all N requests arrive at the
API within ~50-100 ms and the pool genuinely saturates.

Usage: python3 loadgen_raw.py [count=80] [amount=10.0]
Exit code 0. Prints one line: how many of each HTTP status came back.
Each run uses a fresh idempotency-key prefix, so re-runs are never replays.
"""
import json
import socket
import sys
import time
from collections import Counter

HOST, PORT = "127.0.0.1", 8090

n = int(sys.argv[1]) if len(sys.argv) > 1 else 80
amount = float(sys.argv[2]) if len(sys.argv) > 2 else 10.0
run_id = int(time.time()) % 100000

# 1. Open all connections first (no requests sent yet).
conns = []
for i in range(1, n + 1):
    body = json.dumps({
        "amount": amount,
        "currency": "BDT",
        "payer_account": "acc-rahim",
        "payee_account": "acc-shop",
    }).encode()
    req = (
        b"POST /payments HTTP/1.1\r\n"
        b"Host: localhost:8090\r\n"
        b"Content-Type: application/json\r\n"
        b"Idempotency-Key: " + f"raw-{run_id}-{i}".encode() + b"\r\n"
        b"Content-Length: " + str(len(body)).encode() + b"\r\n"
        b"Connection: close\r\n\r\n" + body
    )
    conns.append((socket.create_connection((HOST, PORT)), req))

# 2. Fire them all at once.
t0 = time.time()
for s, req in conns:
    s.sendall(req)

# 3. Read every response (status line only).
results = Counter()
for s, _ in conns:
    s.settimeout(15)
    buf = b""
    try:
        while b"\r\n\r\n" not in buf:
            chunk = s.recv(4096)
            if not chunk:
                break
            buf += chunk
        status = buf.split(b" ", 2)[1].decode() if buf else "ERR:no-response"
    except Exception as e:  # noqa: BLE001 - report, don't crash the count
        status = f"ERR:{type(e).__name__}"
    results[status] += 1
    s.close()

print(f"burst: {n} requests fired in {time.time() - t0:.2f}s -> {dict(results)}")
