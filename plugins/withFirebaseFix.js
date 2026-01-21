const { withDangerousMod } = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

/**
 * Config plugin to fix React Native Firebase + New Architecture compatibility
 * Adds CLANG_ALLOW_NON_MODULAR_INCLUDES_IN_FRAMEWORK_MODULES = YES to all pods
 */
function withFirebaseFix(config) {
  return withDangerousMod(config, [
    "ios",
    async (config) => {
      const podfilePath = path.join(
        config.modRequest.platformProjectRoot,
        "Podfile"
      );

      let podfileContent = fs.readFileSync(podfilePath, "utf8");

      // Check if fix is already applied
      if (podfileContent.includes("CLANG_ALLOW_NON_MODULAR_INCLUDES_IN_FRAMEWORK_MODULES")) {
        return config;
      }

      // Find the post_install block and add our fix
      const postInstallFix = `
    # Fix for React Native Firebase + New Architecture
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |build_config|
        build_config.build_settings['CLANG_ALLOW_NON_MODULAR_INCLUDES_IN_FRAMEWORK_MODULES'] = 'YES'
      end
    end`;

      // Insert before the last 'end' of post_install block
      // Find "react_native_post_install(" and add after its closing parenthesis block
      const postInstallMatch = podfileContent.match(
        /(react_native_post_install\([^)]+\))\s*\n(\s*end)/
      );

      if (postInstallMatch) {
        podfileContent = podfileContent.replace(
          postInstallMatch[0],
          `${postInstallMatch[1]}\n${postInstallFix}\n${postInstallMatch[2]}`
        );
      } else {
        // Fallback: try to find just the post_install end
        const endMatch = podfileContent.match(/(\s+end\s*\nend\s*)$/);
        if (endMatch) {
          podfileContent = podfileContent.replace(
            endMatch[0],
            `${postInstallFix}\n${endMatch[0]}`
          );
        }
      }

      fs.writeFileSync(podfilePath, podfileContent);

      return config;
    },
  ]);
}

module.exports = withFirebaseFix;
