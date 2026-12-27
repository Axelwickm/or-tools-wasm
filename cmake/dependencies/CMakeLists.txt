# Copyright 2010-2025 Google LLC
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

# ##############################################################################
# SWIG (WIN32)
# ##############################################################################
if(WIN32
   AND (BUILD_PYTHON
        OR BUILD_JAVA
        OR BUILD_DOTNET))
  message(CHECK_START "Fetching SWIG")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  configure_file(${CMAKE_CURRENT_SOURCE_DIR}/SWIG.CMakeLists.txt.in
                 ${CMAKE_CURRENT_BINARY_DIR}/SWIG/CMakeLists.txt @ONLY)

  execute_process(
    COMMAND ${CMAKE_COMMAND} -H. -Bproject_build -G "${CMAKE_GENERATOR}"
    RESULT_VARIABLE result
    WORKING_DIRECTORY ${CMAKE_CURRENT_BINARY_DIR}/SWIG)
  if(result)
    message(FATAL_ERROR "CMake step for SWIG failed: ${result}")
  endif()

  execute_process(
    COMMAND ${CMAKE_COMMAND} --build project_build --config Release
    RESULT_VARIABLE result
    WORKING_DIRECTORY ${CMAKE_CURRENT_BINARY_DIR}/SWIG)
  if(result)
    message(FATAL_ERROR "Build step for SWIG failed: ${result}")
  endif()

  set(SWIG_EXECUTABLE
      ${CMAKE_CURRENT_BINARY_DIR}/SWIG/source/swig.exe
      CACHE INTERNAL "swig.exe location" FORCE)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

include("${CMAKE_CURRENT_LIST_DIR}/../locked.cmake")
set(FETCHCONTENT_QUIET OFF)
set(FETCHCONTENT_UPDATES_DISCONNECTED ON)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)
set(BUILD_TESTING OFF)
set(CMAKE_Fortran_COMPILER OFF)

# ##############################################################################
# ZLIB
# ##############################################################################
if(BUILD_ZLIB)
  message(CHECK_START "Fetching ZLIB")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  set(ZLIB_BUILD_EXAMPLES OFF)
  ortools_declare(ZLIB)
  FetchContent_MakeAvailable(ZLIB)
  if(NOT TARGET ZLIB::ZLIB)
    if(TARGET zlib)
      add_library(ZLIB::ZLIB ALIAS zlib)
    elseif(TARGET zlibstatic)
      add_library(ZLIB::ZLIB ALIAS zlibstatic)
    else()
      message(FATAL_ERROR "ZLIB::ZLIB target missing after FetchContent")
    endif()
  endif()
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# BZip2
# ##############################################################################
if(BUILD_BZip2)
  message(CHECK_START "Fetching BZip2")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  set(ENABLE_LIB_ONLY ON)
  set(ENABLE_TESTS OFF)
  set(ENABLE_SHARED_LIB OFF CACHE BOOL "Build the shared BZip2 library" FORCE)
  set(ENABLE_STATIC_LIB ON CACHE BOOL "Build the static BZip2 library" FORCE)
  ortools_declare(BZip2)
  FetchContent_MakeAvailable(BZip2)
  if(NOT TARGET BZip2::BZip2)
    if(TARGET bz2)
      add_library(BZip2::BZip2 ALIAS bz2)
    elseif(TARGET bzip2)
      add_library(BZip2::BZip2 ALIAS bzip2)
    else()
      message(FATAL_ERROR "BZip2::BZip2 target missing after FetchContent")
    endif()
  endif()
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# ABSEIL-CPP
# ##############################################################################
if(BUILD_absl)
  message(CHECK_START "Fetching Abseil-cpp")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(absl OVERRIDE_FIND_PACKAGE)
  set(ABSL_USE_SYSTEM_INCLUDES ON)
  # We want Abseil to declare what C++ standard it was compiled with.
  set(ABSL_PROPAGATE_CXX_STD ON)
  if(OR_TOOLS_BUILD_TESTING)
    set(ABSL_BUILD_TEST_HELPERS ON)
  else()
    set(ABSL_BUILD_TEST_HELPERS OFF)
  endif()
  set(ABSL_USE_EXTERNAL_GOOGLETEST ON)
  set(ABSL_FIND_GOOGLETEST OFF)
  # We want Abseil to keep the INSTALL rules enabled, even though it is a
  # subproject. Otherwise the install rules in this project break.
  set(ABSL_ENABLE_INSTALL ON)
  set(ABSL_BUILD_TESTING OFF)
  FetchContent_MakeAvailable(absl)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# Protobuf
