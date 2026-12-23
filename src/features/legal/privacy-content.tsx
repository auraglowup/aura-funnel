import type { Locale } from '@/config/app';
import { Link } from '@/i18n/navigation';
import { Mail } from './legal-page';

/**
 * Privacy policy for the Aura GlowUp iOS/Android app AND this website. Keep it
 * in step with the app's PrivacyInfo.xcprivacy and App Store privacy labels.
 */
export function PrivacyContent({ locale }: { locale: Locale }) {
  return locale === 'tr' ? <PrivacyTr /> : <PrivacyEn />;
}

function PrivacyTr() {
  return (
    <>
      <p>
        Bu politika, Aura GlowUp mobil uygulamasının ve bu web sitesinin (birlikte “Hizmet”) hangi verileri işlediğini, neden
        işlediğini ve haklarınızı açıklar.
      </p>

      <h2>1. Özet</h2>
      <table>
        <tbody>
          <tr>
            <th>Konu</th>
            <th>Ayrıntı</th>
          </tr>
          <tr>
            <td>Hesap</td>
            <td>Hesap veya şifre gerekmez. Hizmet, cihazınızda ya da tarayıcınızda rastgele bir kimlik (cihaz kimliği) oluşturur.</td>
          </tr>
          <tr>
            <td>Fotoğraflar</td>
            <td>Yalnızca sizin çektiğiniz veya seçtiğiniz selfie, istediğiniz analiz ya da simülasyonu üretmek için sunucumuza gönderilir.</td>
          </tr>
          <tr>
            <td>Ödeme</td>
            <td>Uygulama içi abonelik ödemelerini Apple veya Google alır. Kart bilgilerinizi görmeyiz.</td>
          </tr>
          <tr>
            <td>Reklam / takip</td>
            <td>Uygulamada reklam yoktur. Sizi başka uygulama ve sitelerde takip etmeyiz. Web sitesinde analiz ve pazarlama çerezleri yalnızca onay verirseniz çalışır.</td>
          </tr>
          <tr>
            <td>Satış</td>
            <td>Kişisel verilerinizi satmayız.</td>
          </tr>
        </tbody>
      </table>

      <h2>2. İşlediğimiz veriler</h2>
      <ul>
        <li>
          <b>Fotoğraflar:</b> Yüz analizi, makyaj/glow görünümü veya estetik işlem simülasyonu için yüklediğiniz selfie ve üretilen
          sonuç görselleri.
        </li>
        <li>
          <b>Cihaz kimliği:</b> Hizmetin oluşturduğu rastgele bir kimlik. Kullanım limitleri, geçmişinizin size gösterilmesi ve
          abonelik durumunun doğrulanması için kullanılır. Adınızla ilişkilendirilmez.
        </li>
        <li>
          <b>Abonelik bilgisi:</b> Satın alma ve abonelik durumunuz (ürün, başlangıç/bitiş tarihi). Apple, Google ve RevenueCat
          üzerinden alınır.
        </li>
        <li>
          <b>Tercihler:</b> Onboarding cevaplarınız, dil ve alışkanlık takibi gibi bilgiler cihazınızda saklanır. Simülasyon için
          yalnızca seçtiğiniz işlemler sunucuya gönderilir.
        </li>
        <li>
          <b>E-posta (yalnızca web):</b> Bize e-posta adresinizi verirseniz (ör. giriş bağlantısı için), yalnızca istediğiniz
          iletiyi göndermek için kullanırız. Pazarlama e-postaları yalnızca ayrıca onay verirseniz gönderilir.
        </li>
        <li>
          <b>Teknik kayıtlar:</b> Sunucularımız hata ayıklama ve kötüye kullanımı önleme için sınırlı teknik kayıt (istek zamanı,
          hata kodu) tutar.
        </li>
      </ul>

      <h2>3. Verileri neden işliyoruz</h2>
      <ul>
        <li>İstediğiniz yapay zekâ analizini ve simülasyonu üretmek,</li>
        <li>Ücretsiz kullanım hakkını ve aboneliği yönetmek,</li>
        <li>Görsellerin güvenlik denetimini yapmak (ör. 18 yaş altı görünen kişi veya uygunsuz içerik kontrolü),</li>
        <li>Hizmeti çalışır ve güvenli tutmak.</li>
      </ul>
      <p>Fotoğraflarınızı reklam, profil çıkarma veya yapay zekâ modeli eğitimi için kullanmayız.</p>

      <h2 id="face-data">4. Yüz verileri</h2>
      <ul>
        <li>
          <b>Topladığımız yüz verisi:</b> Yalnızca sizin çektiğiniz veya seçtiğiniz yüz fotoğrafı (selfie). Uygulama Face ID,
          TrueDepth kamera veya ARKit yüz takibi kullanmaz. Sizi tanımlamak için yüz embedding’i veya biyometrik şablon oluşturmaz,
          saklamaz ya da kullanmaz.
        </li>
        <li>
          <b>Yüz Uyumu analizi:</b> Bu özellikte fotoğraf Google Gemini API’ye gönderilir. Gemini, görünen yüz oranları (ör. yüzün
          dikey üçte birleri, simetri, cilt görünümü) hakkında yazılı bir değerlendirme ve önerilen seçenekleri döndürür. Bu
          değerlendirme cihazınızda gösterilir; sunucularımızda saklanmaz ve sizi tanımlamak için kullanılmaz.
        </li>
        <li>
          <b>Güvenlik kontrolleri:</b> Bir görünüm veya simülasyon üretilmeden önce Google Gemini ile fotoğrafta tek bir yüz
          olup olmadığını, kişinin 18 yaşından küçük görünüp görünmediğini, uygunsuz içerik bulunup bulunmadığını ve tanınmış bir
          kamu figürüne benzeyip benzemediğini kontrol edebiliriz. Bu kontroller yalnızca evet/hayır sonuçları ve tahmini bir yaş
          aralığı döndürür; kim olduğunuzu tespit etmez ve sonuçları saklanmaz.
        </li>
        <li>
          <b>Kullanım:</b> Yüz fotoğraflarını yalnızca istediğiniz analizi, görünümü veya simülasyonu üretmek ve yukarıdaki
          güvenlik kontrolleri için kullanırız. Reklam, profil çıkarma, kimlik tespiti veya yapay zekâ modeli eğitimi için
          kullanmayız.
        </li>
        <li>
          <b>Fotoğrafı alan hizmetler:</b> Fotoğraf şifreli bağlantıyla (HTTPS) gönderilir. Altyapı sağlayıcıları bizim adımıza
          işler: Vercel (API sunucusu) ve Supabase (depolama ve veritabanı). Yapay zekâ işleyicileri: fal.ai (görsel üretimi;
          fal.ai’deki bazı modeller Google tarafından sağlanır, bu durumda fotoğraf Google tarafından da işlenir) ve Google Gemini
          API (analiz, fotoğraf kontrolleri ve içerik denetimi). Yüz verileri satılmaz, reklam için kullanılmaz ve üçüncü
          tarafların kendi bağımsız ticari amaçları için onlarla paylaşılmaz. Yalnızca yukarıda belirtilen hizmet
          sağlayıcılarına, istediğiniz işlevi sunmak için gerektiği ölçüde aktarılır.
        </li>
        <li>
          <b>Saklama yeri:</b> Görünüm ve simülasyon için yüklenen fotoğraflar ile sonuç görselleri Supabase depolamamızda
          saklanır. Uygulama bunları sunucumuzun oluşturduğu, 1 saat geçerli geçici bağlantılarla açar. Yalnızca Yüz Uyumu analizi
          için gönderilen fotoğraflar tarafımızdan saklanmaz.
        </li>
        <li>
          <b>Saklama süresi ve silme:</b> Görünüm ve simülasyon fotoğrafları ile sonuçları, geçmişinizde görebilmeniz için siz
          silene kadar saklanır. Bir sonucu uygulamada sildiğinizde geçmişinizden kaldırılır ve orijinal fotoğrafı ile sonuç
          görselinin depolamamızdan silinmesi başlatılır. Görsel içermeyen bir kayıt (ör. zaman bilgisi, seçilen seçenekler ve
          fotoğrafın bir özet değeri/hash) kalabilir. Reddedilen veya tamamlanamayan bir istek için yüklenen fotoğraflar
          depolamamızda kalabilir. Tüm fotoğraflarınızın silinmesini <Mail /> adresine yazarak isteyebilirsiniz; talepleri 30 gün
          içinde yerine getiririz.
        </li>
        <li>
          <b>Yapay zekâ sağlayıcılarında saklama:</b> fal.ai, istek girdilerini ve çıktılarını varsayılan olarak 90 güne kadar
          istek geçmişinde tutar; ürettiği görseller fal.ai’nin dosya sunucusunda kendi koşullarına göre saklanır. Google, Gemini
          API istek ve yanıtlarını kendi koşullarına göre saklar; ücretli API kullanımında bu süre, yalnızca kötüye kullanımı
          tespit etmek amacıyla en fazla 55 gündür.
        </li>
      </ul>

      <h2>5. Hizmet sağlayıcılar</h2>
      <p>Verileriniz yalnızca Hizmeti sunmak için aşağıdaki sağlayıcılarla, sözleşmeye dayalı olarak paylaşılır:</p>
      <ul>
        <li>
          <b>Vercel</b>: Web sitesinin ve API sunucusunun barındırılması.
        </li>
        <li>
          <b>Supabase</b>: Görsellerin ve iş kayıtlarının saklanması.
        </li>
        <li>
          <b>fal.ai</b> ve <b>Google (Gemini API)</b>: Görsel üretimi, selfie doğrulama ve içerik denetimi.
        </li>
        <li>
          <b>RevenueCat</b>, <b>Apple</b> ve <b>Google</b>: Abonelik yönetimi ve doğrulaması.
        </li>
      </ul>
      <p>Bu sağlayıcıların sunucuları Türkiye dışında (ör. ABD, AB) olabilir.</p>

      <h2>6. Web sitesinde çerezler</h2>
      <ul>
        <li>
          <b>Zorunlu çerezler:</b> cihaz kimliği (<code>aura_did</code>), 18+ ve bilgilendirme onayı (<code>aura_gate</code>,{' '}
          <code>aura_blocked</code>), akış durumu (<code>aura_ob_done</code>), çerez tercihiniz (<code>aura_consent</code>) ve sayfa
          varyantı (A/B testi). Bunlar sitenin çalışması için gereklidir.
        </li>
        <li>
          <b>Analiz ve pazarlama çerezleri:</b> Yalnızca çerez bandından onay verirseniz etkinleşir. Tercihinizi istediğiniz zaman
          değiştirebilirsiniz.
        </li>
        <li>
          <b>Tarayıcı depolaması:</b> Seçtiğiniz selfie ve akış ilerlemeniz, sayfayı yenilediğinizde kaybolmaması için yalnızca
          tarayıcınızda saklanır. Siteye bir reklam bağlantısıyla geldiyseniz kaynak parametreleri (ör. <code>utm_source</code>) de
          ilk ziyaret kaynağını ölçmek için saklanır.
        </li>
      </ul>

      <h2>7. Saklama ve silme</h2>
      <p>
        Fotoğrafların ve sonuçların saklanması ve silinmesi <a href="#face-data">4. bölümde</a> açıklanmıştır. Tüm
        verilerinizin silinmesini <Mail /> adresine yazarak isteyebilirsiniz. Uygulamayı silmek veya tarayıcı verilerini
        temizlemek cihazınızdaki verileri siler.
      </p>

      <h2>8. Yaş sınırı</h2>
      <p>Hizmet 18 yaş ve üzeri kullanıcılar içindir ve kullanmadan önce 18 yaşında veya daha büyük olduğunuzu onaylamanız gerekir. Yalnızca kendi fotoğrafınızı veya açık rızasını aldığınız yetişkin birinin fotoğrafını yükleyin; 18 yaşından küçüklerin fotoğraflarını yüklemeyin.</p>

      <h2>9. Haklarınız</h2>
      <p>
        Verilerinize erişme, düzeltme, silme ve işlemeye itiraz etme hakkınız vardır. KVKK kapsamındaki haklarınız için{' '}
        <Link href="/kvkk">KVKK Aydınlatma Metni</Link>’ne bakın. GDPR ve CCPA kapsamındaki haklarınızı da <Mail /> adresinden
        kullanabilirsiniz.
      </p>

      <h2>10. Değişiklikler ve iletişim</h2>
      <p>
        Bu politikayı güncelleyebiliriz. Güncel tarih sayfanın başında yer alır. Sorularınız için: <Mail />
      </p>
    </>
  );
}

