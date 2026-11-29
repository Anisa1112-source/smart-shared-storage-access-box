#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Keypad.h>
#include <ESP32Servo.h>
#include <WiFi.h>
#include <HTTPClient.h>

// Konfigurasi WiFi & Local Server
const char* ssid = "Kingfinix";
const char* password = "12340987";
const String serverUrl = "http://10.48.152.56/brankas/backend/php-api/"; // IP Device

// Pemetaan Pin ESP32

// PinDig LCD
#define LCD_SDA     21
#define LCD_SCL     22
// PinDig RFID
#define RFID_SCK    12
#define RFID_MISO   26
#define RFID_MOSI   14
#define RFID_SS     13
#define RFID_RST    27
// PinDig HC-Sr04
#define TRIG_PIN    2   
#define ECHO_PIN    34   

#define VIB_PIN     1   
#define SERVO_PIN   18   
#define BUZZER_PIN  4    
#define LED_RED     5   
#define LED_GREEN   15  

// Keypad 4x4
const byte ROWS = 4;
const byte COLS = 4;
char keys[ROWS][COLS] = {
  {'1','2','3','A'},
  {'4','5','6','B'},
  {'7','8','9','C'},
  {'*','0','#','D'}
};
// Pin Baris & Kolom Keypad
byte rowPins[ROWS] = {19, 16, 17, 23}; 
byte colPins[COLS] = {33, 32, 35, 25};   
Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

// Inisialisasi
LiquidCrystal_I2C lcd(0x27, 16, 2);
MFRC522 rfid(RFID_SS, RFID_RST);
Servo lockServo;

// Master UID Terdaftar & PIN Default
const String MASTER_UID = "39 69 EE 1F";
String inputPin = "";

// Status Sistem
bool isLocked = true;
volatile bool vibrationDetected = false;
unsigned long lockTimer = 0;
unsigned long previousMillis = 0;
const long interval = 2000; // Kirim status berkala ke server tiap 2 detik

// ISR Sensor SW-420
void IRAM_ATTR ISR_Vibration() {
  vibrationDetected = true;
}

void setup() {
  Serial.begin(115200);
  delay(3000);
  // 1. Inisialisasi I2C & LCD
  Wire.begin(LCD_SDA, LCD_SCL);
  lcd.init();
  lcd.backlight();

  Serial.println("\n========================================");
  Serial.println("        SMART SYSTEM ACCESS BOX IOT       ");
  Serial.println("==========================================");


  // 2. Inisialisasi SPI & RFID
  SPI.begin(RFID_SCK, RFID_MISO, RFID_MOSI, RFID_SS);
  rfid.PCD_Init();

  // 3. Konfigurasi GPIO
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_RED, OUTPUT);
  pinMode(LED_GREEN, OUTPUT);
  pinMode(VIB_PIN, INPUT_PULLUP);

  // Interrupt SW-420
  attachInterrupt(digitalPinToInterrupt(VIB_PIN), ISR_Vibration, RISING);

  // 4. Inisialisasi Servo
  lockServo.attach(SERVO_PIN);
  lockDoor();
  Serial.println("[INFO] Servo Initialized. Status: LOCKED.");

  // 5. Koneksi WiFi
  WiFi.begin(ssid, password);
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Menghubungkan WiFi");
  Serial.print("Menghubungkan ke WiFi: ");
  Serial.println(ssid);
  
  int timeout = 0;
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
    timeout++;
    if (timeout > 40) {
      Serial.println("\nGagal terhubung ke WiFi!");
      break;
    }
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[SUCCESS] WiFi Terhubung!");
    Serial.print("[INFO] IP Address ESP32: ");
    Serial.println(WiFi.localIP());
  }

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Smart Access Box");
  lcd.setCursor(0, 1);
  lcd.print("System Ready");
  delay(2000);
  displayIdle();
  
  Serial.println("----------------------------------------");
  Serial.println("   SISTEM SIAP DIGUNAKAN (READY)        ");
  Serial.println("----------------------------------------\n");
}