# ##############################################################################
if(BUILD_Protobuf)
  message(CHECK_START "Fetching Protobuf")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(Protobuf OVERRIDE_FIND_PACKAGE)
  set(protobuf_BUILD_TESTS OFF)
  set(protobuf_BUILD_SHARED_LIBS ${BUILD_SHARED_LIBS})
  set(protobuf_BUILD_EXPORT OFF)
  set(protobuf_MSVC_STATIC_RUNTIME OFF)
  #set(protobuf_BUILD_LIBUPB ON)
  FetchContent_MakeAvailable(Protobuf)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# RE2
# ##############################################################################
if(BUILD_re2)
  message(CHECK_START "Fetching re2")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(re2)
  set(RE2_BUILD_TESTING OFF)
  FetchContent_MakeAvailable(re2)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# EIGEN3
# ##############################################################################
if(BUILD_Eigen3)
  message(CHECK_START "Fetching Eigen3")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  set(EIGEN_MPL2_ONLY ON)
  set(EIGEN_BUILD_PKGCONFIG OFF)
  set(EIGEN_BUILD_DOC OFF)
  set(EIGEN_BUILD_TESTING OFF)
  ortools_declare(eigen3)
  FetchContent_MakeAvailable(eigen3)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# pybind11
# ##############################################################################
if(BUILD_PYTHON)
  # Find Python 3
  find_package(Python3 REQUIRED COMPONENTS Interpreter Development.Module)
  message(STATUS "Python: ${Python3_EXECUTABLE}")

  if(BUILD_pybind11)
    message(CHECK_START "Fetching pybind11")
    list(APPEND CMAKE_MESSAGE_INDENT "  ")
    set(PYBIND11_FINDPYTHON ON)
    set(PYBIND11_INSTALL ON)
    set(PYBIND11_TEST OFF)
    ortools_declare(pybind11)
    FetchContent_MakeAvailable(pybind11)
    list(POP_BACK CMAKE_MESSAGE_INDENT)
    message(CHECK_PASS "fetched")
  endif()

  if(BUILD_pybind11_abseil)
    message(CHECK_START "Fetching pybind11_abseil")
    list(APPEND CMAKE_MESSAGE_INDENT "  ")
    ortools_declare(pybind11_abseil)
    FetchContent_MakeAvailable(pybind11_abseil)
    list(POP_BACK CMAKE_MESSAGE_INDENT)
    message(CHECK_PASS "fetched")
  endif()

  if(BUILD_pybind11_protobuf)
    message(CHECK_START "Fetching pybind11_protobuf")
    list(APPEND CMAKE_MESSAGE_INDENT "  ")
    ortools_declare(pybind11_protobuf)
    FetchContent_MakeAvailable(pybind11_protobuf)
    list(POP_BACK CMAKE_MESSAGE_INDENT)
    message(CHECK_PASS "fetched")
  endif()
endif()

# ##############################################################################
# GLPK
# ##############################################################################
if(BUILD_GLPK)
  message(CHECK_START "Fetching GLPK")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  set(BUILD_EXAMPLES OFF)
  set(WITH_GMP OFF)
  set(WITH_ODBC OFF)
  set(WITH_MYSQL OFF)

  ortools_declare(glpk)
  FetchContent_MakeAvailable(glpk)
  if(NOT CMAKE_SYSTEM_NAME STREQUAL "Emscripten")
    # OR-Tools frees GLPK's environment when each native job thread exits.
    # A process-global environment races with other active solver instances.
    target_compile_definitions(GLPK PRIVATE TLS=_Thread_local)
  endif()
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# HiGHS
# ##############################################################################
if(BUILD_HIGHS)
  message(CHECK_START "Fetching HiGHS")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(highs)
  set(CI OFF) # disable CI tests
  set(BUILD_EXAMPLES OFF)
  FetchContent_MakeAvailable(highs)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# BOOST
# ##############################################################################
if(BUILD_Boost)
  message(CHECK_START "Fetching Boost")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(
    Boost
    USES_TERMINAL_DOWNLOAD TRUE
    DOWNLOAD_NO_EXTRACT FALSE
  )
  set(BOOST_INCLUDE_LIBRARIES multiprecision serialization)
  option(BOOST_SKIP_INSTALL_RULES NO)
  set(BOOST_ENABLE_CMAKE ON)
  set(ORTOOLS_SAVED_BUILD_SHARED_LIBS ${BUILD_SHARED_LIBS})
  set(BUILD_SHARED_LIBS OFF)
  FetchContent_MakeAvailable(Boost)
  set(BUILD_SHARED_LIBS ${ORTOOLS_SAVED_BUILD_SHARED_LIBS})
  unset(ORTOOLS_SAVED_BUILD_SHARED_LIBS)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# SOPLEX
