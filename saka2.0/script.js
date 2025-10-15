// script.js - Sistem Kilitlenme Simülasyonu v3.1 (Hata Ayıklanmış Son Versiyon)

// ------------------------------------
// 1. DOM ELEMENTLERİ TANIMLAMA
// ------------------------------------

const DOM = {
    // Ana Elementler
    anaKonteyner: document.getElementById('ana-konteyner'),
    glitchOverlay: document.getElementById('glitch-overlay'),
    baslangic: document.getElementById('baslangic-ekrani'),
    tarama: document.getElementById('taramamodulu'),
    kurtarma: document.getElementById('kurtarma-modulu'),
    
    // Genel
    durumCubugu: document.getElementById('sistem-durumu'),
    gecenSure: document.getElementById('gecen-sure'),
    yenidenBaslatButonu: document.getElementById('yeniden-baslat-butonu'), 

    // Tarama Modülü Elementleri
    taramaFaz: document.getElementById('tarama-faz'),
    taramaBar: document.getElementById('tarama-bar'),
    taramaMesaj: document.getElementById('tarama-mesaj'),
    dosyaSayisi: document.getElementById('dosya-sayisi'),
    hataSayisi: document.getElementById('hata-sayisi'),
    kurtarmaButonAlani: document.getElementById('kurtarma-butonu-alani'),

    // Kurtarma Modülü Elementleri
    kurtarmaFaz: document.getElementById('kurtarma-faz'),
    kurtarmaBar: document.getElementById('kurtarma-bar'),
    kurtarmaMesaj: document.getElementById('kurtarma-mesaj'),
    nihaiHataKutusu: document.getElementById('nihai-hata-kutusu'),

    // Glitch Başlıkları (data-text attribute'unun ayarlanması için)
    baslangicBaslik: document.querySelector('#baslangic-ekrani h1'),
    kurtarmaBaslik: document.querySelector('#kurtarma-modulu h2'),
    nihaiBaslik: document.querySelector('#nihai-hata-kutusu h3'),
};

// **KRİTİK DÜZELTME:** Başlıkların data-text attribute'unu atamadan önce kontrol ediyoruz.
if (DOM.baslangicBaslik) DOM.baslangicBaslik.setAttribute('data-text', DOM.baslangicBaslik.textContent);
if (DOM.kurtarmaBaslik) DOM.kurtarmaBaslik.setAttribute('data-text', DOM.kurtarmaBaslik.textContent);
if (DOM.nihaiBaslik) DOM.nihaiBaslik.setAttribute('data-text', DOM.nihaiBaslik.textContent);


// ------------------------------------
// 2. GLOBAL DEĞİŞKENLER VE AŞAMA TANIMLARI
// ------------------------------------

let anaInterval = null;
let zamanlayiciInterval = null;
let flashTimer = null; 
let saniye = 0;
let ilerleme = 0;
let dosyaSayar = 0;
let hataSayar = 0;
let mevcutAsamaIndex = 0;

const taramaAsamalari = [
    { faz: "Sistem Çekirdeği Doğrulaması", total: 20, mesajlar: ["Kernel hash'leri kontrol ediliyor...", "Çekirdek modülleri yükleniyor...", "Önbellek bütünlüğü test ediliyor..."] },
    { faz: "Kritik Dosya Taraması", total: 50, mesajlar: ["WIN32.dll yedeği hasarlı...", "Kayıt defteri taranıyor...", "Sistem yolları doğrulandı..."] },
    { faz: "Ağ ve Güvenlik Protokolleri", total: 85, mesajlar: ["Güvenlik duvarı kuralları inceleniyor...", "Gelen/Giden port aktivitesi şüpheli...", "Yabancı IP adresi tespiti bekleniyor..."] },
    { faz: "Analiz Sonuçları Derleniyor", total: 100, mesajlar: ["Raporlama tamamlanıyor...", "Kritik hata protokolü aktif..."] }
];

