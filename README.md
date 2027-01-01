<div align="center">
  <a href="https://emushaf.net">
    <img src="design/logo/marks/lapis-altin.svg" width="128" alt="eMushaf.net logosu">
  </a>
  <h1>eMushaf.net</h1>
</div>
<a href="https://emushaf.net">
 <img alt="Website" src="https://img.shields.io/website?url=https%3A%2F%2Femushaf.net&up_message=%C3%87evrimi%C3%A7i&down_message=%C3%87evrimd%C4%B1%C5%9F%C4%B1&label=emushaf.net&cacheSeconds=60">
</a>

## Proje hakkında

eMushaf.net, 2011 yılından itibaren, Kur'an-ı Kerim'i dijital ortamda kolaylıkla okuma imkanı sunan bir web uygulamasıdır. 

## Sayfa numaraları

Sayfalar Hayrat Neşriyat baskısını izler: Fâtiha 0. sayfadır, Bakara 1. sayfada başlar. Medine baskısını kullanan uygulamalar yaklaşık 583. sayfaya kadar bir sayfa ileridedir (buradaki 130, orada 131), sonra iki baskının sayfa düzeni ayrılır ve ikisi de 604'te biter. Bu yüzden numaralara sabit bir sayı eklenmemelidir. Her sayfanın ilk ayeti `data/page-map.ts` dosyasındadır; değişiklikten sonra `pnpm verify` çalıştırın (Node 22.18 veya üstü gerekir).

## Lisans ve telif hakkı

Bu proje [MIT](https://choosealicense.com/licenses/mit/) lisansı ile lisanslanmıştır. Projede kullanılan Kur'an-ı Kerim metni Hattat Ahmet Hüsrev Altınbaşak tarafından yazılmış olup, telif hakkı [Hayrat Neşriyat](https://www.hayrat.com.tr/) firmasına aittir. Gerekli izinler alınmıştır. Lütfen bu içeriği başka bir projede kullanmadan önce telif hakkı sahibinden izin alınız.

## Geliştirme ve katkıda bulunma

> Bu proje büyük ölçüde büyük dil modelleri kullanılarak oluşturulmuştur.

Projenin önceliği, kullanıcıların herhangi bir cihazdan, Kur'an-ı Kerim'i kolaylıkla ve herhangi bir rahatsızlık duymadan okuyabilmesidir. Lütfen herhangi bir katkıda bulunmadan önce bu hususu göz önünde bulundurunuz. 

<div align="center">
    <a href="https://furkantektas.com">❤️ Muhabbetle yapılmıştır</a>
</div>

## Search engines and link previews

Titles, descriptions, canonical addresses and share images all go through `lib/seo.ts`; `app/sitemap.ts` lists the pages.

- `pnpm verify:seo` reads the built site like a crawler would and fails on duplicate titles, wrong canonicals, missing images, broken links and pages nothing links to. Run it after `pnpm build`.
- `uv run scripts/sura-font.py surah-name-v4.woff2` cuts the calligraphic sura names (QUL, CC BY 4.0) into the files in `app/fonts`. Only needed when the font or the home page's sura list changes.
- `node design/logo/build.mjs` redraws the logo in every colour and the icons in `public`. The star is drawn in `design/logo/star.mjs`, its colours are in `design/logo/colours.json`.
- `node scripts/share-images.mjs` redraws the previews in `public/paylas`. Run it after changing a sura's name, its page numbers or the logo. It needs Google Chrome.
