# --- STAGE 1: Builder ---
FROM ubuntu:22.04 AS builder
ENV DEBIAN_FRONTEND=noninteractive

# Include ALL dependencies for both Drogon and httplib
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential cmake git pkg-config \
    libssl-dev libprotobuf-dev protobuf-compiler \
    libgrpc++-dev protobuf-compiler-grpc \
    zlib1g-dev uuid-dev libjsoncpp-dev libc-ares-dev ca-certificates && \
    rm -rf /var/lib/apt/lists/*

# Build hiredis WITH SSL
RUN git clone --depth 1 --branch v1.2.0 https://github.com/redis/hiredis.git /tmp/hiredis && \
    cmake -S /tmp/hiredis -B /tmp/hiredis/build \
        -DENABLE_SSL=ON \
        -DDISABLE_TESTS=ON \
        -DCMAKE_BUILD_TYPE=Release \
        -DCMAKE_INSTALL_PREFIX=/usr/local && \
    cmake --build /tmp/hiredis/build -j$(nproc) && \
    cmake --install /tmp/hiredis/build && \
    ldconfig

WORKDIR /build
COPY . .

RUN cmake -B build \
    -DCMAKE_BUILD_TYPE=Release \
    -DCMAKE_CXX_STANDARD=17 \
    -DCMAKE_PREFIX_PATH=/usr/local && \
    cmake --build build --target gateway rate_limiter_server -j$(nproc)

# --- STAGE 2: Runtime ---
FROM ubuntu:22.04 AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends \
    libssl3 libprotobuf23 libgrpc++1 zlib1g libuuid1 \
    libjsoncpp25 libc-ares2 ca-certificates curl && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY --from=builder /build/build/gateway              ./gateway
COPY --from=builder /build/build/rate_limiter_server  ./rate_limiter_server
COPY --from=builder /usr/local/lib/libhiredis.so* /usr/local/lib/
COPY --from=builder /usr/local/lib/libhiredis_ssl.so* /usr/local/lib/

RUN ldconfig /usr/local/lib

COPY docker-entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh

EXPOSE 8080 50051

ENTRYPOINT ["./entrypoint.sh"]
