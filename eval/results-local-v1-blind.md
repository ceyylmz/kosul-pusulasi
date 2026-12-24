# Eval sonucu: yerel kural katmanı

Kör ilk koşu: kurallar bu metinler okunmadan önce yazılıp commit edildi (`Kural katmanı: eval metinleri okunmadan önce donduruldu`). Arşivdir; yeniden üretilmez.

| Metin | Yakalanan | Kaçırılan | Yanlış alarm | Kesinlik | Duyarlılık | Puan |
|---|--:|--:|--:|--:|--:|--:|
| Netflix Terms of Use | 9 | 0 | 5 | %64 | %100 | 77 |
| Signal Terms of Service | 4 | 0 | 0 | %100 | %100 | 59 |
| Bluesky Terms of Service | 10 | 4 | 2 | %83 | %71 | 79 |
| Pinterest Terms of Service | 9 | 7 | 7 | %56 | %56 | 79 |
| GitHub Terms of Service | 18 | 6 | 5 | %78 | %75 | 84 |
| Bluesky Privacy Policy | 6 | 13 | 4 | %60 | %32 | 57 |
| **Toplam** | 56 | 30 | 23 | %71 | %65 | |

| Ölçüm | Yakalanan | Kaçırılan | Yanlış alarm | Kesinlik | Duyarlılık |
|---|--:|--:|--:|--:|--:|
| Paragraf düzeyi, tüm bulgular | 56 | 30 | 23 | %71 | %65 |
| Paragraf düzeyi, yalnız “doğrulandı” | 56 | 30 | 23 | %71 | %65 |
| Belge düzeyi (risk türü var mı?) | 32 | 2 | 2 | %94 | %94 |

| Risk türü | Yakalanan | Kaçırılan | Yanlış alarm | Kesinlik | Duyarlılık |
|---|--:|--:|--:|--:|--:|
| Otomatik yenileme | 1 | 0 | 1 | %50 | %100 |
| İade yok | 3 | 0 | 1 | %75 | %100 |
| Fiyat değişikliği | 2 | 0 | 2 | %50 | %100 |
| Tek taraflı değişiklik | 7 | 2 | 1 | %88 | %78 |
| Tahkim / toplu dava yasağı | 5 | 0 | 0 | %100 | %100 |
| Sorumluluk sınırı | 8 | 8 | 0 | %100 | %50 |
| Şirketi tazmin etme | 3 | 1 | 2 | %60 | %75 |
| Hesabı kapatma | 12 | 2 | 8 | %60 | %86 |
| İçerik lisansı | 6 | 3 | 3 | %67 | %67 |
| Verinin üçüncü taraflarla paylaşımı | 6 | 7 | 3 | %67 | %46 |
| Reklam ve izleme | 0 | 7 | 1 | %0 | %0 |
| Yapay zekâ eğitimi | 3 | 0 | 1 | %75 | %100 |

## Madde madde

### Netflix Terms of Use

**Yakalanan (9):** Otomatik yenileme (“subscription will continue until terminated”); İade yok (“payments are non-refundable”); Fiyat değişikliği (“We may change our subscription plans and the price”); Tek taraflı değişiklik (“change these Terms of Use (i)”); Hesabı kapatma (“We may terminate or restrict your use of our …”); Hesabı kapatma (“we may suspend your access to the service until”); Hesabı kapatma (“We can terminate your account or place your account …”); Hesabı kapatma (“put your account on hold in the event”); Hesabı kapatma (“suspend or terminate access to any Interactive Feature”)

**Kaçırılan (0):** –

