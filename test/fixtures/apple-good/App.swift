import AVFoundation
let device = AVCaptureDevice.default(for: .video)
let name = UserDefaults.standard.string(forKey: "shop")
