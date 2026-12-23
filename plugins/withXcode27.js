/**
 * Lets this Expo SDK 54 project build with Xcode 27 and run on iOS 27.
 *
 *  1. Scene life cycle: iOS terminates apps built with the iOS 27 SDK at launch
 *     unless they adopt UIScene. The SDK 54 template predates that, so this adds
 *     the scene manifest and a SceneDelegate. The window is still created in
 *     AppDelegate (expo-dev-launcher needs it during didFinishLaunching); the
 *     SceneDelegate attaches it to the scene and forwards the callbacks UIKit no
 *     longer sends to the app delegate.
 *  2. Deployment target: Xcode 27 rejects targets below iOS 15, and some pods
 *     still declare 11.0 / 13.4. Raise those to the app's own minimum.
 *
 * Expo SDK 58+ ships its own SceneDelegate: delete this plugin (and its entry in
 * app.json) when upgrading.
 */
const { withAppDelegate, withInfoPlist, withPodfile } = require('expo/config-plugins');

const MIN_IOS = '15.1';

const SCENE_DELEGATE = `
@objc(SceneDelegate)
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  private var appDelegate: AppDelegate? {
    UIApplication.shared.delegate as? AppDelegate
  }

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene, let window = appDelegate?.window else {
      return
    }
    window.windowScene = windowScene
    window.frame = windowScene.coordinateSpace.bounds
    self.window = window
    window.makeKeyAndVisible()
    openURLs(connectionOptions.urlContexts)
  }

  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    openURLs(URLContexts)
  }

  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    _ = appDelegate?.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
  }

  func sceneDidBecomeActive(_ scene: UIScene) {
    appDelegate?.applicationDidBecomeActive(UIApplication.shared)
  }

  func sceneWillResignActive(_ scene: UIScene) {
    appDelegate?.applicationWillResignActive(UIApplication.shared)
  }

  func sceneWillEnterForeground(_ scene: UIScene) {
    appDelegate?.applicationWillEnterForeground(UIApplication.shared)
  }

  func sceneDidEnterBackground(_ scene: UIScene) {
    appDelegate?.applicationDidEnterBackground(UIApplication.shared)
  }

  private func openURLs(_ contexts: Set<UIOpenURLContext>) {
    for context in contexts {
      _ = appDelegate?.application(UIApplication.shared, open: context.url, options: [:])
    }
  }
}
`;

const POST_INSTALL = `
    # withXcode27: Xcode 27 rejects deployment targets below iOS 15.
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |build_config|
        current = build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        if current && Gem::Version.correct?(current) && Gem::Version.new(current) < Gem::Version.new('${MIN_IOS}')
          build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${MIN_IOS}'
        end
      end
    end
`;

function withSceneManifest(config) {
  return withInfoPlist(config, (config) => {
    config.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: 'SceneDelegate',
          },
        ],
      },
    };
    return config;
  });
}

function withSceneDelegate(config) {
  return withAppDelegate(config, (config) => {
    if (config.modResults.language !== 'swift') {
      throw new Error('withXcode27: expected a Swift AppDelegate');
    }
    if (!config.modResults.contents.includes('class SceneDelegate')) {
      config.modResults.contents += SCENE_DELEGATE;
    }
    return config;
  });
}

function withPodDeploymentTarget(config) {
  return withPodfile(config, (config) => {
    const { contents } = config.modResults;
    if (contents.includes('withXcode27')) return config;
    // Insert after the react_native_post_install(...) call.
    const next = contents.replace(/react_native_post_install\([\s\S]*?\n {4}\)\n/, (call) => call + POST_INSTALL);
    if (next === contents) {
      throw new Error('withXcode27: could not find react_native_post_install in the Podfile');
    }
    config.modResults.contents = next;
    return config;
  });
}

module.exports = function withXcode27(config) {
  return withPodDeploymentTarget(withSceneDelegate(withSceneManifest(config)));
};
