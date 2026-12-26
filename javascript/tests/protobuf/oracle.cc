// Use generated C++ classes from the checked-out OR-Tools sources, never
// descriptors produced by the JavaScript build.
#include <iostream>
#include <iterator>
#include <memory>
#include <string>

#include "google/protobuf/descriptor.h"
#include "google/protobuf/io/coded_stream.h"
#include "google/protobuf/io/zero_copy_stream_impl_lite.h"
#include "google/protobuf/message.h"
#include "google/protobuf/text_format.h"

int main(int argc, char** argv) {
  namespace pb = google::protobuf;
  if (argc != 3) return 1;
  const auto* type = pb::DescriptorPool::generated_pool()->FindMessageTypeByName(argv[2]);
  if (!type) {
    std::cerr << "Missing native message: " << argv[2] << '\n';
    return 1;
  }
  std::unique_ptr<pb::Message> message(
      pb::MessageFactory::generated_factory()->GetPrototype(type)->New());
  const std::string input(std::istreambuf_iterator<char>(std::cin), {});
  const bool parsed = std::string(argv[1]) == "text"
                          ? pb::TextFormat::ParseFromString(input, message.get())
                          : message->ParseFromString(input);
  if (!parsed) {
    std::cerr << "Cannot parse " << argv[2] << '\n';
    return 1;
  }
  // Normalize wire ordering (notably maps) on both sides of the comparison.
  std::string output;
  {
    pb::io::StringOutputStream stream(&output);
    pb::io::CodedOutputStream coded(&stream);
    coded.SetSerializationDeterministic(true);
    if (!message->SerializeToCodedStream(&coded)) return 1;
  }
  std::cout << output;
}
