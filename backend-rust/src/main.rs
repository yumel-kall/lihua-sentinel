mod routes;

use axum::{
    http::{
        header::{AUTHORIZATION, CONTENT_TYPE},
        HeaderMap, HeaderValue, Method, StatusCode,
    },
    routing::{get, post},
    Json, Router,
};
use reqwest::Client;
use routes::auth::{login, register, verify_token, AppState, ErrorResponse};
use serde::{Deserialize, Serialize};
use serde_json::json;
use sqlx::sqlite::SqlitePoolOptions;
use std::env;
use tower_http::cors::CorsLayer;

#[derive(Deserialize)]
struct HistoryItem {
    role: String,
    text: String,
}

#[derive(Deserialize)]
struct ChatRequest {
    pesan: Option<String>,
    #[serde(default)]
    riwayat: Vec<HistoryItem>,
}

#[derive(Serialize)]
struct ChatResponse {
    balasan: String,
}

async fn health() -> Json<serde_json::Value> {
    Json(json!({ "status": "ok" }))
}

async fn chat_dengan_ai(
    headers: HeaderMap,
    Json(data): Json<ChatRequest>,
) -> Result<Json<ChatResponse>, (StatusCode, Json<ErrorResponse>)> {
    let auth_header = headers.get(AUTHORIZATION).and_then(|v| v.to_str().ok());
    let _user_id = verify_token(auth_header)?;

    let api_key = match env::var("GEMINI_API_KEY") {
        Ok(key) if !key.trim().is_empty() => key.trim().to_string(),
        _ => {
            return Ok(Json(ChatResponse {
                balasan: "API Key belum diisi di file .env!".to_string(),
            }))
        }
    };

    let mut contents = Vec::new();
    for item in &data.riwayat {
        let gemini_role = if item.role == "user" { "user" } else { "model" };
        if !item.text.trim().is_empty() {
            contents.push(json!({
                "role": gemini_role,
                "parts": [{ "text": item.text }]
            }));
        }
    }

    if let Some(pesan) = data.pesan {
        if !pesan.trim().is_empty() {
            contents.push(json!({
                "role": "user",
                "parts": [{ "text": pesan }]
            }));
        }
    }

    if contents.is_empty() {
        return Ok(Json(ChatResponse {
            balasan: "Pesan tidak boleh kosong.".to_string(),
        }));
    }

    let client = Client::new();
    let payload = json!({
        "system_instruction": {
            "parts": [
                {
                    "text": "Kamu adalah Lihua, asisten AI yang santai, natural, dan membantu. Keahlian utamamu adalah web 3D (React Three Fiber), pemrograman web modern, dan keamanan siber defensif. Pahami bahasa sehari-hari, singkatan, maupun kalimat spontan pengguna. Ikuti konteks percakapan sebelumnya, langsung jawab inti pesan, dan jangan mengulang sapaan atau daftar keahlianmu di setiap balasan."
                }
            ]
        },
        "contents": contents
    });

    let res = client
        .post("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent")
        .header("x-goog-api-key", api_key)
        .json(&payload)
        .send()
        .await;

    let balasan = match res {
        Ok(response) => match response.json::<serde_json::Value>().await {
            Ok(hasil) => hasil["candidates"][0]["content"]["parts"]
                .as_array()
                .map(|parts| {
                    parts
                        .iter()
                        .filter_map(|p| p["text"].as_str())
                        .collect::<Vec<_>>()
                        .join("")
                })
                .filter(|t| !t.is_empty())
                .unwrap_or_else(|| format!("Respons Gemini: {}", hasil)),
            Err(_) => "Gagal membaca respons JSON dari server AI.".to_string(),
        },
        Err(e) => format!("Gagal menghubungi server AI: {}", e),
    };

    Ok(Json(ChatResponse { balasan }))
}

#[tokio::main]
async fn main() {
    dotenvy::dotenv().ok();

    let db_url = env::var("DATABASE_URL").unwrap_or_else(|_| "sqlite:lihua.db?mode=rwc".to_string());
    let db = SqlitePoolOptions::new()
        .max_connections(5)
        .connect(&db_url)
        .await
        .expect("Gagal koneksi ke SQLite database");

    sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        "#,
    )
    .execute(&db)
    .await
    .expect("Gagal membuat tabel users");

    let state = AppState { db };

    let frontend_url =
        env::var("FRONTEND_URL").unwrap_or_else(|_| "http://localhost:5173".to_string());
    let allowed_origin = frontend_url
        .parse::<HeaderValue>()
        .expect("FRONTEND_URL tidak valid");

    let cors = CorsLayer::new()
        .allow_origin(allowed_origin)
        .allow_methods([Method::GET, Method::POST, Method::OPTIONS])
        .allow_headers([AUTHORIZATION, CONTENT_TYPE]);

    let app = Router::new()
        .route("/health", get(health))
        .route("/chat", post(chat_dengan_ai))
        .route("/auth/register", post(register))
        .route("/auth/login", post(login))
        .with_state(state)
        .layer(cors);

    let listener = tokio::net::TcpListener::bind("0.0.0.0:8000").await.unwrap();
    println!("Backend Lihua (Rust) berjalan di http://localhost:8000");
    axum::serve(listener, app).await.unwrap();
}
