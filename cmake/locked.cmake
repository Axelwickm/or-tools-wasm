include(FetchContent)

# Patch commands use --git-dir=.git so Git applies paths relative to the extracted
# archive even when the build directory is inside another Git checkout.
# The Docker build supplies the same archives locally, without network access.
function(ortools_declare name)
  string(TOLOWER "${name}" key)
  set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS
    "${CMAKE_CURRENT_FUNCTION_LIST_DIR}/sources.json")
  file(READ "${CMAKE_CURRENT_FUNCTION_LIST_DIR}/sources.json" sources)
  string(JSON rev GET "${sources}" "${key}" rev)
  string(JSON sha GET "${sources}" "${key}" sha256)
  if(DEFINED ENV{ORTOOLS_ARCHIVES})
    set(url "$ENV{ORTOOLS_ARCHIVES}/${key}.tar.gz")
  else()
    string(JSON template GET "${sources}" "${key}" url)
    string(REPLACE "@rev@" "${rev}" url "${template}")
  endif()
  if(POLICY CMP0135)
    cmake_policy(SET CMP0135 NEW)
  endif()
  string(JSON filename ERROR_VARIABLE missing GET "${sources}" "${key}" patch)
  set(patch_args "")
  if(NOT missing)
    set(patch "${CMAKE_CURRENT_FUNCTION_LIST_DIR}/../patches/${filename}")
    set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS "${patch}")
    # FetchContent skips patching local overrides. Only modify a checkout
    # when the lock explicitly opts in, before its CMakeLists is evaluated.
    string(TOUPPER "${name}" upper)
    set(override "${FETCHCONTENT_SOURCE_DIR_${upper}}")
    string(JSON patch_override ERROR_VARIABLE missing GET "${sources}" "${key}" patchOverride)
    set(apply_patch git --git-dir=.git apply --ignore-whitespace)
    if(override AND patch_override)
      execute_process(COMMAND ${apply_patch} --reverse --check "${patch}"
        WORKING_DIRECTORY "${override}" RESULT_VARIABLE applied ERROR_QUIET)
      if(NOT applied EQUAL 0)
        execute_process(COMMAND ${apply_patch} "${patch}"
          WORKING_DIRECTORY "${override}" COMMAND_ERROR_IS_FATAL ANY)
      endif()
    endif()
    # FetchContent tracks the patch command, not changes to the file it reads.
    file(SHA256 "${patch}" patch_hash)
    string(SHA256 fingerprint "${sha}:${patch_hash}")
    set(patch_args
      SOURCE_DIR "${FETCHCONTENT_BASE_DIR}/${key}-${fingerprint}-src"
      PATCH_COMMAND ${apply_patch} "${patch}")
  endif()
  FetchContent_Declare(${name} URL "${url}" URL_HASH "SHA256=${sha}"
    ${patch_args} ${ARGN})
endfunction()
