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
- **Arama:** Üstteki arama kutusu tüm Türkçe ve İngilizce metinlerde arama yapar; sonuca tıklayınca ilgili alana kaydırıp odaklanır.
- **İki dil yan yana:** Her metin alanı Türkçe ve İngilizce yan yana görünür. Bir dil boş bırakılırsa **“İngilizcesi eksik”** veya **“Türkçesi eksik”** uyarısı çıkar; eksik sayısı sol menüde de gösterilir. İsteğe bağlı alanlar iki dilde de boşsa eksik sayılmaz.
- **Listeler:** Kayıt ekleyebilir, onay verip silebilir (silinen kayıt “Geri al” ile sonradan başka düzenleme yapsan bile geri getirilebilir), **↑ / ↓** düğmeleriyle, sürükleyip bırakarak veya klavyede `Alt + Yukarı/Aşağı` ile sıralayabilirsin. Sabit bölümler yalnızca sıralanır ve açılıp kapatılır.
- **Görünürlük ve taslaklar:** Bu depo herkese açıktır. **“Sitede göster”** kapatıldığında kayıt sitede görünmez ama depo dosyalarında okunabilir. Henüz paylaşmak istemediğin proje, sertifika, deneyim veya yetenek kayıtlarını **Taslaklar** bölümünde tut (`admin/drafts/`, depoya eklenmez); değişiklikleri **“Taslağı kaydet”** ile kaydet, hazır olunca **“Siteye ekle”** düğmesiyle genel veriye taşı.
- **Dosya yükleme:** Fotoğraf, özgeçmiş, ekran görüntüsü, video ve sertifika alanlarının hepsinde doğrudan dosya seçici ve sürükle-bırak alanı vardır; ayrıca **Dosyalar** bölümünden tüm medyayı yönetebilirsin. Görseller otomatik olarak WebP’ye çevrilir, en fazla 2000 px olarak ölçeklenir ve EXIF/konum bilgileri silinir. **PDF** yüklemeden önce dosyanın içindeki telefon, adres gibi bilgilerin herkese açık olacağını onaylaman gerekir; PDF ve video meta verileri otomatik silinmez.
- **Canlı önizleme:** Sağdaki önizlemede **Telefon / Masaüstü**, **TR / EN** ve **Gündüz / Gece** arasında geçiş yaparak değişiklikleri kaydetmeden görebilirsin.

## 3. Kaydetme, gönderme ve geçmiş

1. **Kaydet:** Değişiklikleri yerel içerik dosyalarına yazar. Kaydedilmemiş değişiklik varsa alanlarda, menüde ve üst çubukta işaretlenir; sayfadan ayrılırken uyarı çıkar. Dosya dışarıdan değişmişse **“Güncel halini al, yazdıklarımı koru”** seçeneğiyle çakışmayan düzenlemelerini koruyarak güncel sürümle birleştirebilirsin.
2. **Gönder:** Son gönderimden bu yana değişen yerleri okunur biçimde listeler; onay verdiğinde doğrulama, derleme, kaydetme ve test dalına gönderme adımlarını sırayla çalıştırır.
3. **Yayına al:** Canlı yayın bağlantısı açılana kadar kapalıdır; değişiklikler şimdilik yalnızca test ortamına gider.
4. **Geçmiş:** Daha önceki içerik kayıtlarından birini seçip **“Bu sürüme dön”** diyerek yeni bir kayıt olarak geri getirebilirsin. Kaydedilmemiş değişikliğin varken **“Siteye ekle”** ve **“Bu sürüme dön”** düğmeleri kapalı kalır.
