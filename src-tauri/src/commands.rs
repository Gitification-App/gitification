use std::{fs::File, io::BufReader};

use rodio::{Decoder, OutputStream, Sink};
use tauri::{image::Image, path::BaseDirectory, AppHandle, Manager};
#[cfg(target_os = "macos")]
use tauri_plugin_nspopover::AppExt;

#[tauri::command]
pub fn set_popover_appearance(is_dark: bool, app: AppHandle) {
    #[cfg(target_os = "macos")]
    {
        use objc2_app_kit::{NSAppearance, NSAppearanceNameAqua, NSAppearanceNameDarkAqua};

        // Force the NSPopover material to match the app's chosen theme instead
        // of following the system appearance.
        let name = unsafe {
            if is_dark {
                NSAppearanceNameDarkAqua
            } else {
                NSAppearanceNameAqua
            }
        };

        if let Some(appearance) = NSAppearance::appearanceNamed(name) {
            app.ns_popover().setAppearance(Some(&*appearance));
        }
    }

    #[cfg(not(target_os = "macos"))]
    {
        let _ = (is_dark, app);
    }
}

#[tauri::command]
pub fn show_window(app: AppHandle) {
    #[cfg(target_os = "macos")]
    {
        app.show_popover();
    }

    #[cfg(not(target_os = "macos"))]
    {
        if let Some(window) = app.get_webview_window("main") {
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
}

#[tauri::command]
pub fn play_notification_sound(app: AppHandle) {
    let audio_path = app
        .path()
        .resolve("resources/mee-too.mp3", BaseDirectory::Resource)
        .expect("failed to resolve notification sound");

    std::thread::spawn(move || {
        let file = File::open(audio_path).unwrap();
        let source = Decoder::new(BufReader::new(file)).unwrap();
        let (_stream, stream_handle) = OutputStream::try_default().unwrap();
        let sink = Sink::try_new(&stream_handle).unwrap();
        sink.set_volume(0.5);
        sink.append(source);
        sink.sleep_until_end();
    });
}

#[cfg(target_os = "macos")]
#[tauri::command]
pub fn set_icon_template(is_template: bool, app: AppHandle) {
    let tray = app.tray_by_id("main").expect("tray 'main' not found");
    let icon = Image::from_bytes(include_bytes!("../icons/tray/icon.png")).unwrap();
    tray.set_icon_with_as_template(Some(icon), is_template)
        .unwrap();
}

#[cfg(any(target_os = "linux", target_os = "windows"))]
#[tauri::command]
pub fn set_icon_template(is_template: bool, app: AppHandle) {
    // In other systems there is no template option for tray icons
    // So we just simulate like it has.

    let tray = app.tray_by_id("main").expect("tray 'main' not found");
    let icon: &[u8] = if is_template {
        include_bytes!("../icons/128x128.png")
    } else {
        include_bytes!("../icons/tray/icon.png")
    };
    tray.set_icon(Some(Image::from_bytes(icon).unwrap())).unwrap();
}

#[cfg(target_os = "linux")]
#[tauri::command]
pub fn go_to_notification_settings() {}

#[cfg(target_os = "macos")]
#[tauri::command]
pub fn go_to_notification_settings() {
    let _ = std::process::Command::new("open")
        .arg("x-apple.systempreferences:com.apple.preference.notifications")
        .spawn();
}

#[cfg(target_os = "windows")]
#[tauri::command]
pub fn go_to_notification_settings() {
    let _ = std::process::Command::new("start")
        .arg("ms-settings:notifications")
        .spawn();
}
