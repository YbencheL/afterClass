#!/bin/bash

set -e

mkdir -p certs

if ! command -v mkcert >/dev/null 2>&1; then
    echo "mkcert is not installed"
    exit 1
fi

mkcert -install
mkcert -cert-file certs/localhost.pem \
       -key-file certs/localhost-key.pem \
       localhost

echo "Localhost certificate generated."