const kurtarmaAsamalari = [
    { faz: "Kritik Dosya Onarımı Başlatılıyor", mesajlar: ["Yedek disk aranıyor...", "Onarım motoru başlatılıyor..."] },
    { faz: "Hata Kodu 0x000000F7 Giderilmesi", mesajlar: ["Sistem belleği yeniden adresleniyor...", "Kritik dosyalara erişim reddedildi..."] },
    { faz: "Sistem Bütünlüğü Kontrolü", mesajlar: ["Çekirdek bileşenleri kontrol ediliyor...", "Kurtarma döngüsü başarısız..."] },
    { faz: "Sonuç: Geri Dönüşümsüz Hata", mesajlar: ["Kurtarma motoru durduruldu.", "Nihai hata protokolü tetikleniyor..."] }
];


// ------------------------------------
// 3. GENEL & YARDIMCI FONKSİYONLAR
// ------------------------------------

function tamEkranDurumu(acik) {
    const element = document.documentElement;
    if (acik) {
        if (element.requestFullscreen) {
            element.requestFullscreen();
        } else if (element.webkitRequestFullscreen) {
            element.webkitRequestFullscreen();
        }
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        }
    }
}

function zamanlayiciBaslat() {
    saniye = 0;
    zamanlayiciInterval = setInterval(() => {
        saniye++;
        const dakika = String(Math.floor(saniye / 60)).padStart(2, '0');
        const s = String(saniye % 60).padStart(2, '0');
        DOM.gecenSure.textContent = `${dakika}:${s}`;
    }, 1000);
}

function ekranDegistir(aktifEkran) {
    [DOM.baslangic, DOM.tarama, DOM.kurtarma].forEach(ekran => {
        ekran.classList.remove('aktif');
    });
    aktifEkran.classList.add('aktif');
}

function glitchToggle(aktif) {
    const basliklar = [DOM.baslangicBaslik, DOM.kurtarmaBaslik, DOM.nihaiBaslik];
    
    basliklar.forEach(baslik => {
        if (baslik) { // Elementin varlığını kontrol et
            if (aktif) {
                baslik.classList.add('glitch-red', 'glitch-blue');
            } else {
                baslik.classList.remove('glitch-red', 'glitch-blue');
            }
        }
    });
}


// ------------------------------------
// 4. AŞAMA 1: TARAMA
// ------------------------------------

function baslatTamEkran() {
    // Sadece tarama başladığında full-screen modunu tetikliyoruz.
    tamEkranDurumu(true);
    if (DOM.yenidenBaslatButonu) DOM.yenidenBaslatButonu.classList.remove('gizli');

    ekranDegistir(DOM.tarama);
    if (DOM.durumCubugu) {
        DOM.durumCubugu.textContent = 'Analiz Başladı';
        DOM.durumCubugu.style.color = '#ffcc00';
    }

    // Başlangıç değerlerini sıfırla
    ilerleme = 0;
    dosyaSayar = 0;
    hataSayar = 0;
    mevcutAsamaIndex = 0;
    if (DOM.taramaBar) DOM.taramaBar.style.width = '0%';
    if (DOM.hataSayisi) DOM.hataSayisi.textContent = '0';
    if (DOM.kurtarmaButonAlani) DOM.kurtarmaButonAlani.classList.add('gizli');
    if (DOM.taramaBar) DOM.taramaBar.style.backgroundColor = '#03A9F4';
    if (DOM.anaKonteyner) DOM.anaKonteyner.classList.remove('glitch-active');
    glitchToggle(false);

    taramaDongusu();
    zamanlayiciBaslat();
}

