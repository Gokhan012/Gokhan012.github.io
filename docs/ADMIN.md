# Yerel Yönetim Paneli (ADMIN)

Bu panel yalnızca bu bilgisayarda çalışır (`127.0.0.1`). Sitenin canlı sürümüne hiç eklenmez.

## 1. Başlatma

Proje klasöründe şu komutu çalıştır:

```sh
npm run admin
```

Komut, tarayıcıda paneli tek kullanımlık güvenlik anahtarıyla açar. Paneli kapatmak için terminalde `Ctrl + C` tuşlarına bas.

## 2. İçerik ve dosya düzenleme

- **Sol menü:** Profil, Projeler, Deneyim ve eğitim, Yetenekler, Bölümler, Telefon ekranı, Laptop ekranı, Sahne etiketleri, Diğer yazılar, Dosyalar, Taslaklar ve Geçmiş.
- **Arama:** Üstteki arama kutusu tüm Türkçe ve İngilizce metinlerde arama yapar; sonuca tıklayınca ilgili bölüme gider.
- **İki dil yan yana:** Her metin alanı Türkçe ve İngilizce yan yana görünür. Bir dil boş bırakılırsa **“İngilizcesi eksik”** veya **“Türkçesi eksik”** uyarısı çıkar; eksik sayısı sol menüde de gösterilir.
- **Listeler:** Kayıt ekleyebilir, onay verip silebilir (silinen kayıt “Geri al” ile hemen geri getirilebilir), **↑ / ↓** düğmeleriyle, sürükleyip bırakarak veya klavyede `Alt + Yukarı/Aşağı` ile sıralayabilirsin.
- **Görünürlük ve taslaklar:** Bu depo herkese açıktır. **“Sitede göster”** kapatıldığında kayıt sitede görünmez ama JSON dosyasında okunabilir. Henüz paylaşmak istemediğin projeleri **Taslaklar** bölümünde tut (`admin/drafts/`, git tarafından izlenmez); hazır olunca **“Siteye ekle”** düğmesiyle genel veriye taşı.
- **Dosya yükleme:** Görsel, video veya PDF dosyasını sürükleyip bırakabilir ya da seçebilirsin. Görseller otomatik olarak WebP’ye çevrilir, en fazla 2000 px olarak ölçeklenir ve EXIF/konum bilgileri silinir. **PDF** yüklemeden önce dosyanın içindeki telefon, adres gibi bilgilerin herkese açık olacağını onaylaman gerekir; PDF ve video meta verileri otomatik silinmez.
- **Canlı önizleme:** Sağdaki önizlemede **Telefon / Masaüstü**, **TR / EN** ve **Gündüz / Gece** arasında geçiş yaparak değişiklikleri kaydetmeden görebilirsin.

## 3. Kaydetme, gönderme ve geçmiş

1. **Kaydet:** Değişiklikleri `src/content/data/` dosyalarına yazar. Kaydedilmemiş değişiklik varsa alanlarda, menüde ve üst çubukta işaretlenir; sayfadan ayrılırken uyarı çıkar.
2. **Gönder:** Son gönderimden bu yana değişen yerleri okunur biçimde listeler; onay verdiğinde doğrulama, derleme (build), commit ve `develop` dalına gönderim (push) adımlarını sırayla çalıştırır.
3. **Yayına al:** Görev 1.8 tamamlanana kadar kapalıdır; değişiklikler `develop` dalına gider.
4. **Geçmiş:** Daha önceki içerik kayıtlarından birini seçip **“Bu sürüme dön”** diyerek yeni bir kayıt olarak geri getirebilirsin.