# ##############################################################################
if(BUILD_soplex)
  message(CHECK_START "Fetching SOPLEX")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(soplex)
  set(SHARED ${BUILD_SHARED_LIBS} CACHE BOOL "Soplex param" FORCE)
  set(ZLIB ON CACHE BOOL "Soplex param" FORCE)
  set(GMP OFF CACHE BOOL "Soplex param" FORCE)
  set(BOOST ON CACHE BOOL "Soplex param" FORCE)
  set(QUADMATH  OFF CACHE BOOL "Soplex param" FORCE)
  set(MPFR OFF CACHE BOOL "Soplex param" FORCE)
  set(CMAKE_WINDOWS_EXPORT_ALL_SYMBOLS ON CACHE BOOL "Soplex param" FORCE)
  set(MT OFF CACHE BOOL "Soplex param" FORCE)
  set(PAPILO OFF CACHE BOOL "Soplex param" FORCE)
  #set(Boost_INCLUDE_DIR "../boost-src/libs/config/include" CACHE PATH "Soplex param" FORCE)
  FetchContent_MakeAvailable(soplex)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# SCIP
# ##############################################################################
if(BUILD_SCIP)
  message(CHECK_START "Fetching SCIP")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(scip)
  set(SHARED ${BUILD_SHARED_LIBS} CACHE BOOL "Scip param" FORCE)
  set(ZLIB ON CACHE BOOL "Scip param" FORCE)
  set(READLINE OFF CACHE BOOL "Scip param" FORCE)
  set(GMP OFF CACHE BOOL "Scip param" FORCE)
  set(PAPILO OFF CACHE BOOL "Scip param" FORCE)
  set(ZIMPL OFF CACHE BOOL "Scip param" FORCE)
  set(AMPL OFF CACHE BOOL "Scip param" FORCE)
  set(IPOPT OFF CACHE BOOL "Scip param" FORCE)
  set(TPI "tny" CACHE STRING "Scip param" FORCE)
  set(EXPRINT "none" CACHE STRING "Scip param" FORCE)
  set(LPS "spx" CACHE STRING "Scip param" FORCE)
  set(SYM "none" CACHE STRING "Scip param" FORCE)
  FetchContent_MakeAvailable(scip)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# Coinutils
# ##############################################################################
# Coin-OR does not support C++17/C++20 (use of 'register' storage class specifier)
set(CMAKE_CXX_STANDARD 11)
if(WIN32)
  set(BUILD_SHARED_LIBS OFF)
endif()

if(BUILD_CoinUtils)
  message(CHECK_START "Fetching CoinUtils")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(CoinUtils)
  FetchContent_MakeAvailable(CoinUtils)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# Osi
# ##############################################################################
if(BUILD_Osi)
  message(CHECK_START "Fetching Osi")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(Osi)
  FetchContent_MakeAvailable(Osi)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# Clp
# ##############################################################################
if(BUILD_Clp)
  message(CHECK_START "Fetching Clp")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(Clp)
  FetchContent_MakeAvailable(Clp)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# Cgl
# ##############################################################################
if(BUILD_Cgl)
  message(CHECK_START "Fetching Cgl")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(Cgl)
  FetchContent_MakeAvailable(Cgl)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

# ##############################################################################
# Cbc
# ##############################################################################
if(BUILD_Cbc)
  message(CHECK_START "Fetching Cbc")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(Cbc)
  FetchContent_MakeAvailable(Cbc)
  if(CMAKE_USE_PTHREADS_INIT)
    # The CMake build does not enable CBC's parallel branch automatically even
    # when pthreads are available. Keep this in our build configuration so the
    # fetched source remains unchanged.
    target_compile_definitions(Cbc PUBLIC CBC_THREAD)
    target_compile_definitions(CbcSolver PUBLIC CBC_THREAD)
    target_link_libraries(Cbc PUBLIC Threads::Threads)
    target_link_libraries(CbcSolver PUBLIC Threads::Threads)
  endif()
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

if(WIN32)
  set(BUILD_SHARED_LIBS ON)
endif()
if(MSVC)
  set(CMAKE_CXX_STANDARD 20)
else()
  set(CMAKE_CXX_STANDARD 17)
endif()

###############
##  TESTING  ##
###############
if(BUILD_googletest)
  message(CHECK_START "Fetching googletest")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(googletest)
  set(gtest_force_shared_crt ON CACHE BOOL "" FORCE)
  set(INSTALL_GTEST OFF)
  set(GTEST_HAS_ABSL ON)
  FetchContent_MakeAvailable(googletest)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()

if(BUILD_benchmark)
  message(CHECK_START "Fetching benchmark")
  list(APPEND CMAKE_MESSAGE_INDENT "  ")
  ortools_declare(benchmark)
  set(BENCHMARK_ENABLE_TESTING OFF)
  set(BENCHMARK_ENABLE_WERROR OFF)
  set(BENCHMARK_ENABLE_INSTALL OFF)
  FetchContent_MakeAvailable(benchmark)
  list(POP_BACK CMAKE_MESSAGE_INDENT)
  message(CHECK_PASS "fetched")
endif()