function taramaDongusu() {
    anaInterval = setInterval(() => {
        const hedefIlerleme = taramaAsamalari[mevcutAsamaIndex].total;
        
        if (ilerleme < hedefIlerleme) {
            ilerleme += Math.random() * 2 + 0.5;
            if (ilerleme > hedefIlerleme) ilerleme = hedefIlerleme;

            if (DOM.taramaBar) DOM.taramaBar.style.width = ilerleme + '%';
            dosyaSayar += Math.floor(Math.random() * 25) + 5;
            if (DOM.dosyaSayisi) DOM.dosyaSayisi.textContent = dosyaSayar;
            
            // Hata Sayacını Artır
            if (mevcutAsamaIndex >= 2 && Math.random() < 0.25) { 
                hataSayar++;
                if (DOM.hataSayisi) DOM.hataSayisi.textContent = hataSayar;
                if (DOM.taramaBar && hataSayar >= 5) DOM.taramaBar.style.backgroundColor = 'red';
            }

            // Mesaj Güncelle
            const asama = taramaAsamalari[mevcutAsamaIndex];
            if (DOM.taramaFaz) DOM.taramaFaz.textContent = asama.faz;
            if (Math.random() < 0.1 && DOM.taramaMesaj) {
                const randMsg = asama.mesajlar[Math.floor(Math.random() * asama.mesajlar.length)];
                DOM.taramaMesaj.textContent = randMsg;
            }
        
            // Glitch Efekti Başlat
            if (ilerleme >= 80) {
                if (DOM.anaKonteyner) DOM.anaKonteyner.classList.add('glitch-active');
                glitchToggle(true);
            }

        } else if (mevcutAsamaIndex < taramaAsamalari.length - 1) {
            mevcutAsamaIndex++;
        } else {
            // Tarama Tamamlandı
            clearInterval(anaInterval);
            if (DOM.anaKonteyner) DOM.anaKonteyner.classList.remove('glitch-active');
            glitchToggle(false); 
            taramaTamamlandi();
        }

    }, 150);
}

function taramaTamamlandi() {
    if (DOM.durumCubugu) {
        DOM.durumCubugu.textContent = 'Kritik Hata Tespit Edildi';
        DOM.durumCubugu.style.color = '#FF5252';
    }
    if (DOM.taramaFaz) DOM.taramaFaz.textContent = 'ANALİZ TAMAMLANDI';
    if (DOM.taramaMesaj) DOM.taramaMesaj.textContent = `Toplam ${hataSayar} kritik dosya hatası bulundu. Zorla kurtarma gereklidir.`;
    if (DOM.kurtarmaButonAlani) DOM.kurtarmaButonAlani.classList.remove('gizli');
}

// ------------------------------------
// 5. AŞAMA 2 & 3: KURTARMA GİRİŞİMİ
// ------------------------------------

function baslatKurtarma() {
    clearInterval(zamanlayiciInterval);
    ekranDegistir(DOM.kurtarma);
    if (DOM.durumCubugu) {
        DOM.durumCubugu.textContent = 'Kritik Kurtarma Girişimi';
        DOM.durumCubugu.style.color = '#03A9F4';
    }
    
    if (DOM.nihaiHataKutusu) DOM.nihaiHataKutusu.classList.add('gizli');

    // Kurtarma Döngüsünü Başlat
    mevcutAsamaIndex = 0;
    let kurtarmaIlerleme = 0;
    if (DOM.kurtarmaBar) {
        DOM.kurtarmaBar.style.width = '0%';
        DOM.kurtarmaBar.style.backgroundColor = '#03A9F4';
    }
    
    // Stres Artırıcı Flash Timer Başlat
    if (DOM.anaKonteyner) DOM.anaKonteyner.classList.add('glitch-active');
    glitchToggle(true);

    flashTimer = setInterval(() => {
        // Rastgele siyah flash
        if (Math.random() < 0.25 && DOM.glitchOverlay) { 
            DOM.glitchOverlay.classList.add('flash-black');
            setTimeout(() => {
                DOM.glitchOverlay.classList.remove('flash-black');
            }, 100);
        }
    }, 300); 

    anaInterval = setInterval(() => {
        kurtarmaIlerleme += 2;
        if (kurtarmaIlerleme > 100) kurtarmaIlerleme = 100;
        
        if (DOM.kurtarmaBar) DOM.kurtarmaBar.style.width = kurtarmaIlerleme + '%';
        
        // Aşama Geçişleri ve Renk Değişimi
        if (kurtarmaIlerleme < 25) {
            mevcutAsamaIndex = 0;
        } else if (kurtarmaIlerleme < 60) {
            mevcutAsamaIndex = 1;
            if (DOM.kurtarmaBar) DOM.kurtarmaBar.style.backgroundColor = '#ffcc4d'; // Sarı
        } else if (kurtarmaIlerleme < 95) {
            mevcutAsamaIndex = 2;
            if (DOM.kurtarmaBar) DOM.kurtarmaBar.style.backgroundColor = '#FF5252'; // Kırmızı
        } else if (kurtarmaIlerleme === 100) {
            mevcutAsamaIndex = 3;
            clearInterval(anaInterval);
            clearInterval(flashTimer);
            if (DOM.anaKonteyner) DOM.anaKonteyner.classList.remove('glitch-active');
            kurtarmaBasarisiz();
        }
        
        // Mesaj Güncelle
        const asama = kurtarmaAsamalari[mevcutAsamaIndex];
        if (DOM.kurtarmaFaz) DOM.kurtarmaFaz.textContent = asama.faz;
        if (Math.random() < 0.2 && DOM.kurtarmaMesaj) {
            const randMsg = asama.mesajlar[Math.floor(Math.random() * asama.mesajlar.length)];
            DOM.kurtarmaMesaj.textContent = randMsg;
        }
    }, 400);
}

