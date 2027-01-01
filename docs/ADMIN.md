# Yönetim paneli

Panel yalnızca bu bilgisayarda çalışır. Yayındaki sitenin içinde panelden hiçbir şey yoktur.

## Başlat

Proje klasöründe:

```sh
npm run admin
```

Panel tarayıcıda açılır. Adresin sonundaki anahtar her açılışta yenidir, kimseyle paylaşma. Kapatmak için terminalde `Ctrl + C`. Sekmeyi kapattıysan terminalde yazan adresi yeniden aç.

## Değiştir

- **Solda** bölümler var: Profil, Projeler, Deneyim ve eğitim, Yetenekler, Bölümler, telefon ve laptop ekranı, sahne etiketleri, diğer yazılar, dosyalar, taslaklar, geçmiş. **Üstteki arama** her yazıyı bulur ve alanına götürür.
- **Türkçe ve İngilizce yan yanadır.** Biri boşsa “eksik” işareti çıkar. Kaydedebilirsin, ama eksik varken gönderemezsin.
- **Sağda sitenin gerçeği** görünür: telefon ya da masaüstü, TR ya da EN, gündüz ya da gece. Kaydetmeden önce de günceldir. Hatalı bir alan varsa önizleme o alan düzelince yenilenir.
- **Listelerde** ekle, sil (hemen ardından “Geri al” var) ve sırala: düğmelerle, sürükleyerek ya da `Alt + ↑ / ↓` ile.
- **Bir projeyi silersen** hızlı bakıştan, yeteneklerden ve laptop slaytlarından da çıkar. Yeni projeyi bu listelere **Bölümler** ve **Yetenekler** sayfasından eklersin. Laptop slaytı yalnızca ilk sekiz projede olabilir.
- **Dosyalar:** alanın üstüne sürükle ya da “Yeni yükle”. Görseller küçültülür, WebP olur ve konum dahil bütün gizli bilgileri silinir. **PDF ve video olduğu gibi kalır:** içlerindeki telefon, adres ya da konum herkese açık olur.

### Gizlemek saklamak değildir

Bu depo herkese açık. “Sitede göster” kapalı olan kayıt sitede görünmez, ama dosyada herkes okuyabilir. Hazır olmayanı **Taslaklar**’da tut: taslaklar ve dosyaları yalnızca bu bilgisayarda durur (`admin/drafts/`), yedeği de yoktur. **“Siteye ekle”** dediğinde herkese açık veriye taşınır.

## Kaydet ve gönder

1. **Kaydet**, dosyalara yazar. Kimse görmez.
2. **Gönder**, önce nelerin değiştiğini gösterir. Onaylarsan içeriği denetler, siteyi derler, yalnızca içerik ve medya dosyalarını kaydeder ve GitHub’daki `develop` dalına yollar. Uzun testler orada çalışır. Bunun için bilgisayardaki klasör `develop` dalında olmalı.
3. **Yayına al** şimdilik kapalı. Yayındaki siteyi panel değiştirmez.
4. **Geçmiş:** eski bir sürümün yanındaki “Bu sürüme dön”, onu yeni bir kayıt olarak geri getirir. Arada hiçbir şey kaybolmaz; yaymak için yine “Gönder”.
