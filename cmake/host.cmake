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

if (OR_TOOLS_PROTOC_EXECUTABLE)
  set(PROTOC_PRG ${OR_TOOLS_PROTOC_EXECUTABLE})
  return()
endif()

if(NOT CMAKE_CROSSCOMPILING)
  set(PROTOC_PRG protobuf::protoc)
  return()
endif()

message(STATUS "Subproject: HostTools...")

configure_file(
  ${CMAKE_CURRENT_SOURCE_DIR}/cmake/host.CMakeLists.txt
  ${CMAKE_CURRENT_BINARY_DIR}/host_tools/CMakeLists.txt
  @ONLY)

set(lock "${CMAKE_CURRENT_SOURCE_DIR}/cmake/sources.json")
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS "${lock}")
set(host_inputs "${lock}" "${CMAKE_CURRENT_SOURCE_DIR}/cmake/locked.cmake")
file(READ "${lock}" sources)
string(JSON count LENGTH "${sources}")
math(EXPR last "${count} - 1")
foreach(index RANGE ${last})
  string(JSON key MEMBER "${sources}" ${index})
  string(JSON groups GET "${sources}" "${key}" groups)
  if(groups MATCHES "\"host\"")
    string(JSON patch ERROR_VARIABLE missing GET "${sources}" "${key}" patch)
    if(NOT missing)
      list(APPEND host_inputs "${CMAKE_CURRENT_SOURCE_DIR}/patches/${patch}")
    endif()
  endif()
endforeach()

set(HOST_PROTOC_PATH "${CMAKE_CURRENT_BINARY_DIR}/host_tools/bin/protoc")
add_custom_command(
  OUTPUT "${HOST_PROTOC_PATH}"
  COMMAND ${CMAKE_COMMAND} -S. -Bbuild
    -DCMAKE_BUILD_TYPE=Release -DCMAKE_CXX_STANDARD=${CMAKE_CXX_STANDARD} -DCMAKE_RUNTIME_OUTPUT_DIRECTORY:PATH=${CMAKE_CURRENT_BINARY_DIR}/host_tools/bin
  COMMAND ${CMAKE_COMMAND} --build build --config Release -v
  DEPENDS
    ${host_inputs}
    ${CMAKE_CURRENT_BINARY_DIR}/host_tools/CMakeLists.txt
    ${CMAKE_CURRENT_SOURCE_DIR}/cmake/host.CMakeLists.txt
  WORKING_DIRECTORY ${CMAKE_CURRENT_BINARY_DIR}/host_tools
)

add_custom_target(host_tools
  DEPENDS "${HOST_PROTOC_PATH}"
  WORKING_DIRECTORY ${CMAKE_CURRENT_BINARY_DIR})

add_executable(host_protoc IMPORTED GLOBAL)
set_target_properties(host_protoc PROPERTIES
  IMPORTED_LOCATION "${HOST_PROTOC_PATH}")

add_dependencies(host_protoc host_tools)
set(PROTOC_PRG host_protoc)

message(STATUS "Subproject: HostTools...DONE")