function kurtarmaBasarisiz() {
    if (DOM.durumCubugu) {
        DOM.durumCubugu.textContent = 'KİLİTLENDİ';
        DOM.durumCubugu.style.color = 'red';
    }
    if (DOM.kurtarmaFaz) DOM.kurtarmaFaz.textContent = 'HATA: Geri Dönüşümsüz Durum';
    if (DOM.kurtarmaMesaj) DOM.kurtarmaMesaj.textContent = 'Tüm kurtarma girişimleri başarısız oldu. Sistem kalıcı olarak kilitlendi. Lütfen kilit kodunu kaldırın.';
    
    // Nihai hata kutusunu göster
    setTimeout(() => {
        if (DOM.nihaiHataKutusu) DOM.nihaiHataKutusu.classList.remove('gizli');
    }, 1500);
}


// ------------------------------------
// 6. SONLANDIRMA VE SIFIRLAMA
// ------------------------------------

function yenidenBaslatmaIstegi() {
    if (confirm("Sistem kurtarma süreci devam ederken zorla yeniden başlatma veri kaybına neden olabilir. Emin misiniz?")) {
        alert("Sistem yeniden başlatılıyor... (Simülasyon sıfırlanıyor)");
        kapatVeSifirla(); 
    }
}

function kapatVeSifirla() {
    // Tüm döngüleri durdur
    if (anaInterval) clearInterval(anaInterval);
    if (zamanlayiciInterval) clearInterval(zamanlayiciInterval);
    if (flashTimer) clearInterval(flashTimer);
    
    // Ekran efektlerini temizle
    if (DOM.anaKonteyner) DOM.anaKonteyner.classList.remove('glitch-active');
    if (DOM.glitchOverlay) DOM.glitchOverlay.classList.remove('flash-black');
    glitchToggle(false);
    
    // Tam ekrandan çıkış
    tamEkranDurumu(false);
    if (DOM.yenidenBaslatButonu) DOM.yenidenBaslatButonu.classList.add('gizli');

    // Ekranı başlangıca sıfırla
    ekranDegistir(DOM.baslangic);
    if (DOM.durumCubugu) {
        DOM.durumCubugu.textContent = 'İşletimsel';
        DOM.durumCubugu.style.color = '#4CAF50'; 
    }
    if (DOM.kurtarmaBar) DOM.kurtarmaBar.style.width = '0%';
    if (DOM.taramaBar) {
        DOM.taramaBar.style.width = '0%';
        DOM.taramaBar.style.backgroundColor = '#03A9F4';
    }
    if (DOM.gecenSure) DOM.gecenSure.textContent = '00:00';

    if (DOM.dosyaSayisi) DOM.dosyaSayisi.textContent = '0';
    if (DOM.hataSayisi) DOM.hataSayisi.textContent = '0';
}