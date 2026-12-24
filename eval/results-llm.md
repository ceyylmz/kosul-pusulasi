# Eval sonucu: LLM (gemini-3.5-flash-lite)

Bu dosyayı `npm run eval -- --llm` üretir. Elle düzenlemeyin.

| Metin | Yakalanan | Kaçırılan | Yanlış alarm | Kesinlik | Duyarlılık | Puan |
|---|--:|--:|--:|--:|--:|--:|
| Netflix Terms of Use | 5 | 4 | 1 | %83 | %56 | 77 |
| Signal Terms of Service | 4 | 0 | 0 | %100 | %100 | 46–59 |
| Bluesky Terms of Service | 8 | 6 | 0 | %100 | %57 | 79 |
| Pinterest Terms of Service | 9 | 7 | 0 | %100 | %56 | 79–82 |
| GitHub Terms of Service | 12 | 12 | 0 | %100 | %50 | 84–88 |
| Bluesky Privacy Policy | 11 | 8 | 1 | %92 | %58 | 36–46 |
| Substack Terms of Use † | 10 | 11 | 0 | %100 | %48 | 86 |
| DuckDuckGo Privacy Policy † | 0 | 1 | 2 | %0 | %0 | 0–36 |
| **Toplam** | 59 | 49 | 4 | %94 | %55 | |

| Ölçüm | Yakalanan | Kaçırılan | Yanlış alarm | Kesinlik | Duyarlılık |
|---|--:|--:|--:|--:|--:|
| **Ayrılmış metinler †** (kurallar bunları hiç görmedi) | 10 | 12 | 2 | %83 | %45 |
| Geliştirme metinleri (kurallar bunlara göre düzeltildi) | 49 | 37 | 2 | %96 | %57 |
| Hepsi, tüm bulgular | 59 | 49 | 4 | %94 | %55 |
| Hepsi, yalnız “doğrulandı” | 48 | 60 | 1 | %98 | %44 |
| Belge düzeyi (risk türü var mı?) | 42 | 2 | 1 | %98 | %95 |

| Risk türü | Yakalanan | Kaçırılan | Yanlış alarm | Kesinlik | Duyarlılık |
|---|--:|--:|--:|--:|--:|
| Otomatik yenileme | 1 | 0 | 0 | %100 | %100 |
| İade yok | 3 | 1 | 0 | %100 | %75 |
| Fiyat değişikliği | 3 | 0 | 0 | %100 | %100 |
| Tek taraflı değişiklik | 8 | 5 | 0 | %100 | %62 |
| Tahkim / toplu dava yasağı | 6 | 0 | 0 | %100 | %100 |
| Sorumluluk sınırı | 6 | 15 | 0 | %100 | %29 |
| Şirketi tazmin etme | 5 | 0 | 0 | %100 | %100 |
| Hesabı kapatma | 8 | 10 | 0 | %100 | %44 |
| İçerik lisansı | 4 | 8 | 0 | %100 | %33 |
| Verinin üçüncü taraflarla paylaşımı | 6 | 9 | 1 | %86 | %40 |
| Reklam ve izleme | 7 | 0 | 2 | %78 | %100 |
| Yapay zekâ eğitimi | 2 | 1 | 1 | %67 | %67 |

## Madde madde

### Netflix Terms of Use

**Yakalanan (5):** Otomatik yenileme (“subscription will continue until terminated”); İade yok (“payments are non-refundable”); Fiyat değişikliği (“We may change our subscription plans and the price”); Tek taraflı değişiklik (“change these Terms of Use (i)”); Hesabı kapatma (“We can terminate your account or place your account …”)

**Kaçırılan (4):** Hesabı kapatma (“We may terminate or restrict your use of our …”); Hesabı kapatma (“we may suspend your access to the service until”); Hesabı kapatma (“put your account on hold in the event”); Hesabı kapatma (“suspend or terminate access to any Interactive Feature”)

**Yanlış alarm (1):** Yapay zekâ eğitimi (“(ix) engage in any of the foregoing in connection …”)

### Signal Terms of Service

