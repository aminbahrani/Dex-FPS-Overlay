use std::path::{Path, PathBuf};
use serde::{Deserialize, Serialize};
use crate::game_rules::normalize_path;
use crate::hotkey;

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Metrics {
    pub fps: bool, pub graph: bool, pub gpu_use: bool, pub gpu_temp: bool, pub cpu_use: bool, pub cpu_temp: bool,
}
impl Default for Metrics {
    fn default() -> Self { Self { fps: true, graph: true, gpu_use: true, gpu_temp: true, cpu_use: true, cpu_temp: false } }
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Style { Line, Card }

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Pos { Tl, Tc, Tr, Ml, Mr, Bl, Bc, Br }

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Theme { Dark, Light }

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct General {
    pub startup: bool, pub minimized: bool, pub auto_show: bool, pub hide_outside_game: bool,
}
impl Default for General {
    fn default() -> Self { Self { startup: true, minimized: true, auto_show: true, hide_outside_game: true } }
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct GameRules { pub games: Vec<String>, pub not_games: Vec<String> }

fn dedup_normalized(list: Vec<String>) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for path in list {
        let path = normalize_path(&path);
        if !path.is_empty() && !out.contains(&path) { out.push(path); }
    }
    out
}

impl GameRules {
    pub fn normalized(self) -> GameRules {
        let games = dedup_normalized(self.games);
        let mut not_games = dedup_normalized(self.not_games);
        not_games.retain(|p| !games.contains(p));
        GameRules { games, not_games }
    }
    pub fn mark_game(&mut self, path: &str) { Self::mark(&mut self.games, &mut self.not_games, path); }
    pub fn mark_not_game(&mut self, path: &str) { Self::mark(&mut self.not_games, &mut self.games, path); }
    fn mark(into: &mut Vec<String>, from: &mut Vec<String>, path: &str) {
        let path = normalize_path(path);
        from.retain(|p| *p != path);
        if !into.contains(&path) { into.push(path); }
    }
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub version: u32, pub metrics: Metrics, pub style: Style, pub pos: Pos, pub size: u32, pub opacity: u32,
    pub shortcut: Vec<String>, pub general: General, pub game_rules: GameRules,
    pub theme: Theme, pub accent_color: String, pub font_family: String,
}

fn default_shortcut() -> Vec<String> { ["Ctrl", "Shift", "O"].iter().map(|s| s.to_string()).collect() }
fn default_accent() -> String { "#a855f7".to_string() }
fn default_font() -> String { "'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif".to_string() }

impl Default for Settings {
    fn default() -> Self {
        Self {
            version: 1, metrics: Metrics::default(), style: Style::Card, pos: Pos::Tr, size: 100, opacity: 80,
            shortcut: default_shortcut(), general: General::default(), game_rules: GameRules::default(),
            theme: Theme::Dark, accent_color: default_accent(), font_family: default_font(),
        }
    }
}

fn snap(v: u32, min: u32, max: u32) -> u32 { (v.saturating_add(2) / 5 * 5).clamp(min, max) }

impl Settings {
    pub fn normalized(mut self) -> Settings {
        self.size = snap(self.size, 75, 200);
        self.opacity = snap(self.opacity, 30, 100);
        if hotkey::parse(&self.shortcut).is_err() { self.shortcut = default_shortcut(); }
        self.game_rules = self.game_rules.normalized();
        self
    }
}

// ... [Keep the rest of the file exactly as it was: settings_path, load, save, apply_patch, and tests] ...
// (Copy the remaining functions from your original settings.rs file starting from `pub fn settings_path()`)