function PrivacyEn() {
  return (
    <>
      <p>
        This policy explains what data the Aura GlowUp mobile app and this website (together, the “Service”) process, why, and
        what your rights are.
      </p>

      <h2>1. Summary</h2>
      <table>
        <tbody>
          <tr>
            <th>Topic</th>
            <th>Details</th>
          </tr>
          <tr>
            <td>Account</td>
            <td>No account or password needed. The Service creates a random identifier (device ID) on your device or browser.</td>
          </tr>
          <tr>
            <td>Photos</td>
            <td>Only the selfie you take or pick is sent to our server, to produce the analysis or simulation you ask for.</td>
          </tr>
          <tr>
            <td>Payments</td>
            <td>In-app subscriptions are billed by Apple or Google. We never see your card details.</td>
          </tr>
          <tr>
            <td>Ads / tracking</td>
            <td>The app has no ads. We do not track you across other apps or websites. On this website, analytics and marketing cookies run only if you allow them.</td>
          </tr>
          <tr>
            <td>Selling data</td>
            <td>We do not sell your personal data.</td>
          </tr>
        </tbody>
      </table>

      <h2>2. Data we process</h2>
      <ul>
        <li>
          <b>Photos:</b> the selfie you upload for a face analysis, makeup/glow look or aesthetic procedure simulation, and the
          generated result images.
        </li>
        <li>
          <b>Device ID:</b> a random identifier created by the Service. It is used for usage limits, to show you your history and
          to verify your subscription. It is not linked to your name.
        </li>
        <li>
          <b>Subscription info:</b> your purchase and subscription status (product, start and end date), received via Apple,
          Google and RevenueCat.
        </li>
        <li>
          <b>Preferences:</b> onboarding answers, language and habit tracking are stored on your device. Only the procedures you
          pick are sent to the server for a simulation.
        </li>
        <li>
          <b>Email (website only):</b> if you give us your email address (e.g. for a sign-in link), we use it only to send what you
          asked for. Marketing emails are sent only if you opt in separately.
        </li>
        <li>
          <b>Technical logs:</b> our servers keep limited logs (request time, error codes) for debugging and abuse prevention.
        </li>
      </ul>

      <h2>3. Why we process it</h2>
      <ul>
        <li>To produce the AI analysis and simulation you request,</li>
        <li>To manage the free use and your subscription,</li>
        <li>To run safety checks on images (e.g. people who appear to be under 18, or inappropriate content),</li>
        <li>To keep the Service working and secure.</li>
      </ul>
      <p>We do not use your photos for advertising, profiling or training AI models.</p>

      <h2 id="face-data">4. Face data</h2>
      <ul>
        <li>
          <b>Face data we collect:</b> only the photo of your face (selfie) that you take or choose. The app does not use Face
          ID, the TrueDepth camera or ARKit face tracking. It does not create, store or use facial embeddings or biometric
          templates to identify you.
        </li>
        <li>
          <b>Face Harmony analysis:</b> for this feature, the photo is sent to the Google Gemini API, which returns a written
          assessment of visible facial proportions (for example facial thirds, symmetry and skin appearance) and suggested
          options. This assessment is shown on your device. It is not stored on our servers and is not used to identify you.
        </li>
        <li>
          <b>Safety checks:</b> before a look or simulation is generated, we may use Google Gemini to check whether the photo
          shows one face, whether the person appears to be under 18, whether it contains inappropriate content and whether it
          appears to show a well-known public figure. These checks return only yes/no results and an estimated age range. They
          do not identify who you are, and their results are not stored.
        </li>
        <li>
          <b>Use:</b> we use face photos only to produce the analysis, look or simulation you ask for and for the safety checks
          above. We do not use them for advertising, profiling, identifying you or training AI models.
        </li>
        <li>
          <b>Services that receive the photo:</b> the photo is sent over an encrypted connection (HTTPS). Infrastructure
          providers process it on our behalf: Vercel (API server) and Supabase (storage and database). AI processors: fal.ai
          (image generation; some models on fal.ai are provided by Google, in which case Google also processes the photo) and
          the Google Gemini API (analysis, photo checks and content moderation). Face data is not sold, used for advertising, or shared
          with third parties for their independent commercial purposes. It is disclosed only to the service providers
          identified above, as necessary to provide the requested functionality.
        </li>
        <li>
          <b>Where it is stored:</b> photos uploaded for looks and simulations, and their result images, are stored in our
          Supabase storage. The app opens them through temporary links, valid for 1 hour, created by our server. Photos sent
          only for Face Harmony analysis are not stored by us.
        </li>
        <li>
          <b>Retention and deletion:</b> photos and results for looks and simulations are kept until you delete them, so you can
          see them in your history. When you delete a result in the app, it is removed from your history and deletion of its
          original photo and result image from our storage is started. A record without the image (for example timestamps, the
          selected options and a hash of the photo) may remain. Photos uploaded for a request that was rejected or could not be
          completed may remain in our storage. You can ask us to delete all your photos by writing to <Mail />; we complete
          requests within 30 days.
        </li>
        <li>
          <b>Retention by AI providers:</b> fal.ai keeps request inputs and outputs in its request history for up to 90 days by
          default, and the images it generates are kept on fal.ai’s file servers under its terms. Google keeps Gemini API
          prompts and responses under its terms; for paid API use this is up to 55 days, only to detect abuse.
        </li>
      </ul>

      <h2>5. Service providers</h2>
      <p>Your data is shared only with these providers, under contract, to run the Service:</p>
      <ul>
        <li>
          <b>Vercel</b>: hosting of this website and the API server.
        </li>
        <li>
          <b>Supabase</b>: storage of images and job records.
        </li>
        <li>
          <b>fal.ai</b> and <b>Google (Gemini API)</b>: image generation, selfie validation and content moderation.
        </li>
        <li>
          <b>RevenueCat</b>, <b>Apple</b> and <b>Google</b>: subscription management and verification.
        </li>
      </ul>
      <p>These providers may process data outside your country (e.g. in the US or EU).</p>

      <h2>6. Cookies on this website</h2>
      <ul>
        <li>
          <b>Strictly necessary:</b> device ID (<code>aura_did</code>), 18+ and disclaimer confirmation (<code>aura_gate</code>,{' '}
          <code>aura_blocked</code>), flow state (<code>aura_ob_done</code>), your cookie choice (<code>aura_consent</code>) and
          page variant (A/B test). The site needs these to work.
        </li>
        <li>
          <b>Analytics and marketing:</b> enabled only if you allow them in the cookie banner. You can change your choice at any
          time.
        </li>
        <li>
          <b>Browser storage:</b> the selfie you picked and your progress are kept only in your browser, so a page reload does
          not lose them. If you arrived through an ad link, its source parameters (e.g. <code>utm_source</code>) are stored to
          measure where visits come from.
        </li>
      </ul>

      <h2>7. Retention and deletion</h2>
      <p>
        How photos and results are kept and deleted is explained in <a href="#face-data">Section 4</a>. You can ask us to
        delete all your data by writing to <Mail />. Deleting the app or clearing your browser data removes the data stored on
        your device.
      </p>

      <h2>8. Age limit</h2>
      <p>The Service is for users aged 18 and over, and you must confirm that you are 18 or older before using it. Only upload photos of yourself or of an adult who has given explicit consent; do not upload photos of anyone under 18.</p>

      <h2>9. Your rights</h2>
      <p>
        You may access, correct or delete your data and object to its processing, including under the GDPR, the CCPA and
        Turkey’s KVKK (see the <Link href="/kvkk">KVKK Disclosure</Link>). Write to <Mail />.
      </p>

      <h2>10. Changes and contact</h2>
      <p>
        We may update this policy; the date at the top shows the latest version. Questions: <Mail />
      </p>
    </>
  );
}