**Yanlış alarm (5):** Otomatik yenileme (“If you signed up for Netflix using your account …”); Verinin üçüncü taraflarla paylaşımı (“We may also update your Payment Methods using information …”); Hesabı kapatma (“Limitations apply, including restrictions on the number of Offline …”); Fiyat değişikliği (“In some cases your payment date may change, for …”); Fiyat değişikliği (“If you allow others to access the account (which …”)

### Signal Terms of Service

**Yakalanan (4):** Sorumluluk sınırı (“OUR AGGREGATE LIABILITY”); Hesabı kapatma (“suspend, or terminate your access to or use of …”); Tek taraflı değişiklik (“Signal may update the Terms”); Verinin üçüncü taraflarla paylaşımı (“transfer of your encrypted information”)

**Kaçırılan (0):** –

**Yanlış alarm (0):** –

### Bluesky Terms of Service

**Yakalanan (10):** Tahkim / toplu dava yasağı (“contain an agreement to resolve most disputes”); Tahkim / toplu dava yasağı (“through final and binding arbitration by AAA”); Tahkim / toplu dava yasağı (“ONLY IN YOUR OR ITS INDIVIDUAL CAPACITY”); İçerik lisansı (“you grant us a limited, worldwide”); Hesabı kapatma (“suspend, restrict, or terminate your Account”); Şirketi tazmin etme (“indemnify, defend, and hold harmless”); Sorumluluk sınırı (“total cumulative liability”); Sorumluluk sınırı (“liable for any loss, theft or fraudulent use”); Tek taraflı değişiklik (“We may update these Terms periodically”); Tek taraflı değişiklik (“By continuing to use Bluesky Social after any update”)

**Kaçırılan (4):** Sorumluluk sınırı (“affiliates will not be liable for”); Sorumluluk sınırı (“not liable for any content, functionality, or harm”); Sorumluluk sınırı (“not responsible or liable for any Content”); Sorumluluk sınırı (“All third-party claims are expressly excluded”)

**Yanlış alarm (2):** Hesabı kapatma (“In some locations, we may be required to restrict …”); İçerik lisansı (“Bluesky does not claim rights to your Content, except …”)

### Pinterest Terms of Service

**Yakalanan (9):** İçerik lisansı (“non-exclusive, royalty-free, transferable”); Hesabı kapatma (“suspend or terminate accounts of users”); Hesabı kapatma (“We may terminate or suspend your right”); Sorumluluk sınırı (“we shall not be liable for any indirect”); Sorumluluk sınırı (“our aggregate liability for all claims”); Sorumluluk sınırı (“liability will be limited to foreseeable”); Şirketi tazmin etme (“agree to indemnify and hold harmless Pinterest”); Tahkim / toplu dava yasağı (“binding, individual arbitration administered”); Tahkim / toplu dava yasağı (“each waive the right to a jury trial”)

**Kaçırılan (7):** Reklam ve izleme (“based on your onsite and offsite activity”); İçerik lisansı (“We and our users may retain and continue to …”); Hesabı kapatma (“right to use Pinterest will terminate immediately”); Sorumluluk sınırı (“we have no liability arising from”); Sorumluluk sınırı (“assumes no liability for any User Content”); Sorumluluk sınırı (“We will have no liability for any change”); Tek taraflı değişiklik (“We may revise, add, or remove”)

**Yanlış alarm (7):** Hesabı kapatma (“Our Enforcement practices, which explain how we put our …”); İçerik lisansı (“If you do open an account for a company, …”); Hesabı kapatma (“Nothing in these Terms: (i) entitles you to any …”); Hesabı kapatma (“Following termination or deactivation of your account, or User …”); Hesabı kapatma (“We will have no liability for any change to …”); İçerik lisansı (“As Pinterest is a worldwide service, you agree that …”); Tek taraflı değişiklik (“You agree that we may automatically update that software, …”)

### GitHub Terms of Service

**Yakalanan (18):** İçerik lisansı (“nonexclusive, worldwide license”); İçerik lisansı (“royalty-free, fully paid-up”); İçerik lisansı (“You also grant GitHub and its Affiliates a license”); İçerik lisansı (“You grant us and other Users the licenses”); Yapay zekâ eğitimi (“You grant GitHub and our Affiliates the right to …”); Yapay zekâ eğitimi (“You also grant GitHub and its Affiliates a license”); Yapay zekâ eğitimi (“we may use that Input to provide, develop, train”); Fiyat değişikliği (“prices are subject to change”); İade yok (“basis respectively and is non-refundable”); İade yok (“Amounts payable under this Agreement are non-refundable”); Hesabı kapatma (“We will terminate the Accounts of”); Hesabı kapatma (“If we learn of any User under the age …”); Hesabı kapatma (“right to suspend or terminate your access”); Sorumluluk sınırı (“cannot and will not be liable for any loss …”); Sorumluluk sınırı (“we will not be liable to you or any …”); Şirketi tazmin etme (“You agree to indemnify us, defend us”); Tek taraflı değişiklik (“at our sole discretion, to amend these Terms”); Tek taraflı değişiklik (“posting by GitHub of a revised version”)

**Kaçırılan (6):** İçerik lisansı (“You grant GitHub and our Affiliates the right to …”); İçerik lisansı (“you grant GitHub the rights we need”); Verinin üçüncü taraflarla paylaşımı (“to disclose the contents of your private repositories”); Hesabı kapatma (“temporary or permanent suspension of your Account”); Sorumluluk sınırı (“Our liability is limited whether or not”); Şirketi tazmin etme (“Your indemnity obligations in Section Q”)

**Yanlış alarm (5):** Şirketi tazmin etme (“/ Q. Release and Indemnification / You are fully …”); Yapay zekâ eğitimi (“J. AI Features, Training, and Your Data”); İade yok (“3. Billing Schedule; No Refunds”); Şirketi tazmin etme (“Q. Release and Indemnification”); Hesabı kapatma (“Our rights under this Agreement will survive any termination …”)

### Bluesky Privacy Policy

**Yakalanan (6):** Tek taraflı değişiklik (“updates will be effective when we post”); Verinin üçüncü taraflarla paylaşımı (“our third-party service providers and vendors”); Verinin üçüncü taraflarla paylaşımı (“share Personal Data with our business partners”); Verinin üçüncü taraflarla paylaşımı (“disclose all of these categories”); Verinin üçüncü taraflarla paylaşımı (“disclose the categories of Personal Data identified above”); Verinin üçüncü taraflarla paylaşımı (“Sharing information with third parties as needed”)

**Kaçırılan (13):** Tek taraflı değişiklik (“We may update this Privacy Notice from time to …”); Verinin üçüncü taraflarla paylaşımı (“third party service provider that handles payments”); Verinin üçüncü taraflarla paylaşımı (“access, preserve, and disclose any information”); Verinin üçüncü taraflarla paylaşımı (“parent or subsidiary companies”); Verinin üçüncü taraflarla paylaşımı (“legal advisors, bankers”); Verinin üçüncü taraflarla paylaşımı (“may be processed as part of such a transaction”); Verinin üçüncü taraflarla paylaşımı (“disclose sensitive information for a business purpose”); Reklam ve izleme (“We and third parties that provide content”); Reklam ve izleme (“We use cookies and other Tracking Technologies”); Reklam ve izleme (“use third-party analytics providers”); Reklam ve izleme (“respond to or honor DNT signals”); Reklam ve izleme (“legitimate interests like direct marketing”); Reklam ve izleme (“personal information to provide you with marketing”)

**Yanlış alarm (4):** Verinin üçüncü taraflarla paylaşımı (“We do not retain any biometric data or facial …”); Verinin üçüncü taraflarla paylaşımı (“We collect Personal Data from you, from your browser …”); Hesabı kapatma (“We may disclose all of these categories of Personal …”); Reklam ve izleme (“No Targeted Advertising Sales.”)

