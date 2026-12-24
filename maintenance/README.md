# 3D mağazada ürün güncellemesi

İkas'taki ürün bilgileri değiştiğinde 3D mağazayı yeniden derlemek gerekmez. Site üzerindeki `loader.js`, vitrinin etkin satış kanalını ve fiyat listesini kullanarak mevcut raflardaki ürünleri kimlikleriyle ister. Vitrin sorgusu en fazla 100 ürünlük gruplar halinde yapılır. Ürün kartına yalnızca görüntüleme ve satış için gereken alanlar iletilir. Yönetim API anahtarı kullanılmaz.

Ürünler mağaza açılışında, sekmeye geri dönüldüğünde ve açık sekmede dakikada bir kontrol edilir. Son kontrolün üzerinden 6 saniye geçmişse ürün detayı açılışında da o ürün tekrar okunur. Stok ve fiyat sepete eklemeden hemen önce doğrulanır. Fiyat değiştiyse müşteri güncel tutarı görüp ekleme işlemini yeniden başlatabilir.

- Ana fotoğraf ve galeri ikas'taki seçili ürün seçeneğine aittir. Arama, stüdyo ve sepet güncel küçük resimleri gösterir.
- Bu vitrinde stok miktarı 10 ile sınırlandığından 10 ve üzeri için **10+** gösterilir.
- Vitrin listesinden kaldırılan bir ürün yeni sorgudan sonra görünmez. Yeni bir ürün kimliğinin 3D rafa yerleştirilmesi ve özel 360° ambalaj modelinin hazırlanması ayrıca yapılır.
- Vitrin geçici olarak yanıt vermezse eski fiyatlarla alışverişe izin verilmez. Uygulama 12 saniye sonra tekrar dener.
- Canlı giriş adresi [EMA Tedarik 3D mağaza](https://ematedarik.com.tr/#3d-magaza) bağlantısıdır.

## Bakım

Yayımlanmış önceki sahne dosyası `assets/index-B-uLMVkz.js` geometri ve raf yerleşimi için kaynak olarak korunur. `maintenance/build-live.mjs`, bu dosyanın 182 ürünlü sürümünü denetler ve kaydedilmiş eski satış verilerini çıkartarak `assets/ema-scene-v2.js` dosyasını oluşturur. Canlı veriyle birleştirme, ekran yenileme ve galeri kodu `assets/ema-live-v2.mjs` içindedir. Yapı değişmişse derleme betiği beklenmedik bir kaynağa yazmadan durur.

Depo kökünde Node.js ile derlemeyi ve örnek veriler kullanan testleri çalıştırın.

```sh
node maintenance/build-live.mjs
node --check assets/ema-scene-v2.js
node --check loader.js
node --test maintenance/catalog.test.mjs
```

Kurulum sonrasında ürün araması, ürün kartı, birden çok fotoğraf, tükenen ürün ve mobil görünümü ana site üzerinden kontrol edin. Ziyaretçi bilgilerini veya özel yönetim yapılandırmasını bu herkese açık depoya eklemeyin.