void loop() {
  // Cek Getaran Paksa / Tamper (Aktif saat TERKUNCI)
  if (vibrationDetected && isLocked) {
    Serial.println("\n[ALERT] GETARAN PAKSA TERDETEKSI!");
    triggerTamperAlarm();
    sendAlertToServer("Getaran Mencurigakan!", "Terdeteksi guncangan fisik paksa pada bodi brankas.");
    vibrationDetected = false;
  } else {
    vibrationDetected = false;
  }

  // Cek Status Pintu dengan HC-SR04 (Tertutup kurang lebih di 20 cm)
  String statusPintu = cekStatusPintu();

  // Auto-Lock 10 detik setelah pintu terbuka sah
  if (!isLocked && millis() - lockTimer >= 10000) {
    Serial.println("[SYSTEM] Waktu habis. Mengunci kembali pintu...");
    lockDoor();
    displayIdle();
  }

  // Pindai RFID
  if (rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {
    String tagUID = "";
    for (byte i = 0; i < rfid.uid.size; i++) {
      tagUID += String(rfid.uid.uidByte[i] < 0x10 ? "0" : "");
      tagUID += String(rfid.uid.uidByte[i], HEX);
      if (i < rfid.uid.size - 1) tagUID += " ";
    }
    tagUID.toUpperCase();

    Serial.println("\n [EVENT] RFID TERDETEKSI ");
    Serial.print("[RFID] Scanned UID: ");
    Serial.println(tagUID);

    if (tagUID == MASTER_UID) {
      Serial.println(" -> [STATUS: TERDAFTAR / AKSES DITERIMA]");
      unlockDoor();
      sendAccessLogToServer("3969EE1F");
    } else {
      Serial.println(" -> [STATUS: TIDAK TERDAFTAR / AKSES DITOLAK]");
      accessDenied();
    }
    Serial.println("--------------------------------");

    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();
  }

  // Deteksi Input PIN dari Keypad 4x4
  char key = keypad.getKey();
  if (key) {
    if (key == '#') { // Tombol Kirim/Enter PIN
      if (inputPin.length() > 0) {
        Serial.println("\n [EVENT] PIN DIKIRIM ");
        Serial.print("PIN dimasukkan: ");
        Serial.println(inputPin);
        
        if (inputPin == "1111") { // PIN Default Lokal
          Serial.println("PIN Default Benar - Akses Diterima!");
          unlockDoor();
        } else {
          Serial.println("Mengecek PIN ke Server Database PHP...");
          verifikasiPinServer(inputPin); // Cek PIN lain di database
        }
        
        inputPin = ""; // Reset input
        Serial.println("---------------------------");
      }
    } else if (key == '*') { // Tombol Hapus
      inputPin = "";
      Serial.println("[KEYPAD] PIN dibersihkan.");
      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print("PIN Reset");
      delay(1000);
      displayIdle();
    } else {
      inputPin += key;
      tone(BUZZER_PIN, 1500, 50);
      Serial.print("[KEYPAD] Tombol ditekan: ");
      Serial.println(key);
      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print("Input PIN:");
      lcd.setCursor(0, 1);
      lcd.print(inputPin); 
    }
  }

  // Kirim Status Berkala ke Server  (Heartbeat setiap 2 detik)
  unsigned long currentMillis = millis();
  if (currentMillis - previousMillis >= interval) {
    previousMillis = currentMillis;
    sendStatusToServer(statusPintu);
  }
}

// --- Fungsi Pendukung Sensor Jarak ---

String cekStatusPintu() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  
  long duration = pulseIn(ECHO_PIN, HIGH, 30000); // Timeout 30ms
  int distance = duration * 0.034 / 2;
  
  // Tertutup di sekitar 20 cm 
  if (distance >= 15 && distance <= 25) {
    return "tertutup";
  } else {
    return "terbuka";
  }
}

