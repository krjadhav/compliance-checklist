import AVFoundation
let device = AVCaptureDevice.default(for: .video)
let name = UserDefaults.standard.string(forKey: "shop")
let legacy = UIWebView()
let preview = "lorem ipsum"
let base = "http://localhost:8080/api"
