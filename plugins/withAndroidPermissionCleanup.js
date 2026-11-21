const { withAndroidManifest } = require('expo/config-plugins');

const BLOCKED_PERMISSIONS = [
  'android.permission.CAMERA',
  'android.permission.RECORD_AUDIO'
];

function withAndroidPermissionCleanup(config) {
  return withAndroidManifest(config, config => {
    const manifest = config.modResults.manifest;
    if (!manifest) return config;

    if (Array.isArray(manifest['uses-permission'])) {
      manifest['uses-permission'] = manifest['uses-permission'].filter(
        permission => !BLOCKED_PERMISSIONS.includes(permission?.$?.['android:name'])
      );
    }

    const application = Array.isArray(manifest.application) ? manifest.application[0] : null;
    if (application?.$ && 'android:requestLegacyExternalStorage' in application.$) {
      delete application.$['android:requestLegacyExternalStorage'];
    }

    return config;
  });
}

module.exports = withAndroidPermissionCleanup;
