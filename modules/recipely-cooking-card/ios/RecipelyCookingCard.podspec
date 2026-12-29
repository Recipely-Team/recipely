require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', 'package.json')))

Pod::Spec.new do |s|
  s.name           = 'RecipelyCookingCard'
  s.version        = package['version']
  s.summary        = package['description']
  s.description    = package['description']
  s.license        = 'UNLICENSED'
  s.author         = 'Recipely'
  s.homepage       = 'https://recipely.net'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/Recipely-Team/recipely.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # Extension/ and Shared/CookingStepIntent.swift are compiled in the app and the extension
  # themselves (plugins/withCookingCard.js): App Intents metadata is not read out of a static pod.
  s.source_files = '*.swift', 'Shared/CookingActivityAttributes.swift'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