**Yakalanan (4):** Sorumluluk sınırı (“OUR AGGREGATE LIABILITY”); Hesabı kapatma (“suspend, or terminate your access to or use of …”); Tek taraflı değişiklik (“Signal may update the Terms”); Verinin üçüncü taraflarla paylaşımı (“transfer of your encrypted information”)

**Kaçırılan (0):** –

**Yanlış alarm (0):** –

### Bluesky Terms of Service

**Yakalanan (8):** Tahkim / toplu dava yasağı (“contain an agreement to resolve most disputes”); Tahkim / toplu dava yasağı (“through final and binding arbitration by AAA”); Tahkim / toplu dava yasağı (“ONLY IN YOUR OR ITS INDIVIDUAL CAPACITY”); İçerik lisansı (“you grant us a limited, worldwide”); Hesabı kapatma (“suspend, restrict, or terminate your Account”); Şirketi tazmin etme (“indemnify, defend, and hold harmless”); Sorumluluk sınırı (“total cumulative liability”); Tek taraflı değişiklik (“By continuing to use Bluesky Social after any update”)

**Kaçırılan (6):** Sorumluluk sınırı (“affiliates will not be liable for”); Sorumluluk sınırı (“liable for any loss, theft or fraudulent use”); Sorumluluk sınırı (“not liable for any content, functionality, or harm”); Sorumluluk sınırı (“not responsible or liable for any Content”); Sorumluluk sınırı (“All third-party claims are expressly excluded”); Tek taraflı değişiklik (“We may update these Terms periodically”)

**Yanlış alarm (0):** –

**Doğrulamada reddedilen model iddiası:** 1

### Pinterest Terms of Service

**Yakalanan (9):** Reklam ve izleme (“based on your onsite and offsite activity”); İçerik lisansı (“non-exclusive, royalty-free, transferable”); Hesabı kapatma (“suspend or terminate accounts of users”); Hesabı kapatma (“We may terminate or suspend your right”); Sorumluluk sınırı (“our aggregate liability for all claims”); Şirketi tazmin etme (“agree to indemnify and hold harmless Pinterest”); Tahkim / toplu dava yasağı (“binding, individual arbitration administered”); Tahkim / toplu dava yasağı (“each waive the right to a jury trial”); Tek taraflı değişiklik (“We may revise, add, or remove”)

**Kaçırılan (7):** İçerik lisansı (“We and our users may retain and continue to …”); Hesabı kapatma (“right to use Pinterest will terminate immediately”); Sorumluluk sınırı (“we have no liability arising from”); Sorumluluk sınırı (“assumes no liability for any User Content”); Sorumluluk sınırı (“We will have no liability for any change”); Sorumluluk sınırı (“we shall not be liable for any indirect”); Sorumluluk sınırı (“liability will be limited to foreseeable”)

**Yanlış alarm (0):** –

**Doğrulamada reddedilen model iddiası:** 1

### GitHub Terms of Service

**Yakalanan (12):** İçerik lisansı (“royalty-free, fully paid-up”); Yapay zekâ eğitimi (“You grant GitHub and our Affiliates the right to …”); Yapay zekâ eğitimi (“You also grant GitHub and its Affiliates a license”); Verinin üçüncü taraflarla paylaşımı (“to disclose the contents of your private repositories”); Fiyat değişikliği (“prices are subject to change”); İade yok (“basis respectively and is non-refundable”); Hesabı kapatma (“right to suspend or terminate your access”); Sorumluluk sınırı (“cannot and will not be liable for any loss …”); Sorumluluk sınırı (“we will not be liable to you or any …”); Şirketi tazmin etme (“You agree to indemnify us, defend us”); Şirketi tazmin etme (“Your indemnity obligations in Section Q”); Tek taraflı değişiklik (“at our sole discretion, to amend these Terms”)

**Kaçırılan (12):** İçerik lisansı (“You grant GitHub and our Affiliates the right to …”); İçerik lisansı (“nonexclusive, worldwide license”); İçerik lisansı (“you grant GitHub the rights we need”); İçerik lisansı (“You also grant GitHub and its Affiliates a license”); İçerik lisansı (“You grant us and other Users the licenses”); Yapay zekâ eğitimi (“we may use that Input to provide, develop, train”); İade yok (“Amounts payable under this Agreement are non-refundable”); Hesabı kapatma (“We will terminate the Accounts of”); Hesabı kapatma (“temporary or permanent suspension of your Account”); Hesabı kapatma (“If we learn of any User under the age …”); Sorumluluk sınırı (“Our liability is limited whether or not”); Tek taraflı değişiklik (“posting by GitHub of a revised version”)

