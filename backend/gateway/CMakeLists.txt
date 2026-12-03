cmake_minimum_required(VERSION 3.16)
project(AIGateway CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

if(NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()
add_compile_options(-O3 -Wall -Wextra)

include(FetchContent)

# ── simdjson ──────────────────────────────────────────────────────────────────
FetchContent_Declare(simdjson
    GIT_REPOSITORY https://github.com/simdjson/simdjson.git
    GIT_TAG v3.9.1)
FetchContent_MakeAvailable(simdjson)

# ── cpp-httplib (For Outbound Client Calls) ───────────────────────────────────
find_package(OpenSSL REQUIRED)
find_package(ZLIB REQUIRED)
FetchContent_Declare(httplib
    GIT_REPOSITORY https://github.com/yhirose/cpp-httplib.git
    GIT_TAG v0.15.3)
FetchContent_MakeAvailable(httplib)

# ── Drogon (For Async High-Performance Server) ────────────────────────────────
FetchContent_Declare(drogon
    GIT_REPOSITORY https://github.com/drogonframework/drogon.git
    GIT_TAG v1.9.6)
FetchContent_MakeAvailable(drogon)

# ── Raw hiredis (with SSL) ───────────────────────────────────────────────────
find_library(HIREDIS_LIB     NAMES hiredis
    HINTS /usr/local/lib /usr/lib /usr/lib/x86_64-linux-gnu REQUIRED)
find_library(HIREDIS_SSL_LIB NAMES hiredis_ssl
    HINTS /usr/local/lib /usr/lib /usr/lib/x86_64-linux-gnu)

find_path(HIREDIS_INCLUDE NAMES hiredis/hiredis.h
    HINTS /usr/local/include /usr/include REQUIRED)

if(HIREDIS_SSL_LIB)
    message(STATUS "hiredis_ssl: ${HIREDIS_SSL_LIB} — TLS (rediss://) supported")
    set(HIREDIS_ALL_LIBS ${HIREDIS_SSL_LIB} ${HIREDIS_LIB})
else()
    message(WARNING "hiredis_ssl NOT found — only redis:// will work (not rediss://)")
    set(HIREDIS_ALL_LIBS ${HIREDIS_LIB})
endif()

# ── System packages for gRPC & Protobuf ───────────────────────────────────────
find_package(Threads  REQUIRED)
find_package(Protobuf REQUIRED)
find_package(PkgConfig REQUIRED)
pkg_check_modules(GRPC REQUIRED grpc++)
find_program(GRPC_CPP_PLUGIN grpc_cpp_plugin REQUIRED)

# ── gRPC / Protobuf codegen ───────────────────────────────────────────────────
set(PROTO_DIR "${CMAKE_SOURCE_DIR}/src")
set(PROTO_GEN "${CMAKE_CURRENT_BINARY_DIR}")

add_custom_command(
    OUTPUT  "${PROTO_GEN}/ratelimit.pb.cc" "${PROTO_GEN}/ratelimit.pb.h"
            "${PROTO_GEN}/ratelimit.grpc.pb.cc" "${PROTO_GEN}/ratelimit.grpc.pb.h"
    COMMAND protoc
    ARGS    --grpc_out="${PROTO_GEN}" --cpp_out="${PROTO_GEN}"
            --plugin=protoc-gen-grpc="${GRPC_CPP_PLUGIN}"
            -I "${PROTO_DIR}" "${PROTO_DIR}/ratelimit.proto"
    DEPENDS "${PROTO_DIR}/ratelimit.proto")

set(PROTO_SRCS
    "${PROTO_GEN}/ratelimit.pb.cc"
    "${PROTO_GEN}/ratelimit.grpc.pb.cc")

set(COMMON_INCLUDES
    "${HIREDIS_INCLUDE}"
    "${PROTO_GEN}"
    ${GRPC_INCLUDE_DIRS})

# ── Gateway Executable ────────────────────────────────────────────────────────
add_executable(gateway
    src/main.cpp
    src/config.cpp
    src/gateway_config.cpp
    src/dlp_engine.cpp
    src/cache.cpp
    src/analytics.cpp
    src/providers.cpp
    src/chain_executor.cpp
    src/rate_limiter_client.cpp
    ${PROTO_SRCS})

target_include_directories(gateway PRIVATE ${COMMON_INCLUDES})
target_link_libraries(gateway PRIVATE
    drogon            # <--- Added Drogon back
    httplib::httplib  # <--- Added httplib back
    simdjson::simdjson
    ${HIREDIS_ALL_LIBS}
    protobuf::libprotobuf
    ${GRPC_LDFLAGS}
    Threads::Threads
    OpenSSL::SSL
    OpenSSL::Crypto)

# ── Rate limiter Executable ───────────────────────────────────────────────────
add_executable(rate_limiter_server
    src/rate_limiter_server.cpp
    ${PROTO_SRCS})

target_include_directories(rate_limiter_server PRIVATE ${COMMON_INCLUDES})
target_link_libraries(rate_limiter_server PRIVATE
    ${HIREDIS_ALL_LIBS}
    protobuf::libprotobuf
    ${GRPC_LDFLAGS}
    Threads::Threads)