// Display LCD

void displayIdle() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Status: TERKUNCI");
  lcd.setCursor(0, 1);
  lcd.print("RFID / PIN (#)");
  digitalWrite(LED_RED, HIGH);
  digitalWrite(LED_GREEN, LOW);
}

void unlockDoor() {
  isLocked = false;
  lockTimer = millis();

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("AKSES DITERIMA ");
  lcd.setCursor(0, 1);
  lcd.print("Pintu Terbuka  ");

  digitalWrite(LED_RED, LOW);
  digitalWrite(LED_GREEN, HIGH);

  tone(BUZZER_PIN, 2000, 100);
  delay(150);
  tone(BUZZER_PIN, 2500, 100);

  lockServo.write(90); // Servo Buka
}

void lockDoor() {
  isLocked = true;
  lockServo.write(0); // Servo Kunci
  digitalWrite(LED_RED, HIGH);
  digitalWrite(LED_GREEN, LOW);
}

void accessDenied() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(" AKSES DITOLAK! ");
  lcd.setCursor(0, 1);
  lcd.print(" Salah PIN/RFID ");

  digitalWrite(LED_GREEN, LOW);

  for (int i = 0; i < 3; i++) {
    digitalWrite(LED_RED, HIGH);
    tone(BUZZER_PIN, 800, 150);
    delay(200);
    digitalWrite(LED_RED, LOW);
    delay(100);
  }

  displayIdle();
}

void triggerTamperAlarm() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(" ALARM DETEKSI! ");
  lcd.setCursor(0, 1);
  lcd.print("ADA GETARAN PAKSA");

  for (int i = 0; i < 6; i++) {
    digitalWrite(LED_RED, HIGH);
    digitalWrite(LED_GREEN, LOW);
    tone(BUZZER_PIN, 3000, 250);
    delay(250);
    digitalWrite(LED_RED, LOW);
    tone(BUZZER_PIN, 1500, 250);
    delay(250);
  }

  displayIdle();
}

// --- Fungsi Komunikasi HTTP & Server PHP ---

void verifikasiPinServer(String pin) {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverUrl + "access/verify");
    http.addHeader("Content-Type", "application/json");
    
    String payload = "{\"pin\":\"" + pin + "\"}";
    int httpResponseCode = http.POST(payload);
    
    if (httpResponseCode > 0) {
      String response = http.getString();
      Serial.print("[SERVER RESPONSE] ");
      Serial.println(response);
      
      if (response.indexOf("\"akses\":true") > 0) {
        Serial.println("PIN Server Benar - Akses Diterima!");
        unlockDoor();
      } else {
        Serial.println("PIN Salah - Akses Ditolak!");
        accessDenied();
      }
    } else {
      Serial.print("[ERROR] HTTP Error Code: ");
      Serial.println(httpResponseCode);
      accessDenied();
    }
    http.end();
  }
}

void sendStatusToServer(String statusPintu) {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverUrl + "device/status");
    http.addHeader("Content-Type", "application/json");
    
    String statusKunciStr = isLocked ? "terkunci" : "terbuka";
    String payload = "{\"status_pintu\":\"" + statusPintu + "\",\"status_kunci\":\"" + statusKunciStr + "\",\"status_getaran\":0}";
    
    http.POST(payload);
    http.end();
  }
}

void sendAccessLogToServer(String uid) {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverUrl + "access/verify");
    http.addHeader("Content-Type", "application/json");
    
    String payload = "{\"rfid_uid\":\"" + uid + "\"}";
    http.POST(payload);
    http.end();
  }
}

void sendAlertToServer(String jenis, String deskripsi) {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverUrl + "security/alerts");
    http.addHeader("Content-Type", "application/json");
    
    String payload = "{\"jenis_alert\":\"" + jenis + "\",\"deskripsi\":\"" + deskripsi + "\"}";
    http.POST(payload);
    http.end();
  }
}