**Yanlış alarm (0):** –

**Doğrulamada reddedilen model iddiası:** 1

### Bluesky Privacy Policy

**Yakalanan (11):** Tek taraflı değişiklik (“updates will be effective when we post”); Verinin üçüncü taraflarla paylaşımı (“our third-party service providers and vendors”); Verinin üçüncü taraflarla paylaşımı (“share Personal Data with our business partners”); Verinin üçüncü taraflarla paylaşımı (“may be processed as part of such a transaction”); Verinin üçüncü taraflarla paylaşımı (“disclose all of these categories”); Reklam ve izleme (“We and third parties that provide content”); Reklam ve izleme (“We use cookies and other Tracking Technologies”); Reklam ve izleme (“use third-party analytics providers”); Reklam ve izleme (“respond to or honor DNT signals”); Reklam ve izleme (“legitimate interests like direct marketing”); Reklam ve izleme (“personal information to provide you with marketing”)

**Kaçırılan (8):** Tek taraflı değişiklik (“We may update this Privacy Notice from time to …”); Verinin üçüncü taraflarla paylaşımı (“third party service provider that handles payments”); Verinin üçüncü taraflarla paylaşımı (“access, preserve, and disclose any information”); Verinin üçüncü taraflarla paylaşımı (“parent or subsidiary companies”); Verinin üçüncü taraflarla paylaşımı (“legal advisors, bankers”); Verinin üçüncü taraflarla paylaşımı (“disclose the categories of Personal Data identified above”); Verinin üçüncü taraflarla paylaşımı (“disclose sensitive information for a business purpose”); Verinin üçüncü taraflarla paylaşımı (“Sharing information with third parties as needed”)

**Yanlış alarm (1):** Reklam ve izleme (“No Targeted Advertising Sales.”)

### Substack Terms of Use

**Yakalanan (10):** İçerik lisansı (“licenses you grant are royalty-free”); Hesabı kapatma (“free to terminate (or suspend access to)”); Hesabı kapatma (“result in immediate termination of your account”); Sorumluluk sınırı (“aren’t liable for any errors”); Şirketi tazmin etme (“agree to indemnify and hold Substack”); Fiyat değişikliği (“may change the prices at their sole discretion”); İade yok (“refunds are generally made only at the Creator’s discretion”); Tek taraflı değişiklik (“We reserve the right to change the Terms”); Tek taraflı değişiklik (“you agree to all of the changes”); Tahkim / toplu dava yasağı (“finally settled by arbitration”)

**Kaçırılan (11):** İçerik lisansı (“hereby grant Substack a license”); İçerik lisansı (“as well as a license to display”); Hesabı kapatma (“terminate the accounts of repeat alleged”); Hesabı kapatma (“suspend or terminate the account responsible”); Sorumluluk sınırı (“liability in connection with any content moderation”); Sorumluluk sınırı (“not be responsible or liable for any loss”); Sorumluluk sınırı (“under no legal theory shall Substack”); Sorumluluk sınırı (“Any amount, in the aggregate, in excess”); Tek taraflı değişiklik (“reserves the right to amend, modify, or terminate”); Verinin üçüncü taraflarla paylaşımı (“Privacy Notice applies to all support chat data”); Verinin üçüncü taraflarla paylaşımı (“privacy policy applies to all support chat data”)

**Yanlış alarm (0):** –

**Doğrulamada reddedilen model iddiası:** 1

### DuckDuckGo Privacy Policy

**Yakalanan (0):** –

**Kaçırılan (1):** Tek taraflı değişiklik (“notify you of changes by posting”)

**Yanlış alarm (2):** Verinin üçüncü taraflarla paylaşımı (“In order for our product to function (for example, …”); Reklam ve izleme (“We offer a variety of settings that use anonymous …”)

